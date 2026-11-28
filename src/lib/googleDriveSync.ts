import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface RemoteDocSpec {
  id: string;
  sourceLabel: string;
  format: 'docx' | 'xlsx';
  googleUrlOrId?: string;
  localFallbackPath: string;
}

export interface LoadedDocumentBuffer {
  spec: RemoteDocSpec;
  buffer: Buffer;
  hash: string;
  actualFormat: 'docx' | 'xlsx' | 'text';
  origin: 'google-drive-api' | 'google-public-url' | 'local-file';
}

export function extractGoogleFileId(urlOrId: string): string {
  const trimmed = urlOrId.trim();
  // Поддержка URL вида https://docs.google.com/document/d/FILE_ID/edit,
  // https://docs.google.com/spreadsheets/d/FILE_ID/edit,
  // https://drive.google.com/file/d/FILE_ID/view, ?id=FILE_ID или просто FILE_ID
  const dMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
  if (dMatch) return dMatch[1];

  const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idMatch) return idMatch[1];

  return trimmed;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf-8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

export async function getServiceAccountAccessToken(): Promise<string | null> {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const rawPrivateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim();
  if (!clientEmail || !rawPrivateKey) return null;

  const now = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && cachedAccessToken.expiresAt > now + 60) {
    return cachedAccessToken.token;
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope:
        'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/spreadsheets',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  );

  const signingInput = `${header}.${payload}`;
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(signingInput);
  const signature = base64UrlEncode(sign.sign(privateKey));
  const jwt = `${signingInput}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
    cache: 'no-store',
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Google OAuth2 Service Account error (${tokenRes.status}): ${errText}`);
  }

  const tokenData = await tokenRes.json();
  cachedAccessToken = {
    token: tokenData.access_token,
    expiresAt: now + (tokenData.expires_in || 3600),
  };

  return cachedAccessToken.token;
}

async function fetchViaDriveApi(
  fileId: string,
  format: 'docx' | 'xlsx',
  accessToken: string
): Promise<Buffer> {
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=mimeType,name`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );

  if (!metaRes.ok) {
    const errText = await metaRes.text();
    throw new Error(`Google Drive API metadata error (${metaRes.status}): ${errText}`);
  }

  const meta = await metaRes.json();
  const mimeType: string = meta?.mimeType || '';

  let downloadUrl: string;
  if (mimeType === 'application/vnd.google-apps.document') {
    const exportMime =
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    downloadUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}/export?mimeType=${encodeURIComponent(exportMime)}`;
  } else if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    const exportMime =
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    downloadUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}/export?mimeType=${encodeURIComponent(exportMime)}`;
  } else {
    // Обычный загруженный .docx или .xlsx файл на Google Drive
    downloadUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}?alt=media`;
  }

  const fileRes = await fetch(downloadUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });

  if (!fileRes.ok) {
    const errText = await fileRes.text();
    throw new Error(`Google Drive API download error (${fileRes.status}): ${errText}`);
  }

  const arr = await fileRes.arrayBuffer();
  return Buffer.from(arr);
}

async function fetchViaPublicExportUrl(
  urlOrId: string,
  format: 'docx' | 'xlsx'
): Promise<{ buffer: Buffer; actualFormat: 'docx' | 'xlsx' }> {
  const fileId = extractGoogleFileId(urlOrId);
  const candidates: Array<{ url: string; fmt: 'docx' | 'xlsx' }> = [];

  if (urlOrId.includes('/document/d/')) {
    candidates.push({
      url: `https://docs.google.com/document/d/${fileId}/export?format=docx`,
      fmt: 'docx',
    });
  } else if (urlOrId.includes('/spreadsheets/') || format === 'xlsx') {
    candidates.push(
      {
        url: `https://docs.google.com/spreadsheets/d/${fileId}/export?format=xlsx`,
        fmt: 'xlsx',
      },
      {
        url: `https://drive.google.com/uc?export=download&id=${fileId}`,
        fmt: format,
      }
    );
  } else {
    candidates.push(
      {
        url: `https://docs.google.com/document/d/${fileId}/export?format=docx`,
        fmt: 'docx',
      },
      {
        url: `https://drive.google.com/uc?export=download&id=${fileId}`,
        fmt: format,
      }
    );
  }

  let lastErr = '';
  for (const item of candidates) {
    const res = await fetch(item.url, { cache: 'no-store', redirect: 'follow' });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('text/html')) {
        const arr = await res.arrayBuffer();
        const detectedFormat: 'docx' | 'xlsx' = contentType.includes('spreadsheet')
          ? 'xlsx'
          : contentType.includes('wordprocessingml')
          ? 'docx'
          : item.fmt;
        return { buffer: Buffer.from(arr), actualFormat: detectedFormat };
      }
      lastErr = `Получена HTML-страница вместо ${item.fmt.toUpperCase()} (проверьте, что документ открыт по ссылке или настроен Service Account).`;
    } else {
      lastErr = `HTTP ${res.status} при загрузке ${item.url}`;
    }
  }

  throw new Error(lastErr || `Не удалось скачать документ ${fileId}`);
}

