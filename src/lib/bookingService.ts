import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import {
  extractGoogleFileId,
  getServiceAccountAccessToken,
} from '@/lib/googleDriveSync';
import {
  hasNeonDatabase,
  listBookingsFromNeon,
  insertBookingIntoNeon,
} from '@/lib/neonDb';

export interface StudentBooking {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  teacher: string;
  language: string;
  studentName: string;
  phone: string;
  level: string;
  format: string;
  status: string;
  createdAt: string;
}

export interface FreeSlotResult {
  date: string;
  weekday: string;
  teacher: string;
  language: string;
  workHours: string;
  maxGroupCapacity: number;
  freeSlots: string[];
  bookedSlots: string[];
  slotDetails: Array<{
    time: string;
    bookedCount: number;
    remainingGroupSeats: number;
    hasIndividualBooking: boolean;
  }>;
}

const MAX_GROUP_CAPACITY = 12;

interface TeacherScheduleEntry {
  teacher: string;
  language: string;
  days: Record<number, string>; // 0=Вс, 1=Пн, ..., 6=Сб
}

const DEFAULT_TEACHER_SCHEDULES: TeacherScheduleEntry[] = [
  {
    teacher: 'Джеймс Харрисон (James Harrison)',
    language: 'Английский язык',
    days: {
      1: '10:00 – 19:30 (перерыв 14:00 – 15:00)',
      2: '14:00 – 21:00',
      3: '10:00 – 19:30 (перерыв 14:00 – 15:00)',
      4: '14:00 – 21:00',
      5: '10:00 – 19:30',
      6: '11:00 – 17:00',
      0: 'Выходной',
    },
  },
  {
    teacher: 'Камилла Дюбуа (Camille Dubois)',
    language: 'Французский язык',
    days: {
      1: 'Выходной',
      2: '10:00 – 20:30 (перерыв 14:00 – 15:30)',
      3: '15:00 – 21:00',
      4: '10:00 – 20:30 (перерыв 14:00 – 15:30)',
      5: '15:00 – 21:00',
      6: '10:00 – 18:00',
      0: 'Выходной',
    },
  },
  {
    teacher: 'Марко Росси (Marco Rossi)',
    language: 'Итальянский язык',
    days: {
      1: '12:00 – 21:00 (перерыв 16:00 – 17:00)',
      2: 'Выходной',
      3: '12:00 – 21:00 (перерыв 16:00 – 17:00)',
      4: '15:00 – 20:30',
      5: '12:00 – 21:00',
      6: '10:00 – 16:30',
      0: '11:00 – 16:00',
    },
  },
  {
    teacher: 'Анна Штайнер (Anna Steiner)',
    language: 'Немецкий язык',
    days: {
      1: '09:00 – 18:30 (перерыв 13:00 – 14:00)',
      2: '13:00 – 21:00',
      3: '09:00 – 18:30 (перерыв 13:00 – 14:00)',
      4: '13:00 – 21:00',
      5: '09:00 – 18:30',
      6: 'Выходной',
      0: 'Выходной',
    },
  },
  {
    teacher: 'Пак Сонхун (Park Sunghoon)',
    language: 'Корейский язык',
    days: {
      1: '14:00 – 21:00',
      2: '10:00 – 19:30 (перерыв 14:00 – 15:00)',
      3: '14:00 – 21:00',
      4: '10:00 – 19:30 (перерыв 14:00 – 15:00)',
      5: 'Выходной',
      6: '10:00 – 18:30',
      0: 'Выходной',
    },
  },
  {
    teacher: 'Кэндзи Такахаси (Kenji Takahashi)',
    language: 'Японский язык',
    days: {
      1: '13:00 – 21:00 (перерыв 16:30 – 17:30)',
      2: 'Выходной',
      3: '13:00 – 21:00 (перерыв 16:30 – 17:30)',
      4: 'Выходной',
      5: '13:00 – 21:00',
      6: '10:00 – 18:00',
      0: '11:00 – 17:00',
    },
  },
  {
    teacher: 'Ли Мэйлин (Li Meiling)',
    language: 'Китайский язык',
    days: {
      1: '09:30 – 18:30 (перерыв 13:30 – 14:30)',
      2: '12:00 – 21:00 (перерыв 16:00 – 17:00)',
      3: '09:30 – 18:30 (перерыв 13:30 – 14:30)',
      4: '12:00 – 21:00 (перерыв 16:00 – 17:00)',
      5: 'Выходной',
      6: '10:00 – 17:30',
      0: 'Выходной',
    },
  },
];

