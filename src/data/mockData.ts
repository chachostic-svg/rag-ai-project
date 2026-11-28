export interface CourseItem {
  id: string;
  language: string;
  flag: string;
  category: 'european' | 'asian';
  examBadge: string;
  levels: string;
  duration: string;
  schedule: string;
  groupSize: string;
  price: string;
  image: string;
  description: string;
  highlights: string[];
  syllabus: string[];
}

export interface TeacherItem {
  id: string;
  name: string;
  language: string;
  role: string;
  experienceYears: string;
  experienceSummary: string;
  avatar: string;
  achievements: string;
  results: string;
}

export interface StudentResultItem {
  id: string;
  name: string;
  course: string;
  avatar: string;
  scoreBadge: string;
  pointA: string;
  pointB: string;
  duration: string;
  quote: string;
  outcome: string;
}

export const COURSES_DATA: CourseItem[] = [
  {
    id: 'english',
    language: 'Английский язык',
    flag: '🇬🇧',
    category: 'european',
    examBadge: 'IELTS / TOEFL / Cambridge',
    levels: 'A1 (Beginner) – C2 (Proficiency)',
    duration: '4–6 месяцев на ступень',
    schedule: 'Пн/Ср/Пт или Вт/Чт (утро, день, вечер)',
    groupSize: 'До 8 человек',
    price: '8 900 ₽ / мес',
    image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=700&q=80',
    description:
      'Комплексный курс живого английского для работы в международных компаниях, свободных путешествий и сдачи экзаменов IELTS Academic и TOEFL iBT.',
    highlights: [
      'Еженедельный Speaking Club с носителями из Лондона и Нью-Йорка',
      'Модули Business English и подготовка к собеседованиям в IT и финансах',
      'Пробный экзамен IELTS (Mock Test) каждые 4 недели с разбором эссе',
    ],
    syllabus: [
      'Модуль 1: Постановка естественного произношения и снятие языкового барьера',
      'Модуль 2: Активная грамматика в живых диалогах и бизнес-кейсах',
      'Модуль 3: Академическое письмо (Essay, Reports) и продвинутое аудирование',
      'Модуль 4: Стратегии сдачи IELTS / TOEFL на балл 7.5–8.5',
    ],
  },
  {
    id: 'french',
    language: 'Французский язык',
    flag: '🇫🇷',
    category: 'european',
    examBadge: 'DELF / DALF / TCF',
    levels: 'A1 – C1',
    duration: '4–5 месяцев на ступень',
    schedule: 'Вт/Чт или Сб/Вс',
    groupSize: 'До 6 человек',
    price: '9 400 ₽ / мес',
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=700&q=80',
    description:
      'Погружение в мелодичный французский язык с акцентом на фонетику, живую разговорную речь, культуру Франции и подготовку к дипломам DELF/DALF.',
    highlights: [
      'Постановка аутентичного парижского произношения с первых уроков',
      'Подготовка к поступлению в университеты Франции (Campus France)',
      'Французский киноклуб и литературные вечера по субботам',
    ],
    syllabus: [
      'Модуль 1: Фонетика, правила чтения, интонация и базовая коммуникация',
      'Модуль 2: Разговорная практика: путешествия, гастрономия, деловой этикет',
      'Модуль 3: Грамматика времен и свободное ведение дискуссий',
      'Модуль 4: Тренинг экзаменационных секций DELF B2 / DALF C1',
    ],
  },
  {
    id: 'italian',
    language: 'Итальянский язык',
    flag: '🇮🇹',
    category: 'european',
    examBadge: 'CILS / CELI / PLIDA',
    levels: 'A1 – C1',
    duration: '4 месяца на ступень',
    schedule: 'Пн/Ср или Сб/Вс',
    groupSize: 'До 7 человек',
    price: '9 200 ₽ / мес',
    image: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=700&q=80',
    description:
      'Яркий и эмоциональный курс итальянского языка для туризма, переезда, поступления в вузы архитектуры, моды и дизайна в Милане, Риме и Флоренции.',
    highlights: [
      'Занятия с носителями языка из Рима и Милана со уровня A2',
      'Спецкурс по терминологии искусства, дизайна, архитектуры и кулинарии',
      'Целевая подготовка к сертификатам CILS и CELI для ВНЖ и учебы',
    ],
    syllabus: [
      'Модуль 1: Живая фонетика и базовые диалоги для жизни в Италии',
      'Модуль 2: Итальянская грамматика без зубрежки через ситуации',
      'Модуль 3: Культура, история искусства и региональные особенности',
      'Модуль 4: Экзаменационный практикум CILS B1 (Cittadinanza) и B2',
    ],
  },
  {
    id: 'german',
    language: 'Немецкий язык',
    flag: '🇩🇪',
    category: 'european',
    examBadge: 'TestDaF / Goethe / ÖSD',
    levels: 'A1 – C1',
    duration: '4–5 месяцев на ступень',
    schedule: 'Пн/Ср/Пт или Вт/Чт',
    groupSize: 'До 8 человек',
    price: '9 400 ₽ / мес',
    image: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=700&q=80',
    description:
      'Структурированный курс немецкого языка для бесплатного высшего образования в Германии и Австрии, работы инженером, врачом или IT-специалистом.',
    highlights: [
      'Четкая системная логика грамматики и падежей без путаницы',
      'Подготовка к TestDaF (TDN 4–5) и Goethe-Zertifikat B2/C1',
      'Консультации по поступлению в Studienkolleg и технические вузы Германии',
    ],
    syllabus: [
      'Модуль 1: Базовый синтаксис немецкого предложения и разговорный старт',
      'Модуль 2: Деловой и академический немецкий для работы и университета',
      'Модуль 3: Аудирование научных лекций и аргументация в дебатах',
      'Модуль 4: Полная симуляция экзамена TestDaF и Goethe-Zertifikat',
    ],
  },
  {
    id: 'korean',
    language: 'Корейский язык',
    flag: '🇰🇷',
    category: 'asian',
    examBadge: 'TOPIK I & TOPIK II',
    levels: '1 гып – 6 гып',
    duration: '4–5 месяцев на гып',
    schedule: 'Вт/Чт/Сб или Пн/Ср',
    groupSize: 'До 7 человек',
    price: '9 800 ₽ / мес',
    image: 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?auto=format&fit=crop&w=700&q=80',
    description:
      'Освойте алфавит Хангыль за первые 2 занятия, научитесь понимать K-Pop и дорамы в оригинале и подготовьтесь к экзамену TOPIK для гранта GKS в Южной Корее.',
    highlights: [
      'Освоение чтения и письма на Хангыле уже на первой неделе курса',
      'Разбор живого современного сленга, уровней вежливости и культуры Кореи',
      'Интенсивная подготовка к TOPIK I (1–2 гып) и TOPIK II (3–6 гып)',
    ],
    syllabus: [
      'Модуль 1: Алфавит Хангыль, правила ассимиляции и постановка произношения',
      'Модуль 2: Системы вежливости в корейском языке и бытовое общение',
      'Модуль 3: Аудирование на материалах корейских новостей и шоу',
      'Модуль 4: Написание эссе (쓰기) и решение тестов TOPIK II на 5–6 гып',
    ],
  },
  {
    id: 'japanese',
    language: 'Японский язык',
    flag: '🇯🇵',
    category: 'asian',
    examBadge: 'JLPT N5 – N1 (Нихонго Норёку Сикэн)',
    levels: 'N5 – N1',
    duration: '5–6 месяцев на уровень',
    schedule: 'Пн/Ср/Пт или Сб/Вс',
    groupSize: 'До 6 человек',
    price: '10 200 ₽ / мес',
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=700&q=80',
    description:
      'Изучение японского языка от азбук Хирагана и Катакана до продвинутой иероглифики Кандзи, делового этикета Кэйго и успешной сдачи JLPT.',
    highlights: [
      'Мнемотехники для легкого запоминания иероглифов Кандзи без зубрежки',
      'Практика разговорной речи с носителем из Токио и чтение манги в оригинале',
      'Подготовка к стипендиальной программе MEXT и экзаменам JLPT N5–N1',
    ],
    syllabus: [
      'Модуль 1: Азбуки Хирагана и Катакана, базовые конструкции и тональность',
      'Модуль 2: Иероглифика Кандзи (ключи, чтения Он и Кун) в контексте',
      'Модуль 3: Вежливая речь Кэйго и японский корпоративный этикет',
      'Модуль 4: Тренинг грамматики, чтения и аудирования для JLPT N3–N1',
    ],
  },
  {
    id: 'chinese',
    language: 'Китайский язык',
    flag: '🇨🇳',
    category: 'asian',
    examBadge: 'HSK 1–6 & HSKK',
    levels: 'HSK 1 – HSK 6',
    duration: '4–6 месяцев на уровень',
    schedule: 'Вт/Чт/Сб или Пн/Ср/Пт',
    groupSize: 'До 7 человек',
    price: '10 200 ₽ / мес',
    image: 'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?auto=format&fit=crop&w=700&q=80',
    description:
      'Практический курс путунхуа с идеальной постановкой 4 тонов, современной иероглификой, бизнес-китайским для ВЭД и подготовкой к HSK и HSKK.',
    highlights: [
      'Индивидуальная коррекция 4 тонов и фонетики Пиньинь с носителем из Пекина',
      'Спецмодуль по бизнес-переговорам, закупкам и работе с партнерами из КНР',
      'Гарантированная подготовка к международным экзаменам HSK 4, 5 и 6',
    ],
    syllabus: [
      'Модуль 1: Транскрипция Пиньинь, постановка 4 тонов и базовые черты иероглифов',
      'Модуль 2: Разговорный китайский для жизни, учебы и путешествий по КНР',
      'Модуль 3: Деловой китайский язык, переговоры и деловая переписка в WeChat',
      'Модуль 4: Интенсивный практикум по тестам HSK 4–6 и устному HSKK',
    ],
  },
];

