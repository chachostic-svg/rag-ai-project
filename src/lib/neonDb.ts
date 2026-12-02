import { neon } from '@neondatabase/serverless';
import type { StudentBooking } from '@/lib/bookingService';

let schemaInitialized = false;

export interface TutorProfile {
  userId: string;
  plan: 'free' | 'pro';
  lockedLanguage: string | null;
  dailySecondsUsed: number;
  lastResetDate: string; // YYYY-MM-DD
  lessonsCompleted: number;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  updatedAt: string;
}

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

function getTodayDateString(): string {
  // Текущая календарная дата (сброс в полночь 00:00)
  return new Date().toISOString().slice(0, 10);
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

  await sql`
    CREATE TABLE IF NOT EXISTS tutor_profiles (
      user_id TEXT PRIMARY KEY,
      plan TEXT NOT NULL DEFAULT 'free',
      locked_language TEXT,
      daily_seconds_used INTEGER NOT NULL DEFAULT 0,
      last_reset_date TEXT NOT NULL,
      lessons_completed INTEGER NOT NULL DEFAULT 0,
      stripe_customer_id TEXT,
      stripe_subscription_id TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

function mapTutorProfileRow(r: Record<string, unknown>): TutorProfile {
  return {
    userId: String(r.user_id),
    plan: r.plan === 'pro' ? 'pro' : 'free',
    lockedLanguage: r.locked_language ? String(r.locked_language) : null,
    dailySecondsUsed: Number(r.daily_seconds_used || 0),
    lastResetDate: String(r.last_reset_date),
    lessonsCompleted: Number(r.lessons_completed || 0),
    stripeCustomerId: r.stripe_customer_id ? String(r.stripe_customer_id) : null,
    stripeSubscriptionId: r.stripe_subscription_id ? String(r.stripe_subscription_id) : null,
    updatedAt: r.updated_at ? new Date(String(r.updated_at)).toISOString() : '',
  };
}

export async function getOrCreateTutorProfile(userId: string): Promise<TutorProfile> {
  await ensureNeonSchema();
  const sql = getSql();
  const today = getTodayDateString();

  const existing = await sql`
    SELECT * FROM tutor_profiles WHERE user_id = ${userId} LIMIT 1
  `;

  if (existing.length === 0) {
    const inserted = await sql`
      INSERT INTO tutor_profiles (user_id, plan, locked_language, daily_seconds_used, last_reset_date, lessons_completed)
      VALUES (${userId}, 'free', NULL, 0, ${today}, 0)
      RETURNING *
    `;
    return mapTutorProfileRow(inserted[0]);
  }

  let profile = mapTutorProfileRow(existing[0]);

  // Автоматический сброс суточного лимита раз в день в полночь (00:00)
  if (profile.lastResetDate !== today) {
    const resetRows = await sql`
      UPDATE tutor_profiles
      SET daily_seconds_used = 0, last_reset_date = ${today}, updated_at = NOW()
      WHERE user_id = ${userId}
      RETURNING *
    `;
    profile = mapTutorProfileRow(resetRows[0]);
  }

  return profile;
}

export async function setTutorLockedLanguage(
  userId: string,
  languageId: string
): Promise<TutorProfile> {
  const profile = await getOrCreateTutorProfile(userId);
  const sql = getSql();

  if (
    profile.plan === 'free' &&
    profile.lockedLanguage &&
    profile.lockedLanguage !== languageId
  ) {
    throw new Error(
      `На тарифе Free можно выбрать только один язык. Ваш закреплённый язык: ${profile.lockedLanguage}. Для изучения других языков перейдите на Pro.`
    );
  }

  if (!profile.lockedLanguage) {
    const updated = await sql`
      UPDATE tutor_profiles
      SET locked_language = ${languageId}, updated_at = NOW()
      WHERE user_id = ${userId}
      RETURNING *
    `;
    return mapTutorProfileRow(updated[0]);
  }

  return profile;
}

export async function recordTutorPracticeUsage(
  userId: string,
  secondsDelta: number,
  incrementLesson = false
): Promise<TutorProfile> {
  const profile = await getOrCreateTutorProfile(userId);
  const sql = getSql();

  const safeDelta = Math.max(0, Math.min(300, Math.round(secondsDelta)));
  const newSeconds = profile.dailySecondsUsed + safeDelta;
  const newLessons = profile.lessonsCompleted + (incrementLesson ? 1 : 0);

  const updated = await sql`
    UPDATE tutor_profiles
    SET
      daily_seconds_used = ${newSeconds},
      lessons_completed = ${newLessons},
      updated_at = NOW()
    WHERE user_id = ${userId}
    RETURNING *
  `;
  return mapTutorProfileRow(updated[0]);
}

export async function upgradeTutorProfileToPro(
  userId: string,
  stripeCustomerId?: string | null,
  stripeSubscriptionId?: string | null
): Promise<TutorProfile> {
  await getOrCreateTutorProfile(userId);
  const sql = getSql();

  const updated = await sql`
    UPDATE tutor_profiles
    SET
      plan = 'pro',
      stripe_customer_id = COALESCE(${stripeCustomerId || null}, stripe_customer_id),
      stripe_subscription_id = COALESCE(${stripeSubscriptionId || null}, stripe_subscription_id),
      updated_at = NOW()
    WHERE user_id = ${userId}
    RETURNING *
  `;
  return mapTutorProfileRow(updated[0]);
}
