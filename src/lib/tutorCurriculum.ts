export type TutorLanguageId =
  | 'english'
  | 'french'
  | 'italian'
  | 'german'
  | 'korean'
  | 'japanese'
  | 'chinese';

export type TutorStageId = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type TutorModeId =
  | 'lessons'
  | 'quiz'
  | 'tasks'
  | 'grammar'
  | 'spelling'
  | 'pronunciation'
  | 'speaking'
  | 'listening'
  | 'writing_review';

export interface TutorLanguageInfo {
  id: TutorLanguageId;
  name: string;
  flag: string;
  speechLang: string;
  examName: string;
  sampleGreeting: string;
}

export interface TutorStageInfo {
  id: TutorStageId;
  label: string;
  cefr: string;
  description: string;
}

export interface TutorModeInfo {
  id: TutorModeId;
  label: string;
  tier: 'free' | 'pro';
  description: string;
  defaultPrompt: string;
}

export const FREE_DAILY_LIMIT_SECONDS = 600; // 10 минут практики в день
export const FREE_MAX_LESSONS = 5; // 5 бесплатных уроков
export const PRO_PRICE_USD_CENTS = 1900; // $19 / месяц

export const TUTOR_LANGUAGES: TutorLanguageInfo[] = [
  {
    id: 'english',
    name: 'Английский язык',
    flag: '🇬🇧',
    speechLang: 'en-US',
    examName: 'IELTS / TOEFL',
    sampleGreeting: 'Hello! Tell me about your day or ask me to start a lesson.',
  },
  {
    id: 'french',
    name: 'Французский язык',
    flag: '🇫🇷',
    speechLang: 'fr-FR',
    examName: 'DELF / DALF',
    sampleGreeting: 'Bonjour ! Prêt pour votre leçon de français ?',
  },
  {
    id: 'italian',
    name: 'Итальянский язык',
    flag: '🇮🇹',
    speechLang: 'it-IT',
    examName: 'CILS / CELI',
    sampleGreeting: 'Ciao! Iniziamo la nostra lezione di italiano.',
  },
  {
    id: 'german',
    name: 'Немецкий язык',
    flag: '🇩🇪',
    speechLang: 'de-DE',
    examName: 'TestDaF / Goethe',
    sampleGreeting: 'Hallo! Bereit für deine Deutschstunde?',
  },
  {
    id: 'korean',
    name: 'Корейский язык',
    flag: '🇰🇷',
    speechLang: 'ko-KR',
    examName: 'TOPIK I–II',
    sampleGreeting: '안녕하세요! 오늘 한국어 공부를 시작해 볼까요?',
  },
  {
    id: 'japanese',
    name: 'Японский язык',
    flag: '🇯🇵',
    speechLang: 'ja-JP',
    examName: 'JLPT N5–N1',
    sampleGreeting: 'こんにちは！日本語のレッスンを始めましょう。',
  },
  {
    id: 'chinese',
    name: 'Китайский язык',
    flag: '🇨🇳',
    speechLang: 'zh-CN',
    examName: 'HSK 1–6',
    sampleGreeting: '你好！今天我们来练习中文吧。',
  },
];

export const TUTOR_STAGES: TutorStageInfo[] = [
  {
    id: 'beginner',
    label: 'Начальный',
    cefr: 'A1–A2',
    description: 'Алфавит, базовые фразы, простая грамматика и повседневное общение.',
  },
  {
    id: 'intermediate',
    label: 'Средний',
    cefr: 'B1',
    description: 'Уверенные диалоги, сложные времена, чтение новостей и рабочих писем.',
  },
  {
    id: 'advanced',
    label: 'Продвинутый',
    cefr: 'B2–C1',
    description: 'Свободная аргументация, идиомы, бизнес-лексика и академический стиль.',
  },
  {
    id: 'expert',
    label: 'Эксперт',
    cefr: 'C1–C2 / Экзамены',
    description: 'Уровень носителя, тонкости стилистики и подготовка к международным экзаменам.',
  },
];

export const TUTOR_MODES: TutorModeInfo[] = [
  {
    id: 'lessons',
    label: 'Базовые уроки',
    tier: 'free',
    description: 'Структурированные уроки с теорией и практикой (до 5 уроков на Free).',
    defaultPrompt: 'Проведи со мной интерактивный урок по базовой теме моего уровня и дай мини-упражнение.',
  },
  {
    id: 'quiz',
    label: 'Квизы',
    tier: 'free',
    description: 'Быстрые тесты с вариантами ответов и мгновенным разбором.',
    defaultPrompt: 'Задай мне квиз из 3 вопросов по текущей ступени языка и проверь мои ответы.',
  },
  {
    id: 'tasks',
    label: 'Задачи',
    tier: 'free',
    description: 'Практические задания на перевод, составление фраз и ситуации.',
    defaultPrompt: 'Дай мне практическую задачу (перевод или ролевую ситуацию) для моего уровня.',
  },
  {
    id: 'grammar',
    label: 'Грамматика',
    tier: 'free',
    description: 'Разбор правил грамматики с понятными примерами и тренировкой.',
    defaultPrompt: 'Объясни ключевое правило грамматики для моего этапа и дай 3 примера с заданием.',
  },
  {
    id: 'spelling',
    label: 'Правописание',
    tier: 'free',
    description: 'Тренировка орфографии, пунктуации и написания слов/иероглифов.',
    defaultPrompt: 'Проверь мое правописание: дай 3 слова или фразы с ошибками, чтобы я их исправил.',
  },
  {
    id: 'pronunciation',
    label: 'Произношение',
    tier: 'pro',
    description: 'Запись вашей речи с микрофона и детальный фонетический разбор от AI.',
    defaultPrompt: 'Дай мне фразу для тренировки произношения и разбери типичные ошибки звуков.',
  },
  {
    id: 'speaking',
    label: 'Speaking',
    tier: 'pro',
    description: 'Свободный голосовой диалог с AI-репетитором без ограничений.',
    defaultPrompt: 'Давай проведем устный Speaking-диалог по реальной жизненной ситуации.',
  },
  {
    id: 'listening',
    label: 'Listening',
    tier: 'pro',
    description: 'Аудирование с озвучкой текста и проверкой понимания на слух.',
    defaultPrompt: 'Сгенерируй короткий аудио-текст для Listening на моем уровне и задай 3 вопроса на понимание.',
  },
  {
    id: 'writing_review',
    label: 'Разбор Writing',
    tier: 'pro',
    description: 'Глубокая проверка эссе/писем, исправление стиля, лексики и оценка по шкале экзамена.',
    defaultPrompt: 'Дай тему для мини-эссе (Writing) и затем подробно разбери все мои ошибки и стиль.',
  },
];

export const FREE_FIVE_LESSONS: Array<{ number: number; title: string; topic: string }> = [
  { number: 1, title: 'Урок 1: Знакомство и базовый этикет', topic: 'Приветствия, представление себя, формы вежливости' },
  { number: 2, title: 'Урок 2: Повседневные фразы и навигация', topic: 'Вопросы, ориентирование в городе, транспорт и кафе' },
  { number: 3, title: 'Урок 3: Базовая структура предложения', topic: 'Порядок слов, глаголы в настоящем времени, отрицание' },
  { number: 4, title: 'Урок 4: Числа, время и планирование', topic: 'Дни недели, запись на встречу, расписание и покупки' },
  { number: 5, title: 'Урок 5: Итоговая практика и мини-диалог', topic: 'Закрепление лексики, грамматики и правописания' },
];