export const TEACHERS_DATA: TeacherItem[] = [
  {
    id: 't1',
    name: 'Джеймс Харрисон (James Harrison)',
    language: '🇬🇧 Английский язык',
    role: 'Академический директор направления English, носитель языка (Лондон)',
    experienceYears: 'Стаж: 14 лет',
    experienceSummary: 'Преподает с 2012 года (Великобритания, ОАЭ, Россия)',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    achievements:
      'Сертификаты Cambridge CELTA и DELTA (Pass A), действующий эксперт по подготовке к IELTS Academic, автор 3 пособий по Academic Writing.',
    results:
      'Подготовил более 850 студентов. Средний балл его учеников на IELTS — 7.8 из 9.0; 94% выпускников сдают экзамен с первой попытки.',
  },
  {
    id: 't2',
    name: 'Камилла Дюбуа (Camille Dubois)',
    language: '🇫🇷 Французский язык',
    role: 'Ведущий преподаватель французского языка и фонетики',
    experienceYears: 'Стаж: 11 лет',
    experienceSummary: 'Магистр Сорбонны (Paris IV), опыт работы в Alliance Française',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    achievements:
      'Обладатель диплома DALF C2, аккредитованный экзаменатор комиссии DELF/DALF, лауреат премии «Лучший преподаватель романских языков 2024».',
    results:
      'Более 420 учеников успешно сдали DELF B2 и DALF C1; 78 выпускников поступили в государственные университеты Парижа, Лиона и Страсбурга.',
  },
  {
    id: 't3',
    name: 'Марко Росси (Marco Rossi)',
    language: '🇮🇹 Итальянский язык',
    role: 'Носитель итальянского языка (Милан), специалист по CILS/CELI',
    experienceYears: 'Стаж: 9 лет',
    experienceSummary: 'Выпускник Университета Боккони и Сиенского университета для иностранцев',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    achievements:
      'Сертификат DITALS II степени (преподавание итальянского как иностранного), автор курса «Итальянский для архитекторов и дизайнеров».',
    results:
      '98% студентов Марко сдают экзамен CILS B1/B2 с первого раза. Более 60 учеников поступили в Politecnico di Milano и Римский университет La Sapienza.',
  },
  {
    id: 't4',
    name: 'Анна Штайнер (Anna Steiner)',
    language: '🇩🇪 Немецкий язык',
    role: 'Руководитель кафедры немецкого языка',
    experienceYears: 'Стаж: 12 лет',
    experienceSummary: 'Стажировка и преподавание в Гумбольдтском университете (Берлин)',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    achievements:
      'Диплом Goethe-Zertifikat C2 (Großes Deutsches Sprachdiplom), стипендиат программы DAAD, сертифицированный тренер TestDaF.',
    results:
      'Подготовила 510+ абитуриентов. 89% ее учеников получают результат TDN 4 и TDN 5 по всем четырем частям экзамена TestDaF.',
  },
  {
    id: 't5',
    name: 'Пак Сонхун (Park Sunghoon)',
    language: '🇰🇷 Корейский язык',
    role: 'Старший преподаватель корейского языка, носитель из Сеула',
    experienceYears: 'Стаж: 8 лет',
    experienceSummary: 'Дипломированный лингвист Университета Йонсей (Yonsei University)',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    achievements:
      'Государственная лицензия преподавателя корейского языка (2-й класс), эксперт по подготовке к правительственной стипендии GKS (Global Korea Scholarship).',
    results:
      'Свыше 360 студентов сдали TOPIK II на 4, 5 и 6 гып. 24 его ученика выиграли полный грант на обучение в вузах Сеула и Пусана.',
  },
  {
    id: 't6',
    name: 'Кэндзи Такахаси (Kenji Takahashi)',
    language: '🇯🇵 Японский язык',
    role: 'Ведущий преподаватель японского языка и кандзи (Токио)',
    experienceYears: 'Стаж: 10 лет',
    experienceSummary: 'Опыт работы в языковых школах Токио и Киото, магистр филологии',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80',
    achievements:
      'Сертификат Japanese Language Teaching Competency Test, автор собственной методики визуального запоминания 2 136 иероглифов Дзёё Кандзи.',
    results:
      'Более 300 учеников сдали JLPT N3, N2 и N1. Выпускники работают переводчиками и IT-инженерами в компаниях Токио и Осаки.',
  },
  {
    id: 't7',
    name: 'Ли Мэйлин (Li Meiling)',
    language: '🇨🇳 Китайский язык',
    role: 'Руководитель восточного отделения, носитель путунхуа (Пекин)',
    experienceYears: 'Стаж: 13 лет',
    experienceSummary: 'Выпускница Пекинского университета языка и культуры (BLCU)',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    achievements:
      'Международный сертификат CTCSOL высшего уровня, эталонный уровень владения путунхуа (1-А), тренер корпоративных групп по ВЭД с Китаем.',
    results:
      '480+ студентов успешно сдали HSK 4, HSK 5 и HSK 6 (средний балл — 265 из 300). 45 учеников поступили по гранту в вузы Пекина и Шанхая.',
  },
];

