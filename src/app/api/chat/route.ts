import { NextRequest, NextResponse } from 'next/server';
import {
  loadFreshKnowledgeBase,
  indexKnowledgeChunks,
  retrieveRelevantChunks,
  getChatModel,
  getEmbeddingModel,
} from '@/lib/googleRagEngine';
import { findFreeSlots, bookStudent, listAllBookings } from '@/lib/bookingService';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const BOOKING_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'find_free_slots',
        description:
          'Найти свободные временные окна у преподавателей на указанную дату с учетом графика работы и уже записанных студентов в таблице.',
        parameters: {
          type: 'OBJECT',
          properties: {
            date: {
              type: 'STRING',
              description: 'Дата в формате YYYY-MM-DD, например 2026-11-30.',
            },
            language: {
              type: 'STRING',
              description:
                'Название языка (опционально), например: Корейский, Английский, Немецкий, Французский, Итальянский, Японский, Китайский.',
            },
            teacher: {
              type: 'STRING',
              description: 'Имя преподавателя (опционально), например: Пак Сонхун.',
            },
          },
          required: ['date'],
        },
      },
      {
        name: 'book_student',
        description:
          'Записать студента в таблицу расписания на свободное окно к преподавателю.',
        parameters: {
          type: 'OBJECT',
          properties: {
            studentName: {
              type: 'STRING',
              description: 'Имя и фамилия студента.',
            },
            phone: {
              type: 'STRING',
              description: 'Контактный телефон студента.',
            },
            language: {
              type: 'STRING',
              description: 'Изучаемый язык.',
            },
            teacher: {
              type: 'STRING',
              description: 'Имя преподавателя (если не указано, подбирается по языку).',
            },
            date: {
              type: 'STRING',
              description: 'Дата занятия в формате YYYY-MM-DD.',
            },
            time: {
              type: 'STRING',
              description: 'Время начала занятия в формате HH:MM, например 15:00.',
            },
            level: {
              type: 'STRING',
              description: 'Текущий уровень студента (опционально).',
            },
            format: {
              type: 'STRING',
              description:
                'Формат обучения: "Групповое (до 12 чел.)", "Очно в центре", "Онлайн" или "Индивидуально". По умолчанию для групп используется "Групповое (до 12 чел.)".',
            },
          },
          required: ['studentName', 'phone', 'language', 'date', 'time'],
        },
      },
      {
        name: 'list_bookings',
        description:
          'Получить актуальный список всех записанных студентов из таблицы (можно отфильтровать по дате или имени студента).',
        parameters: {
          type: 'OBJECT',
          properties: {
            date: {
              type: 'STRING',
              description: 'Фильтр по дате YYYY-MM-DD (опционально).',
            },
            studentName: {
              type: 'STRING',
              description: 'Фильтр по имени студента (опционально).',
            },
          },
        },
      },
    ],
  },
];

