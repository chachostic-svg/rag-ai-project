import {
  TUTOR_LANGUAGES,
  TUTOR_STAGES,
  FREE_FIVE_LESSONS,
  TutorLanguageId,
  TutorStageId,
  TutorModeId,
} from '@/lib/tutorCurriculum';

const SAMPLE_CONTENT: Record<
  TutorLanguageId,
  {
    phrases: Array<[string, string, string]>;
    quizQ: string;
    quizOptions: string;
    grammarRule: string;
    spellingTask: string;
    listeningScript: string;
  }
> = {
  english: {
    phrases: [
      ['Hello! Nice to meet you.', 'Хеллоу! Найс ту мит ю.', 'Здравствуйте! Приятно познакомиться.'],
      ['Could you help me, please?', 'Куд ю хелп ми, плиз?', 'Не могли бы вы мне помочь?'],
      ['I am learning English every day.', 'Ай эм лёрнинг Инглиш эври дэй.', 'Я учу английский каждый день.'],
    ],
    quizQ: 'Выберите правильный вариант: "She ___ to the language center every Monday."',
    quizOptions: 'A) go\nB) goes\nC) going\nD) gone',
    grammarRule:
      'В Present Simple с местоимениями he / she / it к глаголу добавляется окончание -s / -es (She goes, He works).',
    spellingTask: 'Найдите и исправьте орфографические ошибки в словах: "becouse", "langauge", "tommorow".',
    listeningScript:
      'Hello! My name is Emma. I live in London and I study Korean and French at LinguaSky Academy three times a week.',
  },
  french: {
    phrases: [
      ['Bonjour ! Enchanté(e).', 'Бонжур! Аншанте.', 'Здравствуйте! Очень приятно.'],
      ['Je voudrais un café, s’il vous plaît.', 'Жё вудрэ ан кафэ, силь ву пле.', 'Я бы хотел(а) кофе, пожалуйста.'],
      ['Parlez-vous français ?', 'Парле-ву франсэ?', 'Вы говорите по-французски?'],
    ],
    quizQ: 'Выберите правильный артикль: "Je bois ___ eau minérale."',
    quizOptions: 'A) du\nB) de la\nC) de l’\nD) des',
    grammarRule:
      'Перед существительными, начинающимися с гласной или немой h, используется слитный/частичный артикль l’ / de l’ (de l’eau).',
    spellingTask: 'Исправьте ошибки: "bonjoure", "mercii", "fransais".',
    listeningScript:
      'Bonjour ! Je m’appelle Camille. J’habite à Paris et j’aime beaucoup apprendre de nouvelles langues avec mes étudiants.',
  },
  italian: {
    phrases: [
      ['Ciao! Piacere di conoscerti.', 'Чао! Пьячере ди коношерти.', 'Привет! Приятно познакомиться.'],
      ['Quanto costa questo corso?', 'Кванто коста квесто корсо?', 'Сколько стоит этот курс?'],
      ['Studio l’italiano con piacere.', 'Студио л’итальяно кон пьячере.', 'Я с удовольствием изучаю итальянский.'],
    ],
    quizQ: 'Выберите правильную форму глагола essere: "Noi ___ studenti di LinguaSky."',
    quizOptions: 'A) sono\nB) siamo\nC) siete\nD) è',
    grammarRule:
      'Спряжение глагола essere (быть) в настоящем времени: io sono, tu sei, lui/lei è, noi siamo, voi siete, loro sono.',
    spellingTask: 'Исправьте ошибки в словах: "grazzie", "italano", "buongorno".',
    listeningScript:
      'Ciao a tutti! Mi chiamo Marco e vengo da Milano. Oggi impariamo nuove parole per viaggiare in Italia.',
  },
  german: {
    phrases: [
      ['Guten Tag! Wie geht es Ihnen?', 'Гутен Таг! Ви гет эс Инен?', 'Добрый день! Как ваши дела?'],
      ['Ich möchte Deutsch lernen.', 'Ихь мёхтэ Дойч лернен.', 'Я хочу учить немецкий язык.'],
      ['Wo befindet sich die U-Bahn?', 'Во бефиндет зихь ди У-Бан?', 'Где находится метро?'],
    ],
    quizQ: 'Выберите правильный порядок слов: "Heute ___ ich in die Sprachschule."',
    quizOptions: 'A) gehe\nB) gehen\nC) gehst\nD) geht',
    grammarRule:
      'В немецком повествовательном предложении спрягаемый глагол всегда стоит на 2-м месте (Heute gehe ich...).',
    spellingTask: 'Исправьте ошибки: "Deutch", "bitte schön -> bitteschon", "tschuss".',
    listeningScript:
      'Hallo! Ich heiße Anna. Ich wohne in Berlin und unterrichte seit zwölf Jahren Deutsch für internationale Studenten.',
  },
  korean: {
    phrases: [
      ['안녕하세요! 만나서 반갑습니다.', 'Аннёнхасэё! Маннасо пангапсымнида.', 'Здравствуйте! Приятно познакомиться.'],
      ['한국어를 배우고 있어요.', 'Хангугорыль пэуго иссоё.', 'Я изучаю корейский язык.'],
      ['이것은 얼마예요?', 'Игосын ольмаеё?', 'Сколько это стоит?'],
    ],
    quizQ: 'Выберите правильную частицу подлежащего после согласной: "선생님___ 교실에 있어요."',
    quizOptions: 'A) 가\nB) 이\nC) 는\nD) 를',
    grammarRule:
      'Частица именительного падежа -이 ставится после основы, оканчивающейся на согласную (받침), а -가 — после гласной.',
    spellingTask: 'Проверьте написание: "안영하세요" -> исправьте ошибку в слоге с 녕.',
    listeningScript:
      '안녕하세요! 저는 박성훈입니다. 서울에서 왔고 오늘 여러분과 한국어 회화를 연습할 거예요.',
  },
  japanese: {
    phrases: [
      ['こんにちは！はじめまして。', 'Коннитива! Хадзимэмаситэ.', 'Здравствуйте! Приятно познакомиться.'],
      ['日本語を勉強しています。', 'Нихонго о бэнкё: ситэ имасу.', 'Я изучаю японский язык.'],
      ['ありがとうございます。', 'Аригато: годзаимасу.', 'Большое спасибо.'],
    ],
    quizQ: 'Выберите правильную частицу направления: "学校___行きます。" (Иду в школу)',
    quizOptions: 'A) を\nB) へ (или に)\nC) が\nD) の',
    grammarRule:
      'Частицы へ (э) и に (ни) указывают направление движения с глаголами 行きます (идти), 来ます (приходить), 帰ります (возвращаться).',
    spellingTask: 'Проверьте запись катаканой слова «кофе»: "コーヒ" -> чего не хватает в конце?',
    listeningScript:
      'こんにちは、けんじです。東京から来ました。毎日少しずつ漢字を練習しましょう。',
  },
  chinese: {
    phrases: [
      ['你好！很高兴认识你。', 'Ни хао! Хэнь гаосин жэньши ни.', 'Привет! Очень рад(а) познакомиться.'],
      ['我在学习中文。', 'Во цзай сюэси чжунвэнь.', 'Я изучаю китайский язык.'],
      ['请问，这个多少钱？', 'Цинвэнь, чжэгэ дошао цянь?', 'Подскажите, сколько это стоит?'],
    ],
    quizQ: 'Выберите правильное счётное слово для книги: "一___书"',
    quizOptions: 'A) 个 (gè)\nB) 本 (běn)\nC) 只 (zhī)\nD) 张 (zhāng)',
    grammarRule:
      'В китайском языке между числительным и существительным обязательно ставится счётное слово. Для книг используется 本 (běn).',
    spellingTask: 'Проверьте пиньинь и тоны для «спасибо»: "xie xie" — какие тоны у первого и второго слога?',
    listeningScript:
      '大家好！我是李美玲老师。欢迎来到LinguaSky学院，今天我们练习声调和日常对话。',
  },
};