export const STUDENT_RESULTS_DATA: StudentResultItem[] = [
  {
    id: 'r1',
    name: 'Екатерина Волкова',
    course: '🇬🇧 Английский язык • Подготовка к IELTS',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
    scoreBadge: 'IELTS 8.0 / 9.0',
    pointA: 'Уровень B1 (неуверенная речь)',
    pointB: 'IELTS Academic 8.0 (Listening 8.5)',
    duration: 'За 7 месяцев',
    quote:
      '«Пришла в LinguaSky с боязнью говорить и путаницей в эссе. Благодаря Джеймсу и еженедельным пробным тестам я набрала 8.0 с первой попытки!»',
    outcome: '🎓 Поступила в магистратуру University of Amsterdam со стипендией',
  },
  {
    id: 'r2',
    name: 'Артем Ковалев',
    course: '🇩🇪 Немецкий язык • Интенсив TestDaF',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=300&q=80',
    scoreBadge: 'TestDaF 19 / 20',
    pointA: 'Начальный уровень A2',
    pointB: 'Уровень C1 (TDN 5-5-5-4)',
    duration: 'За 9 месяцев',
    quote:
      '«Анна разложила немецкую грамматику по полочкам. На экзамене TestDaF устная и письменная части показались легкими, потому что на курсе мы прорешали десятки реальных вариантов».',
    outcome: '🏛️ Зачислен на факультет информатики в Технический университет Мюнхена (TUM)',
  },
  {
    id: 'r3',
    name: 'Алина Соколова',
    course: '🇰🇷 Корейский язык • Курс TOPIK II',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=300&q=80',
    scoreBadge: 'TOPIK II — 5 гып',
    pointA: 'С нуля (не знала Хангыль)',
    pointB: '5 уровень TOPIK (214 баллов)',
    duration: 'За 14 месяцев',
    quote:
      '«Учить корейский с носителем Пак Сонхуном — одно удовольствие! Уже через 3 месяца я смотрела дорамы с корейскими субтитрами, а через год сдала на 5 гып».',
    outcome: '✈️ Выиграла грант GKS на обучение в Университете Корё (Сеул)',
  },
  {
    id: 'r4',
    name: 'Дмитрий Морозов',
    course: '🇨🇳 Китайский язык • Бизнес + HSK 5',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
    scoreBadge: 'HSK 5 (272 / 300)',
    pointA: 'Базовый HSK 2',
    pointB: 'Свободные переговоры + HSK 5',
    duration: 'За 8 месяцев',
    quote:
      '«Мне нужен был китайский для прямых переговоров с фабриками в Гуанчжоу и Шэньчжэне. Ли Мэйлин поставила мне чистые тоны и дала всю лексику для контрактов».',
    outcome: '💼 Возглавил отдел внешнеэкономической деятельности в логистическом холдинге',
  },
  {
    id: 'r5',
    name: 'Мария Белова',
    course: '🇫🇷 Французский + 🇮🇹 Итальянский',
    avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=300&q=80',
    scoreBadge: 'DELF B2 + CILS B2',
    pointA: 'Французский A2 / Итальянский с нуля',
    pointB: 'Два международных диплома B2',
    duration: 'За 11 месяцев',
    quote:
      '«Решила параллельно подтянуть французский и выучить итальянский для учебы в сфере fashion-менеджмента. Преподаватели Камилла и Марко влюбили меня в оба языка!»',
    outcome: '👗 Поступила в Istituto Marangoni (Милан — Париж)',
  },
  {
    id: 'r6',
    name: 'Илья Захаров',
    course: '🇯🇵 Японский язык • Курс JLPT N2',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80',
    scoreBadge: 'JLPT N2 (164 / 180)',
    pointA: 'Уровень N5',
    pointB: 'Уверенный JLPT N2 (1 200+ кандзи)',
    duration: 'За 12 месяцев',
    quote:
      '«Боялся иероглифов, но методика Кэндзи-сэнсэя превратила изучение кандзи в увлекательную систему. Сдал JLPT N2 почти с максимальным баллом по чтению!»',
    outcome: '🗾 Получил оффер разработчика в IT-компанию в Токио',
  },
];