async function executeToolCall(
  name: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  try {
    if (name === 'find_free_slots') {
      const result = await findFreeSlots({
        date: String(args.date || ''),
        language: args.language ? String(args.language) : undefined,
        teacher: args.teacher ? String(args.teacher) : undefined,
      });
      return { ok: true, ...result };
    }

    if (name === 'book_student') {
      const result = await bookStudent({
        studentName: String(args.studentName || ''),
        phone: String(args.phone || ''),
        language: String(args.language || ''),
        teacher: args.teacher ? String(args.teacher) : undefined,
        date: String(args.date || ''),
        time: String(args.time || ''),
        level: args.level ? String(args.level) : undefined,
        format: args.format ? String(args.format) : undefined,
      });
      return { ok: true, ...result };
    }

    if (name === 'list_bookings') {
      const { bookings, storage } = await listAllBookings();
      const dateFilter = args.date ? String(args.date).trim() : '';
      const nameFilter = args.studentName ? String(args.studentName).toLowerCase().trim() : '';

      const filtered = bookings.filter((b) => {
        const dateOk = !dateFilter || b.date === dateFilter;
        const nameOk = !nameFilter || b.studentName.toLowerCase().includes(nameFilter);
        return dateOk && nameOk;
      });

      return { ok: true, count: filtered.length, storage, bookings: filtered };
    }

    return { ok: false, error: `Неизвестный инструмент: ${name}` };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Ошибка выполнения инструмента',
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const messages: ChatMessage[] = Array.isArray(body?.messages) ? body.messages : [];

    if (messages.length === 0) {
      return NextResponse.json(
        { error: 'Не переданы сообщения для диалога.' },
        { status: 400 }
      );
    }

    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMessage || !lastUserMessage.content.trim()) {
      return NextResponse.json(
        { error: 'Пустой запрос пользователя.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      return NextResponse.json(
        {
          error:
            'Не настроен GEMINI_API_KEY. Добавьте ваш ключ Google Gemini в файл .env.local и перезапустите сервер.',
          missingApiKey: true,
        },
        { status: 503 }
      );
    }

    const chatModel = getChatModel();
    const embeddingModel = getEmbeddingModel();

    // 1. Загружаем свежую базу знаний (с проверкой изменений на Google Диске) и векторизуем
    const knowledgeBase = await loadFreshKnowledgeBase();
    await indexKnowledgeChunks(knowledgeBase);

    // 2. Векторный поиск
    const retrievedChunks = await retrieveRelevantChunks(
      lastUserMessage.content,
      knowledgeBase,
      6
    );

    const contextText = retrievedChunks
      .map(
        (c, i) =>
          `[Источник ${i + 1}: ${c.sourceLabel} — "${c.title}" (Релевантность: ${c.similarityPercent}%)]\n${c.text}`
      )
      .join('\n\n---\n\n');

    const sourceMap = new Map<string, number>();
    for (const chunk of retrievedChunks) {
      const prev = sourceMap.get(chunk.sourceLabel) ?? 0;
      if (chunk.similarityPercent > prev) {
        sourceMap.set(chunk.sourceLabel, chunk.similarityPercent);
      }
    }
    const sources = Array.from(sourceMap.entries()).map(
      ([label, percent]) => `${label} (${percent}%)`
    );

    const todayStr = new Date().toISOString().slice(0, 10);

    const systemInstruction = `Ты — дружелюбный и точный AI-консультант языкового учебного центра «LinguaSky Academy».
Сегодняшняя дата: ${todayStr}.
Отвечай на вопросы пользователей на русском языке, опираясь на предоставленный контекст из векторной базы знаний (Прайс-лист, FAQ, Расписание и контакты) и используя инструменты записи студентов.

Инструменты (Function Calling):
1. Если пользователь спрашивает о свободных окнах / свободном времени на конкретную дату (или просит подобрать время для другого студента) — обязательно вызови инструмент find_free_slots. В центре есть групповое обучение (до 12 человек в одном временном окне, поле remainingGroupSeats показывает сколько из 12 мест осталось) и индивидуальное (1 человек). Обязательно сообщай количество свободных мест в группе (например, 11/12 мест).
2. Если пользователь хочет записаться (или записать студента) и указал имя, телефон, язык, дату и время — обязательно вызови инструмент book_student. Если формат не указан явно как индивидуальный, используй формат "Групповое (до 12 чел.)". Если не хватает телефона, даты или времени, вежливо уточни недостающие данные перед записью.
3. Если пользователь спрашивает список записанных студентов или проверяет, добавлен ли он в список — обязательно вызови инструмент list_bookings.
3. Если в контексте есть точные цифры (цены в сумах, сроки рассрочки, часы работы преподавателей, телефоны, адрес), приводи их точно.

КОНТЕКСТ ИЗ ВЕКТОРНОЙ БАЗЫ ЗНАНИЙ (GOOGLE EMBEDDINGS RAG):
${contextText}`;

    const contents: Array<Record<string, unknown>> = messages.slice(-8).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${chatModel}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    let replyText = '';
    const usedTools: string[] = [];

    // Цикл до 3 шагов для обработки вызовов инструментов Gemini Function Calling
    for (let step = 0; step < 3; step++) {
      const geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents,
          tools: BOOKING_TOOLS,
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 1024,
          },
        }),
      });

      const geminiData = await geminiRes.json();
      if (!geminiRes.ok) {
        const apiMsg =
          geminiData?.error?.message || `Ошибка Gemini API (${geminiRes.status})`;
        return NextResponse.json({ error: apiMsg }, { status: geminiRes.status });
      }

      const candidateParts: Array<{
        text?: string;
        functionCall?: { name: string; args?: Record<string, unknown> };
      }> = geminiData?.candidates?.[0]?.content?.parts || [];

      const functionCalls = candidateParts.filter((p) => p.functionCall);
      if (functionCalls.length === 0) {
        replyText = candidateParts
          .map((p) => p.text || '')
          .join('')
          .trim();
        break;
      }

      // Добавляем ответ модели с functionCall в историю
      contents.push({
        role: 'model',
        parts: candidateParts,
      });

      // Выполняем каждый functionCall и возвращаем результат модели
      const responseParts: Array<Record<string, unknown>> = [];
      for (const fcPart of functionCalls) {
        const fc = fcPart.functionCall!;
        usedTools.push(fc.name);
        const toolResult = await executeToolCall(fc.name, fc.args || {});
        responseParts.push({
          functionResponse: {
            name: fc.name,
            response: toolResult,
          },
        });
      }

      contents.push({
        role: 'user',
        parts: responseParts,
      });
    }

    if (!replyText) {
      replyText = 'Не удалось сформировать ответ. Попробуйте переформулировать запрос.';
    }

    if (usedTools.length > 0 && !sources.some((s) => s.includes('Запись'))) {
      sources.push('Таблица записи студентов');
    }

    return NextResponse.json({
      reply: replyText,
      model: chatModel,
      embeddingModel,
      sources,
    });
  } catch (err) {
    console.error('Vector RAG Chat API error:', err);
    const message =
      err instanceof Error
        ? err.message
        : 'Внутренняя ошибка сервера при обращении к Vector RAG.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