export function getConfiguredRagDocuments(): RemoteDocSpec[] {
  const exportDir = path.join(process.cwd(), 'rag_data', 'export');
  return [
    {
      id: 'price_list',
      sourceLabel: 'Прайс-лист (DOCX)',
      format: 'docx',
      googleUrlOrId: process.env.GOOGLE_DOC_PRICE_URL?.trim() || undefined,
      localFallbackPath: path.join(exportDir, 'price_list.docx'),
    },
    {
      id: 'faq',
      sourceLabel: 'FAQ (DOCX)',
      format: 'docx',
      googleUrlOrId: process.env.GOOGLE_DOC_FAQ_URL?.trim() || undefined,
      localFallbackPath: path.join(exportDir, 'faq.docx'),
    },
    {
      id: 'teachers_schedule',
      sourceLabel: 'Расписание и контакты (Excel)',
      format: 'xlsx',
      googleUrlOrId: process.env.GOOGLE_SHEET_SCHEDULE_URL?.trim() || undefined,
      localFallbackPath: path.join(exportDir, 'teachers_schedule.xlsx'),
    },
  ];
}

function detectFormatFromBuffer(
  buffer: Buffer,
  fallbackFormat: 'docx' | 'xlsx'
): 'docx' | 'xlsx' | 'text' {
  // Все валидные .docx и .xlsx файлы являются ZIP-архивами (начинаются с "PK")
  const isZip = buffer.length >= 2 && buffer[0] === 0x50 && buffer[1] === 0x4b;
  if (!isZip) {
    return 'text';
  }
  // Внутри .xlsx есть папка xl/, внутри .docx — word/
  const sample = buffer.subarray(0, Math.min(buffer.length, 4096)).toString('latin1');
  if (sample.includes('xl/')) return 'xlsx';
  if (sample.includes('word/')) return 'docx';
  return fallbackFormat;
}

export async function fetchDocumentBuffer(
  spec: RemoteDocSpec
): Promise<LoadedDocumentBuffer> {
  if (spec.googleUrlOrId) {
    const fileId = extractGoogleFileId(spec.googleUrlOrId);
    const accessToken = await getServiceAccountAccessToken();

    let buffer: Buffer;
    let origin: LoadedDocumentBuffer['origin'];

    if (accessToken) {
      buffer = await fetchViaDriveApi(fileId, spec.format, accessToken);
      origin = 'google-drive-api';
    } else {
      const result = await fetchViaPublicExportUrl(spec.googleUrlOrId, spec.format);
      buffer = result.buffer;
      origin = 'google-public-url';
    }

    const actualFormat = detectFormatFromBuffer(buffer, spec.format);
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');
    return { spec, buffer, hash, actualFormat, origin };
  }

  if (!fs.existsSync(spec.localFallbackPath)) {
    throw new Error(`Файл не найден: ${spec.localFallbackPath}`);
  }

  const buffer = fs.readFileSync(spec.localFallbackPath);
  const actualFormat = detectFormatFromBuffer(buffer, spec.format);
  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  return { spec, buffer, hash, actualFormat, origin: 'local-file' };
}
