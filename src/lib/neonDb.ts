import { neon } from '@neondatabase/serverless';
import type { StudentBooking } from '@/lib/bookingService';

let schemaInitialized = false;

export function hasNeonDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured for Neon PostgreSQL.');
  }
  return neon(url);
}

async function ensureNeonSchema() {
  if (schemaInitialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS student_bookings (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      teacher TEXT NOT NULL,
      language TEXT NOT NULL,
      student_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT 'Не указан',
      format TEXT NOT NULL DEFAULT 'Групповое (до 12 чел.)',
      status TEXT NOT NULL DEFAULT 'Записан',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  schemaInitialized = true;
}

export async function listBookingsFromNeon(): Promise<StudentBooking[]> {
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, date, time, teacher, language, student_name, phone, level, format, status, created_at
    FROM student_bookings
    ORDER BY created_at ASC
  `;

  return rows.map((r) => ({
    id: String(r.id),
    date: String(r.date),
    time: String(r.time),
    teacher: String(r.teacher),
    language: String(r.language),
    studentName: String(r.student_name),
    phone: String(r.phone),
    level: String(r.level),
    format: String(r.format),
    status: String(r.status),
    createdAt: r.created_at ? new Date(String(r.created_at)).toISOString() : '',
  }));
}

export async function insertBookingIntoNeon(booking: StudentBooking): Promise<void> {
  await ensureNeonSchema();
  const sql = getSql();
  await sql`
    INSERT INTO student_bookings (
      id, date, time, teacher, language, student_name, phone, level, format, status, created_at
    ) VALUES (
      ${booking.id},
      ${booking.date},
      ${booking.time},
      ${booking.teacher},
      ${booking.language},
      ${booking.studentName},
      ${booking.phone},
      ${booking.level},
      ${booking.format},
      ${booking.status},
      ${booking.createdAt}
    )
    ON CONFLICT (id) DO NOTHING;
  `;
}
