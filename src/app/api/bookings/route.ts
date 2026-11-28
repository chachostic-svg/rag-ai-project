import { NextRequest, NextResponse } from 'next/server';
import {
  listAllBookings,
  findFreeSlots,
  bookStudent,
} from '@/lib/bookingService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');
    const language = searchParams.get('language') || undefined;
    const teacher = searchParams.get('teacher') || undefined;

    if (date) {
      const slots = await findFreeSlots({ date, language, teacher });
      return NextResponse.json({ ok: true, ...slots });
    }

    const data = await listAllBookings();
    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка чтения записей.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { studentName, phone, language, teacher, date, time, level, format } =
      body || {};

    if (!studentName || !phone || !language || !date || !time) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Обязательные поля: studentName, phone, language, date (YYYY-MM-DD), time (HH:MM).',
        },
        { status: 400 }
      );
    }

    const result = await bookStudent({
      studentName,
      phone,
      language,
      teacher,
      date,
      time,
      level,
      format,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка записи студента.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