const WEEKDAY_NAMES = [
  'Воскресенье',
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
];

const LOCAL_XLSX_PATH = path.join(
  process.cwd(),
  'rag_data',
  'export',
  'teachers_schedule.xlsx'
);
const BOOKING_SHEET_NAME = 'Запись студентов';
const BOOKING_HEADERS = [
  'ID',
  'Дата',
  'Время',
  'Преподаватель',
  'Язык',
  'Имя студента',
  'Телефон',
  'Уровень',
  'Формат',
  'Статус',
  'Создано',
];

function getTargetSpreadsheetId(): string | null {
  const bookingUrl = process.env.GOOGLE_SHEET_BOOKING_URL?.trim();
  if (bookingUrl && bookingUrl.includes('/spreadsheets/d/')) {
    return extractGoogleFileId(bookingUrl);
  }
  const scheduleUrl = process.env.GOOGLE_SHEET_SCHEDULE_URL?.trim();
  if (scheduleUrl && scheduleUrl.includes('/spreadsheets/d/')) {
    return extractGoogleFileId(scheduleUrl);
  }
  return null;
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function generateHourlySlots(workHoursText: string): string[] {
  if (!workHoursText || workHoursText.toLowerCase().includes('выходной')) {
    return [];
  }

  const mainMatch = workHoursText.match(/(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/);
  if (!mainMatch) return [];

  const startMin = parseTimeToMinutes(mainMatch[1]);
  const endMin = parseTimeToMinutes(mainMatch[2]);

  let breakStart = -1;
  let breakEnd = -1;
  const breakMatch = workHoursText.match(
    /перерыв\s+(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/i
  );
  if (breakMatch) {
    breakStart = parseTimeToMinutes(breakMatch[1]);
    breakEnd = parseTimeToMinutes(breakMatch[2]);
  }

  const slots: string[] = [];
  // Шаг 60 минут; последний урок должен закончиться не позже конца рабочего дня
  for (let t = startMin; t + 60 <= endMin; t += 60) {
    if (breakStart >= 0 && t < breakEnd && t + 60 > breakStart) {
      continue;
    }
    slots.push(minutesToTime(t));
  }
  return slots;
}

async function resolveGoogleBookingSheetTitle(
  spreadsheetId: string,
  accessToken: string
): Promise<string> {
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );

  if (!metaRes.ok) {
    const errText = await metaRes.text();
    throw new Error(`Google Sheets API error (${metaRes.status}): ${errText}`);
  }

  const meta = await metaRes.json();
  const sheets: Array<{ properties?: { title?: string } }> = meta?.sheets || [];
  const existingBookingTab = sheets.find(
    (s) => s.properties?.title === BOOKING_SHEET_NAME
  )?.properties?.title;

  const firstSheetTitle = sheets[0]?.properties?.title;
  let targetTitle = existingBookingTab || firstSheetTitle || BOOKING_SHEET_NAME;

  // Проверяем ячейку A1 первого листа: если лист пустой или уже с нашей шапкой "ID", пишем прямо в него
  if (!existingBookingTab && firstSheetTitle) {
    const checkRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
        `${firstSheetTitle}!A1:B1`
      )}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      }
    );
    if (checkRes.ok) {
      const checkData = await checkRes.json();
      const firstRow: string[] = checkData?.values?.[0] || [];
      if (firstRow.length === 0 || firstRow[0] === 'ID') {
        targetTitle = firstSheetTitle;
        if (firstRow.length === 0) {
          await fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
              `${targetTitle}!A1`
            )}?valueInputOption=USER_ENTERED`,
            {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ values: [BOOKING_HEADERS] }),
            }
          );
        }
        return targetTitle;
      }
    }
    targetTitle = BOOKING_SHEET_NAME;
  }

  if (!sheets.some((s) => s.properties?.title === targetTitle)) {
    const addRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [{ addSheet: { properties: { title: targetTitle } } }],
        }),
      }
    );
    if (!addRes.ok) {
      const errText = await addRes.text();
      throw new Error(`Не удалось создать лист "${targetTitle}": ${errText}`);
    }

    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
        `${targetTitle}!A1`
      )}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: [BOOKING_HEADERS] }),
      }
    );
  }

  return targetTitle;
}

async function readBookingsFromGoogleSheet(
  spreadsheetId: string,
  accessToken: string
): Promise<StudentBooking[]> {
  const sheetTitle = await resolveGoogleBookingSheetTitle(spreadsheetId, accessToken);

  const range = encodeURIComponent(`${sheetTitle}!A2:K1000`);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Sheets read error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rows: string[][] = data?.values || [];

  return rows
    .filter((r) => r.length >= 6)
    .map((r) => ({
      id: r[0] || '',
      date: r[1] || '',
      time: r[2] || '',
      teacher: r[3] || '',
      language: r[4] || '',
      studentName: r[5] || '',
      phone: r[6] || '',
      level: r[7] || '',
      format: r[8] || '',
      status: r[9] || 'Записан',
      createdAt: r[10] || '',
    }));
}

async function appendBookingToGoogleSheet(
  spreadsheetId: string,
  accessToken: string,
  booking: StudentBooking
): Promise<void> {
  const sheetTitle = await resolveGoogleBookingSheetTitle(spreadsheetId, accessToken);

  const range = encodeURIComponent(`${sheetTitle}!A:K`);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [
          [
            booking.id,
            booking.date,
            booking.time,
            booking.teacher,
            booking.language,
            booking.studentName,
            booking.phone,
            booking.level,
            booking.format,
            booking.status,
            booking.createdAt,
          ],
        ],
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Sheets append error (${res.status}): ${errText}`);
  }
}

