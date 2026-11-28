import fs from 'fs';
import path from 'path';
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx';
import * as XLSX from 'xlsx';

const EXPORT_DIR = path.join(process.cwd(), 'rag_data', 'export');
fs.mkdirSync(EXPORT_DIR, { recursive: true });

async function markdownToDocx(mdPath, outPath) {
  const raw = fs.readFileSync(mdPath, 'utf-8');
  const lines = raw.split(/\r?\n/);
  const children = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      children.push(new Paragraph({ text: '' }));
      continue;
    }

    if (trimmed.startsWith('# ')) {
      children.push(
        new Paragraph({
          text: trimmed.replace(/^#\s+/, ''),
          heading: HeadingLevel.HEADING_1,
        })
      );
    } else if (trimmed.startsWith('## ')) {
      children.push(
        new Paragraph({
          text: trimmed.replace(/^##\s+/, ''),
          heading: HeadingLevel.HEADING_2,
        })
      );
    } else if (trimmed.startsWith('### ')) {
      children.push(
        new Paragraph({
          text: trimmed.replace(/^###\s+/, ''),
          heading: HeadingLevel.HEADING_3,
        })
      );
    } else {
      const clean = trimmed.replace(/\*\*/g, '');
      children.push(
        new Paragraph({
          children: [new TextRun(clean)],
        })
      );
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outPath, buffer);
  console.log('Generated DOCX:', outPath);
}

function generateScheduleXlsx(outPath) {
  const teachersRows = [
    {
      '№': 1,
      'Преподаватель': 'Джеймс Харрисон (James Harrison)',
      'Язык и направление': 'Английский язык (General English, IELTS Academic)',
      'Понедельник': '10:00 – 19:30 (перерыв 14:00 – 15:00)',
      'Вторник': '14:00 – 21:00',
      'Среда': '10:00 – 19:30 (перерыв 14:00 – 15:00)',
      'Четверг': '14:00 – 21:00',
      'Пятница': '10:00 – 19:30',
      'Суббота': '11:00 – 17:00 (IELTS Mock Test и Speaking Club)',
      'Воскресенье': 'Выходной',
    },
    {
      '№': 2,
      'Преподаватель': 'Камилла Дюбуа (Camille Dubois)',
      'Язык и направление': 'Французский язык (A1–C1, DELF/DALF)',
      'Понедельник': 'Выходной',
      'Вторник': '10:00 – 20:30 (перерыв 14:00 – 15:30)',
      'Среда': '15:00 – 21:00',
      'Четверг': '10:00 – 20:30 (перерыв 14:00 – 15:30)',
      'Пятница': '15:00 – 21:00',
      'Суббота': '10:00 – 18:00 (группы выходного дня и разговорный клуб)',
      'Воскресенье': 'Выходной',
    },
    {
      '№': 3,
      'Преподаватель': 'Марко Росси (Marco Rossi)',
      'Язык и направление': 'Итальянский язык (A1–C1, CILS/CELI)',
      'Понедельник': '12:00 – 21:00 (перерыв 16:00 – 17:00)',
      'Вторник': 'Выходной',
      'Среда': '12:00 – 21:00 (перерыв 16:00 – 17:00)',
      'Четверг': '15:00 – 20:30',
      'Пятница': '12:00 – 21:00',
      'Суббота': '10:00 – 16:30',
      'Воскресенье': '11:00 – 16:00 (группы выходного дня и разговорный клуб)',
    },
    {
      '№': 4,
      'Преподаватель': 'Анна Штайнер (Anna Steiner)',
      'Язык и направление': 'Немецкий язык (A1–C1, TestDaF, Goethe-Zertifikat)',
      'Понедельник': '09:00 – 18:30 (перерыв 13:00 – 14:00)',
      'Вторник': '13:00 – 21:00',
      'Среда': '09:00 – 18:30 (перерыв 13:00 – 14:00)',
      'Четверг': '13:00 – 21:00',
      'Пятница': '09:00 – 18:30',
      'Суббота': 'Выходной',
      'Воскресенье': 'Выходной',
    },
    {
      '№': 5,
      'Преподаватель': 'Пак Сонхун (Park Sunghoon)',
      'Язык и направление': 'Корейский язык (1–6 гып, TOPIK I & II)',
      'Понедельник': '14:00 – 21:00',
      'Вторник': '10:00 – 19:30 (перерыв 14:00 – 15:00)',
      'Среда': '14:00 – 21:00',
      'Четверг': '10:00 – 19:30 (перерыв 14:00 – 15:00)',
      'Пятница': 'Выходной',
      'Суббота': '10:00 – 18:30 (интенсив TOPIK и клуб корейской культуры)',
      'Воскресенье': 'Выходной',
    },
    {
      '№': 6,
      'Преподаватель': 'Кэндзи Такахаси (Kenji Takahashi)',
      'Язык и направление': 'Японский язык (JLPT N5–N1, разговорный и кандзи)',
      'Понедельник': '13:00 – 21:00 (перерыв 16:30 – 17:30)',
      'Вторник': 'Выходной',
      'Среда': '13:00 – 21:00 (перерыв 16:30 – 17:30)',
      'Четверг': 'Выходной',
      'Пятница': '13:00 – 21:00',
      'Суббота': '10:00 – 18:00',
      'Воскресенье': '11:00 – 17:00 (практикум по Кандзи и JLPT)',
    },
    {
      '№': 7,
      'Преподаватель': 'Ли Мэйлин (Li Meiling)',
      'Язык и направление': 'Китайский язык (HSK 1–6, бизнес-китайский)',
      'Понедельник': '09:30 – 18:30 (перерыв 13:30 – 14:30)',
      'Вторник': '12:00 – 21:00 (перерыв 16:00 – 17:00)',
      'Среда': '09:30 – 18:30 (перерыв 13:30 – 14:30)',
      'Четверг': '12:00 – 21:00 (перерыв 16:00 – 17:00)',
      'Пятница': 'Выходной',
      'Суббота': '10:00 – 17:30 (подготовка к HSK и разговорный практикум)',
      'Воскресенье': 'Выходной',
    },
  ];

  const contactsRows = [
    { 'Параметр': 'Название центра', 'Значение': 'LinguaSky Academy' },
    { 'Параметр': 'Режим работы (Пн–Пт)', 'Значение': '09:00 – 21:30' },
    { 'Параметр': 'Режим работы (Суббота)', 'Значение': '09:00 – 20:00' },
    { 'Параметр': 'Режим работы (Воскресенье)', 'Значение': '10:00 – 18:00 (Speaking Clubs, Mock Tests)' },
    { 'Параметр': 'Приемная комиссия и касса', 'Значение': 'Ежедневно 09:00 – 20:00 без перерыва' },
    { 'Параметр': 'Адрес (Ташкент)', 'Значение': 'г. Ташкент, Мирабадский район, ул. Афросиаб, д. 14Б, БЦ «Sky Plaza», 3 этаж, крыло B (метро Ойбек / Космонавтов)' },
    { 'Параметр': 'Телефон для записи', 'Значение': '+998 (71) 200-45-67 / +998 (90) 123-45-67' },
    { 'Параметр': 'Telegram', 'Значение': '@linguasky_admin (запись) / @linguasky_uz (канал)' },
    { 'Параметр': 'Instagram', 'Значение': '@linguasky.academy' },
  ];

  const wb = XLSX.utils.book_new();
  const wsTeachers = XLSX.utils.json_to_sheet(teachersRows);
  const wsContacts = XLSX.utils.json_to_sheet(contactsRows);

  XLSX.utils.book_append_sheet(wb, wsTeachers, 'Расписание преподавателей');
  XLSX.utils.book_append_sheet(wb, wsContacts, 'Режим работы и контакты');

  XLSX.writeFile(wb, outPath);
  console.log('Generated XLSX:', outPath);
}

async function main() {
  await markdownToDocx(
    path.join(process.cwd(), 'rag_data', 'price_list.md'),
    path.join(EXPORT_DIR, 'price_list.docx')
  );
  await markdownToDocx(
    path.join(process.cwd(), 'rag_data', 'faq.md'),
    path.join(EXPORT_DIR, 'faq.docx')
  );
  generateScheduleXlsx(path.join(EXPORT_DIR, 'teachers_schedule.xlsx'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
