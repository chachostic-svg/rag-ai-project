import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import {
  getConfiguredRagDocuments,
  fetchDocumentBuffer,
  LoadedDocumentBuffer,
} from '@/lib/googleDriveSync';

export interface VectorRagChunk {
  id: string;
  source: string;
  sourceLabel: string;
  origin: LoadedDocumentBuffer['origin'];
  title: string;
  text: string;
  textHash: string;
  vector?: number[];
}

export interface RetrievedRagChunk extends VectorRagChunk {
  similarity: number;
  similarityPercent: number;
}

interface PersistedDocState {
  id: string;
  sourceLabel: string;
  fileHash: string;
  origin: LoadedDocumentBuffer['origin'];
  actualFormat: LoadedDocumentBuffer['actualFormat'];
  updatedAt: string;
  chunks: VectorRagChunk[];
}

interface PersistedRagIndex {
  embeddingModel: string;
  lastSyncedAt: string;
  documents: Record<string, PersistedDocState>;
}

export interface SyncReport {
  lastSyncedAt: string;
  updatedDocuments: string[];
  unchangedDocuments: string[];
  totalChunks: number;
  indexFilePath: string;
}

const INDEX_FILE_PATH = path.join(process.cwd(), 'rag_data', 'rag_index.json');

let memoryIndex: PersistedRagIndex | null = null;
const vectorCache = new Map<string, number[]>();

function getApiKey(): string {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || '';
}

export function getEmbeddingModel(): string {
  return process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
}

export function getChatModel(): string {
  return process.env.GEMINI_CHAT_MODEL || 'gemini-3.5-flash-lite';
}

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf-8').digest('hex');
}