function readBookingsFromLocalXlsx(): StudentBooking[] {
  if (!fs.existsSync(LOCAL_XLSX_PATH)) return [];
  const fileBuffer = fs.readFileSync(LOCAL_XLSX_PATH);
  const wb = XLSX.read(fileBuffer, { type: 'buffer' });
  const ws = wb.Sheets[BOOKING_SHEET_NAME];
  if (!ws) return [];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
  return rows.map((r) => ({
    id: String(r['ID'] || ''),
    date: String(r['Дата'] || ''),
    time: String(r['Время'] || ''),
    teacher: String(r['Преподаватель'] || ''),
    language: String(r['Язык'] || ''),
    studentName: String(r['Имя студента'] || ''),
    phone: String(r['Телефон'] || ''),
    level: String(r['Уровень'] || ''),
    format: String(r['Формат'] || ''),
    status: String(r['Статус'] || 'Записан'),
    createdAt: String(r['Создано'] || ''),
  }));
}

function appendBookingToLocalXlsx(booking: StudentBooking): void {
  if (!fs.existsSync(LOCAL_XLSX_PATH)) return;
  const fileBuffer = fs.readFileSync(LOCAL_XLSX_PATH);
  const wb = XLSX.read(fileBuffer, { type: 'buffer' });
  const existing = readBookingsFromLocalXlsx();
  existing.push(booking);

  const sheetRows = existing.map((b) => ({
    ID: b.id,
    Дата: b.date,
    Время: b.time,
    Преподаватель: b.teacher,
    Язык: b.language,
    'Имя студента': b.studentName,
    Телефон: b.phone,
    Уровень: b.level,
    Формат: b.format,
    Статус: b.status,
    Создано: b.createdAt,
  }));

  const newWs = XLSX.utils.json_to_sheet(sheetRows, { header: BOOKING_HEADERS });
  wb.Sheets[BOOKING_SHEET_NAME] = newWs;
  if (!wb.SheetNames.includes(BOOKING_SHEET_NAME)) {
    wb.SheetNames.push(BOOKING_SHEET_NAME);
  }
  const outBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  fs.writeFileSync(LOCAL_XLSX_PATH, outBuf);
}

