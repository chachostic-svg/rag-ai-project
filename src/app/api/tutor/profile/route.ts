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
} from '@/lib/tutorCurriculum';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId')?.trim();

    if (!userId) {
      return NextResponse.json({ ok: false, error: 'Не передан userId.' }, { status: 400 });
    }

    const profile = await getOrCreateTutorProfile(userId);
    const remainingSeconds =
      profile.plan === 'pro'
        ? null
        : Math.max(0, FREE_DAILY_LIMIT_SECONDS - profile.dailySecondsUsed);

    const remainingLessons =
      profile.plan === 'pro'
        ? null
        : Math.max(0, FREE_MAX_LESSONS - profile.lessonsCompleted);

    return NextResponse.json({
      ok: true,
      profile,
      limits: {
        dailyLimitSeconds: FREE_DAILY_LIMIT_SECONDS,
        remainingSeconds,
        maxFreeLessons: FREE_MAX_LESSONS,
        remainingLessons,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка загрузки профиля.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userId = String(body?.userId || '').trim();
    const action = String(body?.action || '').trim();

    if (!userId) {
      return NextResponse.json({ ok: false, error: 'Не передан userId.' }, { status: 400 });
    }

    if (action === 'select_language') {
      const languageId = String(body?.languageId || '').trim();
      const validLang = TUTOR_LANGUAGES.some((l) => l.id === languageId);
      if (!validLang) {
        return NextResponse.json({ ok: false, error: 'Неизвестный язык.' }, { status: 400 });
      }

      try {
        const profile = await setTutorLockedLanguage(userId, languageId);
        return NextResponse.json({ ok: true, profile });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Язык недоступен на Free.';
        return NextResponse.json({ ok: false, error: msg, code: 'FREE_LANGUAGE_LOCKED' }, { status: 403 });
      }
    }

    if (action === 'tick_usage') {
      const secondsDelta = Number(body?.secondsDelta || 0);
      const profile = await recordTutorPracticeUsage(userId, secondsDelta, false);
      const remainingSeconds =
        profile.plan === 'pro'
          ? null
          : Math.max(0, FREE_DAILY_LIMIT_SECONDS - profile.dailySecondsUsed);

      return NextResponse.json({
        ok: true,
        profile,
        remainingSeconds,
      });
    }

    return NextResponse.json({ ok: false, error: 'Неизвестное действие.' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка обновления профиля.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