function loadPersistedIndex(): PersistedRagIndex {
  if (memoryIndex) return memoryIndex;

  const embeddingModel = getEmbeddingModel();
  if (fs.existsSync(INDEX_FILE_PATH)) {
    try {
      const raw = fs.readFileSync(INDEX_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedRagIndex;
      if (parsed && parsed.embeddingModel === embeddingModel && parsed.documents) {
        for (const doc of Object.values(parsed.documents)) {
          for (const chunk of doc.chunks) {
            if (chunk.vector && chunk.textHash) {
              vectorCache.set(`${embeddingModel}:RETRIEVAL_DOCUMENT:${chunk.textHash}`, chunk.vector);
            }
          }
        }
        memoryIndex = parsed;
        return memoryIndex;
      }
    } catch (err) {
      console.warn('[Google RAG] Failed to read rag_index.json, rebuilding:', err);
    }
  }

  memoryIndex = {
    embeddingModel,
    lastSyncedAt: new Date(0).toISOString(),
    documents: {},
  };
  return memoryIndex;
}

function savePersistedIndex(index: PersistedRagIndex): void {
  try {
    fs.mkdirSync(path.dirname(INDEX_FILE_PATH), { recursive: true });
    fs.writeFileSync(INDEX_FILE_PATH, JSON.stringify(index, null, 2), 'utf-8');
  } catch {
    // На Vercel serverless файловая система read-only, держим индекс в памяти
  }
  memoryIndex = index;
}

export function cosineSimilarity(vecA?: number[], vecB?: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function getEmbedding(
  text: string,
  taskType: 'RETRIEVAL_QUERY' | 'RETRIEVAL_DOCUMENT' | 'SEMANTIC_SIMILARITY' = 'RETRIEVAL_DOCUMENT'
): Promise<number[]> {
  const apiKey = getApiKey();
  const embeddingModel = getEmbeddingModel();

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined.');
  }

  const cacheKey = `${embeddingModel}:${taskType}:${sha256(text)}`;
  const cached = vectorCache.get(cacheKey);
  if (cached) return cached;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${embeddingModel}:embedContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: `models/${embeddingModel}`,
      content: { parts: [{ text }] },
      taskType,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Google AI Studio Embedding Error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const vector = data?.embedding?.values;
  if (!vector || !Array.isArray(vector)) {
    throw new Error('Invalid embedding vector structure received from Google AI Studio.');
  }

  vectorCache.set(cacheKey, vector);
  return vector;
}

async function parsePlainTextToChunks(
  loaded: LoadedDocumentBuffer,
  rawText: string
): Promise<VectorRagChunk[]> {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim());

  const chunks: VectorRagChunk[] = [];
  let currentTitle = loaded.spec.sourceLabel;
  let buffer: string[] = [];

  const isSectionHeader = (line: string): boolean => {
    if (loaded.spec.id === 'teachers_schedule') {
      return /^(#{1,2}\s+|1\.\s+Общий режим|2\.\s+График работы|3\.\s+Адрес и контакты)/.test(
        line
      );
    }
    return (
      /^(#{1,3}\s+|1\.|2\.|3\.|[1-8]\.\s+[А-ЯЁA-Z]|Дополнительные условия)/.test(line) &&
      line.length < 130
    );
  };

  const flush = () => {
    const content = buffer.join('\n').trim();
    if (content.length > 25) {
      const fullText = `Документ: ${loaded.spec.sourceLabel}\nРаздел: ${currentTitle}\n\n${content}`;
      chunks.push({
        id: `${loaded.spec.id}#${chunks.length + 1}`,
        source: loaded.spec.id,
        sourceLabel: loaded.spec.sourceLabel,
        origin: loaded.origin,
        title: currentTitle,
        text: fullText,
        textHash: sha256(fullText),
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    if (!line) continue;
    if (isSectionHeader(line)) {
      flush();
      currentTitle = line.replace(/^#{1,3}\s+/, '').trim();
      buffer.push(line);
    } else {
      buffer.push(line);
    }
  }
  flush();

  if (chunks.length === 0 && rawText.trim().length > 0) {
    const fullText = rawText.trim();
    chunks.push({
      id: `${loaded.spec.id}#1`,
      source: loaded.spec.id,
      sourceLabel: loaded.spec.sourceLabel,
      origin: loaded.origin,
      title: loaded.spec.sourceLabel,
      text: fullText,
      textHash: sha256(fullText),
    });
  }

  return chunks;
}

async function parseDocxToChunks(loaded: LoadedDocumentBuffer): Promise<VectorRagChunk[]> {
  const result = await mammoth.extractRawText({ buffer: loaded.buffer });
  return parsePlainTextToChunks(loaded, result.value || '');
}

function parseXlsxToChunks(loaded: LoadedDocumentBuffer): VectorRagChunk[] {
  const workbook = XLSX.read(loaded.buffer, { type: 'buffer' });
  const chunks: VectorRagChunk[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    if (rows.length === 0) continue;

    const formattedRows = rows.map((row, idx) => {
      const entries = Object.entries(row)
        .filter(([, val]) => String(val).trim() !== '')
        .map(([key, val]) => `${key}: ${String(val).trim()}`);
      return `Строка ${idx + 1}: ${entries.join(' | ')}`;
    });

    const fullText = `Документ: ${loaded.spec.sourceLabel}\nЛист Excel: ${sheetName}\n\n${formattedRows.join(
      '\n'
    )}`;

    chunks.push({
      id: `${loaded.spec.id}#${sheetName}`,
      source: loaded.spec.id,
      sourceLabel: loaded.spec.sourceLabel,
      origin: loaded.origin,
      title: sheetName,
      text: fullText,
      textHash: sha256(fullText),
    });
  }

  return chunks;
}

export async function indexKnowledgeChunks(
  chunks: VectorRagChunk[]
): Promise<VectorRagChunk[]> {
  const missing = chunks.filter((c) => !c.vector);
  if (missing.length === 0) return chunks;

  const BATCH_SIZE = 10;
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const batch = missing.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (chunk) => {
        try {
          chunk.vector = await getEmbedding(chunk.text, 'RETRIEVAL_DOCUMENT');
        } catch (err) {
          console.warn(`[Google RAG] Failed to embed chunk ${chunk.id}:`, err);
        }
      })
    );
  }
  return chunks;
}

/**
 * Проверяет все файлы на Google Диске. Если любой исходный файл изменился
 * (или изменился принудительный пересчёт), создаёт новые RAG-данные (чанки + векторы)
 * и сохраняет обновлённый индекс в rag_data/rag_index.json.
 */
export async function syncAndLoadKnowledgeBase(forceRebuild = false): Promise<{
  chunks: VectorRagChunk[];
  report: SyncReport;
}> {
  const index = loadPersistedIndex();
  const specs = getConfiguredRagDocuments();

  const updatedDocuments: string[] = [];
  const unchangedDocuments: string[] = [];
  const allChunks: VectorRagChunk[] = [];
  let hasChanges = false;

  for (const spec of specs) {
    const loaded = await fetchDocumentBuffer(spec);
    const existing = index.documents[spec.id];

    if (!forceRebuild && existing && existing.fileHash === loaded.hash) {
      unchangedDocuments.push(spec.sourceLabel);
      allChunks.push(...existing.chunks);
      continue;
    }

    const parsedChunks =
      loaded.actualFormat === 'docx'
        ? await parseDocxToChunks(loaded)
        : loaded.actualFormat === 'xlsx'
        ? parseXlsxToChunks(loaded)
        : await parsePlainTextToChunks(loaded, loaded.buffer.toString('utf-8'));

    await indexKnowledgeChunks(parsedChunks);

    index.documents[spec.id] = {
      id: spec.id,
      sourceLabel: spec.sourceLabel,
      fileHash: loaded.hash,
      origin: loaded.origin,
      actualFormat: loaded.actualFormat,
      updatedAt: new Date().toISOString(),
      chunks: parsedChunks,
    };

    hasChanges = true;
    updatedDocuments.push(spec.sourceLabel);
    allChunks.push(...parsedChunks);
  }

  const nowIso = new Date().toISOString();
  if (hasChanges || !fs.existsSync(INDEX_FILE_PATH)) {
    index.lastSyncedAt = nowIso;
    savePersistedIndex(index);
  }

  return {
    chunks: allChunks,
    report: {
      lastSyncedAt: index.lastSyncedAt,
      updatedDocuments,
      unchangedDocuments,
      totalChunks: allChunks.length,
      indexFilePath: 'rag_data/rag_index.json',
    },
  };
}

export async function loadFreshKnowledgeBase(): Promise<VectorRagChunk[]> {
  const { chunks } = await syncAndLoadKnowledgeBase(false);
  return chunks;
}

export async function retrieveRelevantChunks(
  userQuery: string,
  chunks: VectorRagChunk[],
  topK = 6
): Promise<RetrievedRagChunk[]> {
  const queryVector = await getEmbedding(userQuery, 'RETRIEVAL_QUERY');

  const scored = chunks
    .filter((c) => c.vector && Array.isArray(c.vector))
    .map((chunk) => {
      const similarity = cosineSimilarity(queryVector, chunk.vector);
      return {
        ...chunk,
        similarity,
        similarityPercent: Math.round(similarity * 100),
      };
    });

  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, topK);
}