export async function listAllBookings(): Promise<{
  bookings: StudentBooking[];
  storage: 'neon-postgres' | 'google-sheets' | 'local-excel';
}> {
  if (hasNeonDatabase()) {
    const bookings = await listBookingsFromNeon();
    return { bookings, storage: 'neon-postgres' };
  }

  const spreadsheetId = getTargetSpreadsheetId();
  const accessToken = await getServiceAccountAccessToken();

  if (spreadsheetId && accessToken) {
    const bookings = await readBookingsFromGoogleSheet(spreadsheetId, accessToken);
    return { bookings, storage: 'google-sheets' };
  }

  return { bookings: readBookingsFromLocalXlsx(), storage: 'local-excel' };
}

export async function findFreeSlots(params: {
  date: string;
  language?: string;
  teacher?: string;
}): Promise<{
  date: string;
  weekday: string;
  results: FreeSlotResult[];
  storage: 'neon-postgres' | 'google-sheets' | 'local-excel';
}> {
  const parsedDate = new Date(`${params.date}T12:00:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error('Некорректный формат даты. Используйте YYYY-MM-DD (например, 2026-11-30).');
  }

  const dayOfWeek = parsedDate.getDay();
  const weekday = WEEKDAY_NAMES[dayOfWeek];

  const { bookings, storage } = await listAllBookings();

  const langFilter = params.language?.toLowerCase().trim() || '';
  const teacherFilter = params.teacher?.toLowerCase().trim() || '';

  const matchingTeachers = DEFAULT_TEACHER_SCHEDULES.filter((t) => {
    const langOk = !langFilter || t.language.toLowerCase().includes(langFilter);
    const teacherOk = !teacherFilter || t.teacher.toLowerCase().includes(teacherFilter);
    return langOk && teacherOk;
  });

  const results: FreeSlotResult[] = matchingTeachers.map((t) => {
    const workHours = t.days[dayOfWeek] || 'Выходной';
    const allSlots = generateHourlySlots(workHours);

    const dayBookings = bookings.filter(
      (b) =>
        b.date === params.date &&
        b.status !== 'Отменен' &&
        (b.teacher.toLowerCase().includes(t.teacher.split(' ')[0].toLowerCase()) ||
          t.teacher.toLowerCase().includes(b.teacher.toLowerCase()))
    );

    const slotDetails = allSlots.map((time) => {
      const slotBookings = dayBookings.filter((b) => b.time === time);
      const hasIndividualBooking = slotBookings.some((b) =>
        b.format.toLowerCase().includes('индивидуальн')
      );
      const bookedCount = slotBookings.length;
      const remainingGroupSeats = hasIndividualBooking
        ? 0
        : Math.max(0, MAX_GROUP_CAPACITY - bookedCount);
      return {
        time,
        bookedCount,
        remainingGroupSeats,
        hasIndividualBooking,
      };
    });

    const bookedSlots = slotDetails
      .filter((s) => s.remainingGroupSeats === 0)
      .map((s) => s.time);

    const freeSlots = slotDetails
      .filter((s) => s.remainingGroupSeats > 0)
      .map((s) => s.time);

    return {
      date: params.date,
      weekday,
      teacher: t.teacher,
      language: t.language,
      workHours,
      maxGroupCapacity: MAX_GROUP_CAPACITY,
      freeSlots,
      bookedSlots,
      slotDetails,
    };
  });

  return { date: params.date, weekday, results, storage };
}

export async function bookStudent(params: {
  studentName: string;
  phone: string;
  language: string;
  teacher?: string;
  date: string;
  time: string;
  level?: string;
  format?: string;
}): Promise<{
  booking: StudentBooking;
  storage: 'neon-postgres' | 'google-sheets' | 'local-excel';
}> {
  // Находим преподавателя по языку или имени
  const teacherEntry =
    DEFAULT_TEACHER_SCHEDULES.find(
      (t) =>
        params.teacher &&
        t.teacher.toLowerCase().includes(params.teacher.toLowerCase().trim())
    ) ||
    DEFAULT_TEACHER_SCHEDULES.find((t) =>
      t.language.toLowerCase().includes(params.language.toLowerCase().trim())
    );

  const resolvedTeacher = teacherEntry?.teacher || params.teacher || 'Дежурный преподаватель';
  const resolvedLanguage = teacherEntry?.language || params.language;
  const resolvedFormat = params.format?.trim() || 'Групповое (до 12 чел.)';
  const isIndividual = resolvedFormat.toLowerCase().includes('индивидуальн');

  // Проверяем вместимость слота (индивидуально = 1 чел., группа = до 12 чел.)
  if (params.date && params.time && teacherEntry) {
    const { results } = await findFreeSlots({
      date: params.date,
      teacher: resolvedTeacher,
    });
    const slotInfo = results[0];
    if (slotInfo) {
      if (slotInfo.workHours.toLowerCase().includes('выходной')) {
        throw new Error(
          `У преподавателя ${resolvedTeacher} ${params.date} (${slotInfo.weekday}) — выходной день.`
        );
      }

      const targetSlot = slotInfo.slotDetails.find((s) => s.time === params.time);
      if (!targetSlot) {
        throw new Error(
          `Время ${params.time} вне рабочего графика (${slotInfo.workHours}). Доступные окна на ${params.date}: ${
            slotInfo.freeSlots.join(', ') || 'нет окон'
          }.`
        );
      }

      if (targetSlot.hasIndividualBooking) {
        throw new Error(
          `Время ${params.time} на ${params.date} у преподавателя ${resolvedTeacher} уже занято индивидуальным занятием.`
        );
      }

      if (isIndividual && targetSlot.bookedCount > 0) {
        throw new Error(
          `На ${params.time} (${params.date}) уже есть групповая запись (${targetSlot.bookedCount}/${MAX_GROUP_CAPACITY} чел.), поэтому индивидуальный урок на это время поставить нельзя.`
        );
      }

      if (!isIndividual && targetSlot.remainingGroupSeats <= 0) {
        throw new Error(
          `Группа на ${params.time} (${params.date}) у преподавателя ${resolvedTeacher} уже полностью заполнена (${MAX_GROUP_CAPACITY}/${MAX_GROUP_CAPACITY} чел.).`
        );
      }
    }
  }

  const booking: StudentBooking = {
    id: `BK-${Date.now().toString().slice(-6)}`,
    date: params.date,
    time: params.time,
    teacher: resolvedTeacher,
    language: resolvedLanguage,
    studentName: params.studentName.trim(),
    phone: params.phone.trim(),
    level: params.level?.trim() || 'Не указан',
    format: resolvedFormat,
    status: 'Записан',
    createdAt: new Date().toISOString(),
  };

  // Сохраняем в локальный Excel (на Vercel файловая система read-only, поэтому ошибки записи игнорируем)
  try {
    appendBookingToLocalXlsx(booking);
  } catch {
    // Vercel serverless read-only filesystem
  }

  let savedToNeon = false;
  if (hasNeonDatabase()) {
    await insertBookingIntoNeon(booking);
    savedToNeon = true;
  }

  const spreadsheetId = getTargetSpreadsheetId();
  const accessToken = await getServiceAccountAccessToken();

  if (spreadsheetId && accessToken) {
    await appendBookingToGoogleSheet(spreadsheetId, accessToken, booking);
    return { booking, storage: savedToNeon ? 'neon-postgres' : 'google-sheets' };
  }

  if (savedToNeon) {
    return { booking, storage: 'neon-postgres' };
  }

  return { booking, storage: 'local-excel' };
}
