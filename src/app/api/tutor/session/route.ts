import { NextRequest, NextResponse } from 'next/server';
import {
  getOrCreateTutorProfile,
  setTutorLockedLanguage,
  recordTutorPracticeUsage,
} from '@/lib/neonDb';
import {
  FREE_DAILY_LIMIT_SECONDS,
  FREE_MAX_LESSONS,
  TUTOR_LANGUAGES,
  TUTOR_STAGES,
  TUTOR_MODES,
  TutorLanguageId,
  TutorStageId,
  TutorModeId,
} from '@/lib/tutorCurriculum';
import { generateTutorResponse } from '@/lib/tutorFallbackEngine';

export const dynamic = 'force-dynamic';

const GEMINI_MODEL = process.env.GEMINI_CHAT_MODEL || 'gemini-3.5-flash-lite';

interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userId = String(body?.userId || '').trim();
    const languageId = String(body?.languageId || '') as TutorLanguageId;
    const stageId = String(body?.stageId || 'beginner') as TutorStageId;
    const modeId = String(body?.modeId || 'lessons') as TutorModeId;
    const lessonNumber = body?.lessonNumber ? Number(body.lessonNumber) : undefined;
    const messages: TutorMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const elapsedSeconds = Number(body?.elapsedSeconds || 20);

    if (!userId || messages.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Не переданы userId или сообщения.' },
        { status: 400 }
      );
    }

    const langInfo = TUTOR_LANGUAGES.find((l) => l.id === languageId);
    const stageInfo = TUTOR_STAGES.find((s) => s.id === stageId) || TUTOR_STAGES[0];
    const modeInfo = TUTOR_MODES.find((m) => m.id === modeId) || TUTOR_MODES[0];

    if (!langInfo) {
      return NextResponse.json({ ok: false, error: 'Выбран неизвестный язык.' }, { status: 400 });
    }

    let profile = await getOrCreateTutorProfile(userId);

    // 1. Проверка ограничений тарифа Free
    if (profile.plan === 'free') {
      // Правило 1: На Free доступен только 1 язык
      if (profile.lockedLanguage && profile.lockedLanguage !== languageId) {
        const lockedName =
          TUTOR_LANGUAGES.find((l) => l.id === profile.lockedLanguage)?.name ||
          profile.lockedLanguage;
        return NextResponse.json(
          {
            ok: false,
            code: 'FREE_LANGUAGE_LOCKED',
            error: `В бесплатном тарифе Free можно изучать только один язык (${lockedName}). Чтобы открыть все 7 языков, перейдите на Pro.`,
          },
          { status: 403 }
        );
      }

      // Если язык ещё не был закреплён — закрепляем его
      if (!profile.lockedLanguage) {
        profile = await setTutorLockedLanguage(userId, languageId);
      }

      // Правило 2: Pro-режимы недоступны на Free
      if (modeInfo.tier === 'pro') {
        return NextResponse.json(
          {
            ok: false,
            code: 'PRO_FEATURE_REQUIRED',
            error: `Режим «${modeInfo.label}» доступен только на тарифе Pro. На Free доступны базовые темы, 5 уроков, квизы, задачи, грамматика и правописание.`,
          },
          { status: 403 }
        );
      }

      // Правило 3: Лимит 10 минут (600 сек) в день, сброс в полночь
      if (profile.dailySecondsUsed >= FREE_DAILY_LIMIT_SECONDS) {
        return NextResponse.json(
          {
            ok: false,
            code: 'FREE_DAILY_LIMIT_EXCEEDED',
            error:
              'Ваш дневной лимит Free (10 минут практики) исчерпан. Бесплатный лимит автоматически обновится в полночь (00:00), либо вы можете перейти на Pro для безлимитной практики.',
          },
          { status: 403 }
        );
      }

      // Правило 4: Максимум 5 бесплатных уроков
      if (modeId === 'lessons' && profile.lessonsCompleted >= FREE_MAX_LESSONS) {
        return NextResponse.json(
          {
            ok: false,
            code: 'FREE_LESSONS_LIMIT_EXCEEDED',
            error:
              'Вы уже прошли все 5 бесплатных уроков на тарифе Free. Продолжить безлимитное обучение и открыть Speaking / Listening / Разбор Writing можно на тарифе Pro.',
          },
          { status: 403 }
        );
      }
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    let reply = '';
    let usedModel = GEMINI_MODEL;

    if (apiKey) {
      const systemInstruction = `Ты — персональный AI-репетитор языкового центра «LinguaSky Academy».
Параметры текущей сессии ученика:
- Изучаемый язык: ${langInfo.name} (${langInfo.flag}), целевые экзамены: ${langInfo.examName}
- Этап (уровень): ${stageInfo.label} (${stageInfo.cefr}) — ${stageInfo.description}
- Режим тренировки: ${modeInfo.label} (${modeInfo.description})
${lessonNumber ? `- Номер урока: Урок ${lessonNumber} из 5 бесплатных базовых уроков` : ''}
- Тариф ученика: ${profile.plan.toUpperCase()}

Инструкции по работе:
1. Адаптируй лексику, сложность грамматики и темп строго под этап «${stageInfo.label} (${stageInfo.cefr})».
2. Объясняй правила на русском языке понятно и дружелюбно, а примеры, диалоги и задания давай на изучаемом языке (${langInfo.name}) с переводом и транскрипцией/чтением при необходимости.
3. Специфика режима «${modeInfo.label}»:
   - Если это "Базовые уроки": дай краткое объяснение темы, 3–5 ключевых фраз с примерами и 1 интерактивное задание в конце.
   - Если это "Квизы": задай 1–3 вопроса с вариантами A/B/C/D и проверь ответы ученика.
   - Если это "Задачи": дай практическую ситуацию (перевод или диалог) и оцени ответ ученика.
   - Если это "Грамматика": объясни правило по шагам и дай упражнение.
   - Если это "Правописание": проверь орфографию/иероглифы/пунктуацию, укажи ошибки и объясни правильное написание.
   - Если это Pro-режим ("Произношение" / "Speaking"): оцени распознанную речь ученика, укажи сложные звуки, интонацию и предложи естественные фразы носителей.
   - Если это Pro-режим ("Listening"): сначала напиши текст-аудиоскрипт на изучаемом языке (которое озвучит браузер), а затем 2–3 вопроса на понимание без спойлеров перевода.
   - Если это Pro-режим ("Разбор Writing"): сделай детальный разбор эссе/текста ученика (Grammar, Vocabulary, Coherence, Task Response), исправь ошибки и поставь ориентировочный балл.
4. Отвечай структурированно и мотивирующе.`;

      const contents = messages.slice(-10).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      try {
        const geminiRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemInstruction }] },
            contents,
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 1200,
            },
          }),
        });

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          reply =
            geminiData?.candidates?.[0]?.content?.parts
              ?.map((p: { text?: string }) => p.text || '')
              .join('')
              .trim() || '';
        }
      } catch {
        // Если внешний Gemini API недоступен или нет ключа/квоты — используем встроенный движок
      }
    }

    if (!reply) {
      usedModel = 'linguasky-builtin-tutor';
      const lastUserText = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
      reply = generateTutorResponse({
        languageId,
        stageId,
        modeId,
        lessonNumber,
        userMessage: lastUserText,
      });
    }

    // Списываем время практики и (при первом сообщении в уроке) учитываем урок
    const isNewLessonStart = Boolean(lessonNumber && messages.length === 1 && modeId === 'lessons');
    const updatedProfile = await recordTutorPracticeUsage(
      userId,
      elapsedSeconds,
      isNewLessonStart
    );

    return NextResponse.json({
      ok: true,
      reply,
      model: usedModel,
      profile: updatedProfile,
    });
  } catch (err) {
    console.error('Tutor session error:', err);
    const message = err instanceof Error ? err.message : 'Ошибка сессии AI-репетитора.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