export function generateTutorResponse(params: {
  languageId: TutorLanguageId;
  stageId: TutorStageId;
  modeId: TutorModeId;
  lessonNumber?: number;
  userMessage: string;
}): string {
  const lang = TUTOR_LANGUAGES.find((l) => l.id === params.languageId) || TUTOR_LANGUAGES[0];
  const stage = TUTOR_STAGES.find((s) => s.id === params.stageId) || TUTOR_STAGES[0];
  const data = SAMPLE_CONTENT[lang.id];

  if (params.modeId === 'lessons') {
    const lesson =
      FREE_FIVE_LESSONS.find((l) => l.number === (params.lessonNumber || 1)) ||
      FREE_FIVE_LESSONS[0];
    const phrasesMd = data.phrases
      .map(([orig, trans, ru], i) => `${i + 1}. **${orig}** (${trans}) — *${ru}*`)
      .join('\n');

    return `${lang.flag} **${lesson.title}** • Этап: **${stage.label} (${stage.cefr})**\n\n**Тема:** ${lesson.topic}\n\n**Ключевые фразы урока:**\n${phrasesMd}\n\n**Практическое задание:**\nПереведите и напишите в чат фразу, используя изученные выражения. Я сразу проверю ваш ответ!`;
  }

  if (params.modeId === 'quiz') {
    return `${lang.flag} **Квиз (${stage.label} • ${stage.cefr})**\n\n${data.quizQ}\n\n${data.quizOptions}\n\nНапишите букву ответа (A, B, C или D), и я объясню правильный вариант!`;
  }

  if (params.modeId === 'grammar') {
    return `${lang.flag} **Грамматика (${stage.label} • ${stage.cefr})**\n\n**Ключевое правило:**\n${data.grammarRule}\n\n**Мини-тренировка:**\nСоставьте 2 собственных предложения по этому правилу и отправьте мне на проверку.`;
  }

  if (params.modeId === 'spelling') {
    return `${lang.flag} **Правописание (${stage.label} • ${stage.cefr})**\n\n${data.spellingTask}\n\nНапишите исправленный вариант в чат, и я проверю каждую букву/символ!`;
  }

  if (params.modeId === 'tasks') {
    return `${lang.flag} **Практическая задача (${stage.label} • ${stage.cefr})**\n\nПредставьте, что вы пришли в языковую школу **LinguaSky Academy** в первый день.\nНапишите короткий диалог из 3 реплик на ${lang.name} (приветствие, как вас зовут и почему вы учите язык).`;
  }

  if (params.modeId === 'listening') {
    return `${lang.flag} **Listening (Pro • ${stage.label})**\n\nНажмите кнопку **«Озвучить»** ниже, прослушайте текст и ответьте на вопросы:\n\n> ${data.listeningScript}\n\n**Вопросы:**\n1. Как зовут говорящего?\n2. Что именно он(а) делает или откуда приехал(а)?`;
  }

  if (params.modeId === 'pronunciation' || params.modeId === 'speaking') {
    return `${lang.flag} **${params.modeId === 'speaking' ? 'Speaking' : 'Проверка произношения'} (Pro • ${stage.label})**\n\nВаш запрос: *«${params.userMessage}»*\n\nПроизнесите в микрофон или напишите ответ на фразу:\n**«${data.phrases[0][0]}»** (${data.phrases[0][1]})\n\nЯ оценю чистоту произношения, интонацию и естественность звучания!`;
  }

  // writing_review
  return `${lang.flag} **Разбор Writing (Pro • ${stage.label})**\n\nВы написали:\n> ${params.userMessage}\n\n**Рекомендации репетитора:**\n1. **Структура и смысл:** мысль передана понятно, логика соблюдена.\n2. **Грамматика и лексика:** старайтесь использовать более точные связки и проверьте порядок слов для уровня **${stage.cefr}**.\n3. **Итог:** пришлите развёрнутый абзац (5–7 предложений), и я разберу каждое предложение по критериям ${lang.examName}.`;
}
