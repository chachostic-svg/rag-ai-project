'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  COURSES_DATA,
  TEACHERS_DATA,
  STUDENT_RESULTS_DATA,
  CourseItem,
} from '@/data/mockData';

const NAV_ITEMS = [
  { id: 'hero', label: 'Главная' },
  { id: 'about', label: 'О нас' },
  { id: 'courses', label: 'Курсы' },
  { id: 'teachers', label: 'Учителя' },
  { id: 'results', label: 'Результаты' },
  { id: 'apply', label: 'Заявка' },
  { id: 'location', label: 'Геолокация' },
  { id: 'contacts', label: 'Контакты' },
];

export default function LanguageCenterLanding() {
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [headerScrolled, setHeaderScrolled] = useState<boolean>(false);
  const [courseFilter, setCourseFilter] = useState<'all' | 'european' | 'asian'>('all');
  const [selectedCourseModal, setSelectedCourseModal] = useState<CourseItem | null>(null);

  // Быстрый подбор в Hero
  const [finderLang, setFinderLang] = useState<string>('Английский язык');
  const [finderLevel, setFinderLevel] = useState<string>('С нуля (Beginner / A1)');
  const [finderFormat, setFinderFormat] = useState<string>('Очно в центре');

  // Состояние формы заявки
  const [formName, setFormName] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formLanguage, setFormLanguage] = useState<string>('Английский язык');
  const [formLevel, setFormLevel] = useState<string>('С нуля (Beginner / A1)');
  const [formFormat, setFormFormat] = useState<string>('Очно в центре');
  const [formDate, setFormDate] = useState<string>('2026-11-30');
  const [formTime, setFormTime] = useState<string>('15:00');
  const [formComment, setFormComment] = useState<string>('');
  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formSubmitted, setFormSubmitted] = useState<boolean>(false);
  const [bookedId, setBookedId] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    const handleScroll = () => {
      setHeaderScrolled(window.scrollY > 24);

      const scrollPosition = window.scrollY + 180;
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(item.id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const filteredCourses = COURSES_DATA.filter((course) =>
    courseFilter === 'all' ? true : course.category === courseFilter
  );

  const handleSelectCourseForApplication = (
    language: string,
    level?: string,
    format?: string
  ) => {
    setFormLanguage(language);
    if (level) setFormLevel(level);
    if (format) setFormFormat(format);
    setSelectedCourseModal(null);
    setFormSubmitted(false);

    const applyEl = document.getElementById('apply');
    if (applyEl) {
      applyEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleQuickFinderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSelectCourseForApplication(finderLang, finderLevel, finderFormat);
  };

  const handleApplicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) {
      setFormError('Пожалуйста, укажите ваше имя и контактный телефон.');
      return;
    }
    setFormError('');
    setFormSubmitting(true);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: formName,
          phone: formPhone,
          language: formLanguage,
          date: formDate,
          time: formTime,
          level: formLevel,
          format: formFormat,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setFormError(data?.error || 'Не удалось записаться на выбранное время.');
        return;
      }
      setBookedId(data?.booking?.id || '');
      setFormSubmitted(true);
    } catch {
      setFormError('Ошибка соединения с сервером при отправке заявки.');
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <>
      {/* Верхняя информационная полоса (Top Bar в стиле Skylands) */}
      <div className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <span className="topbar-item">📍 г. Москва, ул. Тверская, д. 18, корп. 1</span>
            <span className="topbar-item">🕒 Пн–Вс: 09:00 – 21:00</span>
          </div>
          <div className="topbar-right">
            <a href="tel:+74951234567" className="topbar-link">
              📞 +7 (495) 123-45-67
            </a>
            <a href="mailto:info@linguasky.ru" className="topbar-link">
              ✉️ info@linguasky.ru
            </a>
            <span className="topbar-badge">🔥 Набор на новый поток открыт!</span>
          </div>
        </div>
      </div>

      {/* Навигационное меню по блокам */}
      <header className={`header ${headerScrolled ? 'scrolled' : ''}`} id="header">
        <div className="container nav-container">
          <a href="#hero" className="logo">
            <span className="logo-icon">✈️</span>
            <div className="logo-text">
              <span className="logo-brand">
                Lingua<span>Sky</span>
              </span>
              <span className="logo-sub">Языковая Академия</span>
            </div>
          </a>

          <nav className={`nav ${mobileMenuOpen ? 'open' : ''}`} id="nav-menu">
            <ul className="nav-list">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={`nav-link ${activeSection === item.id ? 'active' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="nav-actions">
            <Link href="/tutor" className="btn btn-sky btn-sm">
              AI Репетитор
            </Link>
            <a href="#apply" className="btn btn-accent btn-sm">
              Пробный урок
            </a>
            <button
              className="burger-btn"
              aria-label="Открыть меню"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* HERO БЛОК С ФОТОГРАФИЯМИ УЧЕБНОГО ЦЕНТРА И КРАТКОЙ ИНФОРМАЦИЕЙ */}
        <section className="hero" id="hero">
          <div className="hero-bg-shapes">
            <div className="shape shape-1"></div>
            <div className="shape shape-2"></div>
          </div>

          <div className="container hero-container">
            <div className="hero-content">
              <div className="hero-pill">
                <span className="pill-dot"></span>
                Международный образовательный центр • Лицензия №041982
              </div>
              <h1 className="hero-title">
                Откройте мир без границ с <span>7 мировыми языками</span>
              </h1>
              <p className="hero-subtitle">
                LinguaSky Academy — это современный учебный центр в сердце Москвы и интерактивная
                онлайн-платформа. Обучаем французскому, итальянскому, корейскому, японскому,
                китайскому, немецкому и английскому языкам с нуля до международных сертификатов
                (IELTS, TestDaF, DELF, CILS, TOPIK, JLPT, HSK).
              </p>

              <div className="hero-cta-group">
                <a href="#courses" className="btn btn-accent btn-lg">
                  Выбрать языковой курс
                </a>
                <a href="#about" className="btn btn-outline-light btn-lg">
                  О нашем центре
                </a>
              </div>

              <div className="hero-stats">
                <div className="hero-stat-item">
                  <span className="stat-num">12+</span>
                  <span className="stat-label">лет успешного обучения</span>
                </div>
                <div className="hero-stat-item">
                  <span className="stat-num">7</span>
                  <span className="stat-label">европейских и восточных языков</span>
                </div>
                <div className="hero-stat-item">
                  <span className="stat-num">4 800+</span>
                  <span className="stat-label">выпускников по всему миру</span>
                </div>
                <div className="hero-stat-item">
                  <span className="stat-num">98.4%</span>
                  <span className="stat-label">сдают экзамены с 1-го раза</span>
                </div>
              </div>
            </div>

            {/* Фотографии учебного центра */}
            <div className="hero-gallery">
              <div className="hero-main-photo">
                <img
                  src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80"
                  alt="Современная аудитория учебного центра LinguaSky"
                />
                <div className="photo-caption">
                  <span className="caption-badge">Главный кампус LinguaSky</span>
                  <p>Светлые интерактивные аудитории и разговорные клубы с носителями языка</p>
                </div>
              </div>
              <div className="hero-sub-photos">
                <div className="sub-photo-card">
                  <img
                    src="https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=500&q=80"
                    alt="Лекционный зал учебного центра"
                  />
                  <span>Мультимедийные классы</span>
                </div>
                <div className="sub-photo-card">
                  <img
                    src="https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=500&q=80"
                    alt="Коворкинг и библиотека центра"
                  />
                  <span>Лаунж-зона и библиотека</span>
                </div>
              </div>
            </div>
          </div>

          {/* Виджет быстрого подбора курса (в стиле Skylands) */}
          <div className="container">
            <div className="quick-finder">
              <div className="finder-header">
                <span className="finder-title">🧭 Быстрый подбор языковой программы</span>
                <span className="finder-note">
                  Подберите курс и получите бесплатный пробный урок + тестирование уровня
                </span>
              </div>
              <form className="finder-grid" onSubmit={handleQuickFinderSubmit}>
                <div className="finder-field">
                  <label htmlFor="finder-lang">Язык обучения</label>
                  <select
                    id="finder-lang"
                    value={finderLang}
                    onChange={(e) => setFinderLang(e.target.value)}
                  >
                    <option value="Английский язык">🇬🇧 Английский язык</option>
                    <option value="Французский язык">🇫🇷 Французский язык</option>
                    <option value="Итальянский язык">🇮🇹 Итальянский язык</option>
                    <option value="Немецкий язык">🇩🇪 Немецкий язык</option>
                    <option value="Корейский язык">🇰🇷 Корейский язык</option>
                    <option value="Японский язык">🇯🇵 Японский язык</option>
                    <option value="Китайский язык">🇨🇳 Китайский язык</option>
                  </select>
                </div>
                <div className="finder-field">
                  <label htmlFor="finder-level">Текущий уровень</label>
                  <select
                    id="finder-level"
                    value={finderLevel}
                    onChange={(e) => setFinderLevel(e.target.value)}
                  >
                    <option value="С нуля (Beginner / A1)">С нуля (Beginner / A1)</option>
                    <option value="Базовый (Elementary / A2)">Базовый (Elementary / A2)</option>
                    <option value="Продолжающий (B1–B2)">Продолжающий (B1–B2)</option>
                    <option value="Продвинутый (C1 / Экзамен)">Продвинутый (C1 / Экзамен)</option>
                  </select>
                </div>
                <div className="finder-field">
                  <label htmlFor="finder-format">Формат занятий</label>
                  <select
                    id="finder-format"
                    value={finderFormat}
                    onChange={(e) => setFinderFormat(e.target.value)}
                  >
                    <option value="Очно в центре">🏫 Очно в центре</option>
                    <option value="Онлайн">💻 Онлайн в мини-группе</option>
                    <option value="Индивидуально">👤 Индивидуально</option>
                  </select>
                </div>
                <div className="finder-action">
                  <button type="submit" className="btn btn-accent btn-block">
                    Подобрать и записаться →
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* БЛОК "О НАС" */}
        <section className="section about-section" id="about">
          <div className="container">
            <div className="section-header">
              <span className="section-tag">О нашем центре</span>
              <h2 className="section-title">
                Учебный центр нового поколения <span>LinguaSky</span>
              </h2>
              <p className="section-desc">
                Мы объединили академическую базу лучших лингвистических вузов с живой
                коммуникативной практикой и уютной атмосферой современного образовательного кампуса.
              </p>
            </div>

            <div className="about-grid">
              <div className="about-visual">
                <div className="about-img-grid">
                  <img
                    src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=600&q=80"
                    alt="Студенты на занятиях в учебном центре"
                    className="about-img-1"
                  />
                  <img
                    src="https://images.unsplash.com/photo-1571260899304-425eee4c7efc?auto=format&fit=crop&w=600&q=80"
                    alt="Библиотека и зона самоподготовки"
                    className="about-img-2"
                  />
                  <img
                    src="https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&w=600&q=80"
                    alt="Разговорный клуб по выходным"
                    className="about-img-3"
                  />
                </div>
                <div className="about-experience-card">
                  <div className="exp-icon">🏆</div>
                  <div>
                    <strong>Лидер языкового образования 2025–2026</strong>
                    <p>
                      Официальный партнер центров тестирования IELTS, TestDaF, DELF, CILS, TOPIK,
                      JLPT и HSK
                    </p>
                  </div>
                </div>
              </div>

              <div className="about-info">
                <h3>Почему 9 из 10 студентов выбирают LinguaSky Academy?</h3>
                <p className="about-lead">
                  С 2014 года мы помогаем взрослым, студентам и старшеклассникам заговорить на
                  иностранном языке с первого урока. Никакой скучной зубрежки — 80% занятия
                  посвящено живой речи, диалогам и культурному погружению.
                </p>

                <div className="about-features">
                  <div className="feature-card">
                    <div className="feature-icon">🗣️</div>
                    <div className="feature-body">
                      <h4>Коммуникативная методика + Носители языка</h4>
                      <p>
                        Занятия ведут дипломированные филологи и носители языка из Лондона, Парижа,
                        Милана, Берлина, Сеула, Токио и Пекина.
                      </p>
                    </div>
                  </div>

                  <div className="feature-card">
                    <div className="feature-icon">👥</div>
                    <div className="feature-body">
                      <h4>Камерные мини-группы до 6–8 человек</h4>
                      <p>
                        Преподаватель корректирует произношение и уделяет персональное внимание
                        каждому ученику на протяжении всего урока.
                      </p>
                    </div>
                  </div>

                  <div className="feature-card">
                    <div className="feature-icon">🎓</div>
                    <div className="feature-body">
                      <h4>Гарантия результата по договору</h4>
                      <p>
                        Если вы посетили 90% занятий, но не сдали финальный тест уровня, вы можете
                        повторно пройти курс абсолютно бесплатно.
                      </p>
                    </div>
                  </div>

                  <div className="feature-card">
                    <div className="feature-icon">☕</div>
                    <div className="feature-body">
                      <h4>Собственный кампус и культурные мероприятия</h4>
                      <p>
                        14 оборудованных аудиторий, кофейня, библиотека, еженедельные киноклубы,
                        мастер-классы по восточной каллиграфии и разговорные встречи.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* БЛОК С КУРСАМИ ПО 7 ЯЗЫКАМ */}
        <section className="section courses-section" id="courses">
          <div className="container">
            <div className="section-header">
              <span className="section-tag">Образовательные программы</span>
              <h2 className="section-title">
                Курсы по <span>7 мировым языкам</span>
              </h2>
              <p className="section-desc">
                Французский, итальянский, корейский, японский, китайский, немецкий и английский —
                от начального уровня до международной сертификации.
              </p>
            </div>

            <div className="course-filters">
              <button
                type="button"
                className={`filter-btn ${courseFilter === 'all' ? 'active' : ''}`}
                onClick={() => setCourseFilter('all')}
              >
                Все 7 языков
              </button>
              <button
                type="button"
                className={`filter-btn ${courseFilter === 'european' ? 'active' : ''}`}
                onClick={() => setCourseFilter('european')}
              >
                Европейские языки (Английский, Немецкий, Французский, Итальянский)
              </button>
              <button
                type="button"
                className={`filter-btn ${courseFilter === 'asian' ? 'active' : ''}`}
                onClick={() => setCourseFilter('asian')}
              >
                Восточные языки (Корейский, Японский, Китайский)
              </button>
            </div>

            <div className="courses-grid">
              {filteredCourses.map((course) => (
                <article className="course-card" key={course.id}>
                  <div className="course-card-top">
                    <img src={course.image} alt={course.language} />
                    <span className="course-flag-badge">
                      <span>{course.flag}</span> {course.language}
                    </span>
                    <span className="course-exam-badge">{course.examBadge}</span>
                  </div>

                  <div className="course-card-body">
                    <h3 className="course-title">{course.language}</h3>
                    <p className="course-desc">{course.description}</p>

                    <div className="course-meta">
                      <div className="meta-item">
                        <span className="meta-label">Уровни</span>
                        <span className="meta-val">{course.levels}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Длительность</span>
                        <span className="meta-val">{course.duration}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Группа</span>
                        <span className="meta-val">{course.groupSize}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Расписание</span>
                        <span className="meta-val">{course.schedule}</span>
                      </div>
                    </div>

                    <ul className="course-highlights">
                      {course.highlights.map((hl, idx) => (
                        <li key={idx}>{hl}</li>
                      ))}
                    </ul>

                    <div className="course-card-footer">
                      <div className="course-price">
                        <span className="price-from">Стоимость обучения</span>
                        <span className="price-val">{course.price}</span>
                      </div>
                      <div className="course-actions">
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setSelectedCourseModal(course)}
                        >
                          Программа
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => handleSelectCourseForApplication(course.language)}
                        >
                          Записаться
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* БЛОК С УЧИТЕЛЯМИ (СТАЖ РАБОТЫ, ДОСТИЖЕНИЯ, РЕЗУЛЬТАТЫ) */}
        <section className="section teachers-section" id="teachers">
          <div className="container">
            <div className="section-header">
              <span className="section-tag">Команда экспертов</span>
              <h2 className="section-title">
                Наши учителя: <span>стаж, достижения и результаты</span>
              </h2>
              <p className="section-desc">
                Преподаватели LinguaSky — это дипломированные лингвисты, носители языка и
                действующие экзаменаторы международных комиссий.
              </p>
            </div>

            <div className="teachers-grid">
              {TEACHERS_DATA.map((teacher) => (
                <article className="teacher-card" key={teacher.id}>
                  <div className="teacher-header">
                    <img src={teacher.avatar} alt={teacher.name} className="teacher-avatar" />
                    <div>
                      <span className="teacher-lang-tag">{teacher.language}</span>
                      <h3 className="teacher-name">{teacher.name}</h3>
                      <p className="teacher-role">{teacher.role}</p>
                    </div>
                  </div>

                  <div className="teacher-body">
                    <div className="teacher-stat-row">
                      <span className="t-badge-exp">{teacher.experienceYears}</span>
                      <span className="t-exp-text">{teacher.experienceSummary}</span>
                    </div>

                    <div className="teacher-info-block">
                      <strong>🏅 Достижения и квалификация:</strong>
                      <p>{teacher.achievements}</p>
                    </div>

                    <div className="teacher-info-block results-block">
                      <strong>📈 Результаты учеников:</strong>
                      <p>{teacher.results}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* БЛОК "ЛУЧШИЕ РЕЗУЛЬТАТЫ УЧЕНИКОВ" */}
        <section className="section results-section" id="results">
          <div className="container">
            <div className="section-header">
              <span className="section-tag">Гордость академии</span>
              <h2 className="section-title">
                Лучшие результаты <span>наших учеников</span>
              </h2>
              <p className="section-desc">
                Кейсы выпускников, которые сдали международные экзамены на высокие баллы, поступили
                в зарубежные университеты и построили международную карьеру.
              </p>
            </div>

            <div className="results-highlight-bar">
              <div className="highlight-box">
                <span className="hl-score">7.5 – 8.5</span>
                <span className="hl-title">Средний балл IELTS</span>
                <span className="hl-sub">у выпускников экзаменационного потока</span>
              </div>
              <div className="highlight-box">
                <span className="hl-score">96%</span>
                <span className="hl-title">Сдача TOPIK, JLPT и HSK</span>
                <span className="hl-sub">на целевой уровень с первой попытки</span>
              </div>
              <div className="highlight-box">
                <span className="hl-score">340+</span>
                <span className="hl-title">Поступили в вузы</span>
                <span className="hl-sub">Германии, Франции, Италии, Кореи и Японии</span>
              </div>
              <div className="highlight-box">
                <span className="hl-score">4.97 / 5</span>
                <span className="hl-title">Рейтинг центра</span>
                <span className="hl-sub">на основе 1 200+ проверенных отзывов</span>
              </div>
            </div>

            <div className="results-grid">
              {STUDENT_RESULTS_DATA.map((item) => (
                <article className="result-card" key={item.id}>
                  <div className="result-top">
                    <div className="student-profile">
                      <img src={item.avatar} alt={item.name} className="student-avatar" />
                      <div>
                        <h3 className="student-name">{item.name}</h3>
                        <span className="student-course">{item.course}</span>
                      </div>
                    </div>
                    <span className="exam-score-pill">{item.scoreBadge}</span>
                  </div>

                  <div className="result-progress">
                    <div>
                      <span className="point-label">Точка А (До курса)</span>
                      <span className="point-val">{item.pointA}</span>
                    </div>
                    <span className="progress-arrow">→</span>
                    <div>
                      <span className="point-label">Точка Б ({item.duration})</span>
                      <span className="point-val">{item.pointB}</span>
                    </div>
                  </div>

                  <p className="result-quote">{item.quote}</p>

                  <div className="result-outcome">{item.outcome}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* БЛОК С ФОРМОЙ ЗАЯВКИ НА КУРС */}
        <section className="section apply-section" id="apply">
          <div className="container">
            <div className="apply-wrapper">
              <div className="apply-info">
                <span className="section-tag tag-light">Начните обучение сейчас</span>
                <h2>
                  Оставьте заявку на курс и получите <span>пробный урок бесплатно!</span>
                </h2>
                <p>
                  Наш старший методист свяжется с вами в течение 15 минут, поможет определить точный
                  уровень языка и подберет удобную группу.
                </p>

                <ul className="apply-perks">
                  <li>
                    <span className="perk-check">✓</span>
                    <div>
                      <strong>Бесплатное тестирование уровня (устное + письменное)</strong>
                      <span>
                        Персональная дорожная карта обучения по шкале CEFR / HSK / JLPT / TOPIK
                      </span>
                    </div>
                  </li>
                  <li>
                    <span className="perk-check">✓</span>
                    <div>
                      <strong>Пробное занятие в учебном центре или онлайн</strong>
                      <span>Познакомитесь с преподавателем, группой и форматом уроков</span>
                    </div>
                  </li>
                  <li>
                    <span className="perk-check">✓</span>
                    <div>
                      <strong>Скидка 15% на первый месяц обучения</strong>
                      <span>Плюс комплект интерактивных учебных пособий в подарок</span>
                    </div>
                  </li>
                </ul>

                <div className="apply-promo-badge">
                  <div className="promo-icon">🎁</div>
                  <div>
                    <strong>Бонус этой недели:</strong> При записи на любой из 7 языков — безлимитный
                    доступ к разговорным клубам с носителями на 1 месяц бесплатно!
                  </div>
                </div>
              </div>

              <div className="apply-form-card">
                {!formSubmitted ? (
                  <>
                    <h3>Форма заявки на курс</h3>
                    <p className="form-subtitle">
                      Заполните анкету, чтобы забронировать место и бесплатный пробный урок
                    </p>

                    <form onSubmit={handleApplicationSubmit} noValidate>
                      <div className="form-group">
                        <label htmlFor="app-name">Ваше имя и фамилия *</label>
                        <input
                          type="text"
                          id="app-name"
                          placeholder="Например: Александр Смирнов"
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="app-phone">Телефон для связи *</label>
                          <input
                            type="tel"
                            id="app-phone"
                            placeholder="+7 (999) 123-45-67"
                            value={formPhone}
                            onChange={(e) => setFormPhone(e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="app-email">Email</label>
                          <input
                            type="email"
                            id="app-email"
                            placeholder="alex@example.com"
                            value={formEmail}
                            onChange={(e) => setFormEmail(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="app-language">Выберите язык курса *</label>
                          <select
                            id="app-language"
                            value={formLanguage}
                            onChange={(e) => setFormLanguage(e.target.value)}
                          >
                            <option value="Английский язык">🇬🇧 Английский язык</option>
                            <option value="Французский язык">🇫🇷 Французский язык</option>
                            <option value="Итальянский язык">🇮🇹 Итальянский язык</option>
                            <option value="Немецкий язык">🇩🇪 Немецкий язык</option>
                            <option value="Корейский язык">🇰🇷 Корейский язык</option>
                            <option value="Японский язык">🇯🇵 Японский язык</option>
                            <option value="Китайский язык">🇨🇳 Китайский язык</option>
                          </select>
                        </div>

                        <div className="form-group">
                          <label htmlFor="app-level">Текущий уровень</label>
                          <select
                            id="app-level"
                            value={formLevel}
                            onChange={(e) => setFormLevel(e.target.value)}
                          >
                            <option value="С нуля (Beginner / A1)">С нуля (Beginner / A1)</option>
                            <option value="Базовый (Elementary / A2)">
                              Базовый (Elementary / A2)
                            </option>
                            <option value="Продолжающий (B1–B2)">Продолжающий (B1–B2)</option>
                            <option value="Продвинутый (C1 / Экзамен)">
                              Продвинутый (C1 / Экзамен)
                            </option>
                          </select>
                        </div>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="app-date">Дата пробного урока *</label>
                          <input
                            type="date"
                            id="app-date"
                            value={formDate}
                            onChange={(e) => setFormDate(e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="app-time">Удобное время *</label>
                          <select
                            id="app-time"
                            value={formTime}
                            onChange={(e) => setFormTime(e.target.value)}
                          >
                            {['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'].map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="form-group">
                        <label>Формат обучения</label>
                        <div className="radio-pills">
                          {['Групповое (до 12 чел.)', 'Очно в центре', 'Онлайн', 'Индивидуально'].map((fmt) => (
                            <label className="radio-pill" key={fmt}>
                              <input
                                type="radio"
                                name="format"
                                value={fmt}
                                checked={formFormat === fmt}
                                onChange={() => setFormFormat(fmt)}
                              />
                              <span>
                                {fmt === 'Групповое (до 12 чел.)'
                                  ? '👥 Группа (до 12)'
                                  : fmt === 'Очно в центре'
                                  ? '🏫 Очно в центре'
                                  : fmt === 'Онлайн'
                                  ? '💻 Онлайн'
                                  : '👤 Индивидуально'}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="form-group">
                        <label htmlFor="app-comment">Пожелания по расписанию или цели</label>
                        <textarea
                          id="app-comment"
                          rows={2}
                          placeholder="Например: Хочу сдать TOPIK / удобно заниматься по вечерам"
                          value={formComment}
                          onChange={(e) => setFormComment(e.target.value)}
                        />
                      </div>

                      {formError && (
                        <p style={{ color: '#dc2626', fontSize: '0.86rem', marginBottom: '12px' }}>
                          ⚠️ {formError}
                        </p>
                      )}

                      <button
                        type="submit"
                        className="btn btn-accent btn-lg btn-block"
                        disabled={formSubmitting}
                      >
                        {formSubmitting ? 'Записываем...' : 'Отправить заявку на курс'}
                      </button>

                      <p className="form-privacy">
                        Нажимая кнопку, вы соглашаетесь с политикой конфиденциальности учебного
                        центра.
                      </p>
                    </form>
                  </>
                ) : (
                  <div className="form-success">
                    <div className="success-icon">🎉</div>
                    <h4>Заявка успешно отправлена! {bookedId ? `(${bookedId})` : ''}</h4>
                    <p>
                      Спасибо, <strong>{formName}</strong>! Вы записаны в таблицу на{' '}
                      <strong>{formDate} в {formTime}</strong> по направлению{' '}
                      <strong>«{formLanguage}»</strong> ({formLevel}, формат: {formFormat}). Наш
                      методист свяжется с вами по номеру <strong>{formPhone}</strong>.
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => {
                        setFormSubmitted(false);
                        setFormName('');
                        setFormPhone('');
                        setFormComment('');
                      }}
                    >
                      Отправить еще одну заявку
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* БЛОК "ГЕОЛОКАЦИЯ" */}
        <section className="section location-section" id="location">
          <div className="container">
            <div className="section-header">
              <span className="section-tag">Геолокация и маршрут</span>
              <h2 className="section-title">
                Геолокация <span>учебного центра</span>
              </h2>
              <p className="section-desc">
                Кампус расположен в историческом центре Москвы в 3 минутах ходьбы от метро.
              </p>
            </div>

            <div className="location-grid">
              <div className="location-details">
                <div className="loc-card main-branch">
                  <div className="loc-badge">Главный кампус LinguaSky</div>
                  <h3>📍 г. Москва, ул. Тверская, д. 18, корп. 1</h3>
                  <p className="loc-floor">
                    БЦ «Тверской Пассаж», 3 этаж, крыло B (вывеска LinguaSky Academy)
                  </p>

                  <div className="loc-routes">
                    <div className="route-item">
                      <span className="route-icon">🚇</span>
                      <div>
                        <strong>На метро (3 минуты пешком):</strong>
                        <p>
                          Станции «Тверская», «Пушкинская» или «Чеховская». Выход №3 на Тверскую
                          улицу и Страстной бульвар.
                        </p>
                      </div>
                    </div>

                    <div className="route-item">
                      <span className="route-icon">🚌</span>
                      <div>
                        <strong>Наземный транспорт:</strong>
                        <p>
                          Остановка «Тверская площадь» — автобусы м1, м10, е30, с344 (100 метров от
                          центрального входа).
                        </p>
                      </div>
                    </div>

                    <div className="route-item">
                      <span className="route-icon">🚗</span>
                      <div>
                        <strong>Парковка для студентов:</strong>
                        <p>
                          Бесплатная охраняемая парковка во внутреннем дворе со стороны Малого
                          Палашевского переулка по пропуску студента.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="loc-coords">
                    <span>
                      🌐 Координаты: <strong>55.7648° N, 37.6054° E</strong>
                    </span>
                    <a
                      href="https://www.openstreetmap.org/?mlat=55.7648&mlon=37.6054#map=16/55.7648/37.6054"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-primary btn-sm"
                    >
                      Открыть карту ↗
                    </a>
                  </div>
                </div>
              </div>

              <div className="location-map-wrapper">
                <iframe
                  title="Карта геолокации учебного центра LinguaSky"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=37.5954%2C55.7598%2C37.6154%2C55.7698&layer=mapnik&marker=55.7648%2C37.6054"
                  loading="lazy"
                  allowFullScreen
                />
                <div className="map-floating-card">
                  <span className="status-dot"></span>
                  <div>
                    <strong>Учебный центр открыт сейчас</strong>
                    <span>Ждем вас на экскурсию и бесплатное тестирование ежедневно до 21:00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* БЛОК "КОНТАКТЫ" */}
        <section className="section contacts-section" id="contacts">
          <div className="container">
            <div className="section-header">
              <span className="section-tag">Свяжитесь с нами</span>
              <h2 className="section-title">
                Наши <span>контакты</span>
              </h2>
              <p className="section-desc">
                Ответим на любые вопросы о курсах, расписании групп, преподавателях и стоимости
                обучения.
              </p>
            </div>

            <div className="contacts-grid">
              <div className="contact-card">
                <div className="contact-icon">📞</div>
                <h3>Телефоны</h3>
                <p>Единая линия приемной комиссии и методического отдела</p>
                <a href="tel:+74951234567" className="contact-main-link">
                  +7 (495) 123-45-67
                </a>
                <a href="tel:+78005553535" className="contact-sub-link">
                  8 (800) 555-35-35 (бесплатно по РФ)
                </a>
              </div>

              <div className="contact-card">
                <div className="contact-icon">✉️</div>
                <h3>Электронная почта</h3>
                <p>Для записи на курсы, корпоративного обучения и вопросов</p>
                <a href="mailto:info@linguasky.ru" className="contact-main-link">
                  info@linguasky.ru
                </a>
                <a href="mailto:study@linguasky.ru" className="contact-sub-link">
                  study@linguasky.ru (учебная часть)
                </a>
              </div>

              <div className="contact-card">
                <div className="contact-icon">💬</div>
                <h3>Мессенджеры и соцсети</h3>
                <p>Быстрая консультация в чате за 2–3 минуты</p>
                <div className="social-buttons">
                  <a href="#apply" className="social-pill">
                    Telegram
                  </a>
                  <a href="#apply" className="social-pill">
                    WhatsApp
                  </a>
                  <a href="#apply" className="social-pill">
                    VKontakte
                  </a>
                  <a href="#apply" className="social-pill">
                    YouTube
                  </a>
                </div>
              </div>

              <div className="contact-card">
                <div className="contact-icon">🕒</div>
                <h3>Часы работы</h3>
                <p>Работаем без выходных и праздничных дней</p>
                <div className="schedule-list">
                  <div>
                    <span>Пн – Пт:</span> <strong>09:00 – 21:30</strong>
                  </div>
                  <div>
                    <span>Сб – Вс:</span> <strong>10:00 – 20:00</strong>
                  </div>
                  <div>
                    <span>Speaking Clubs:</span> <strong>Сб 15:00, Вс 14:00</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ПОДВАЛ САЙТА (FOOTER) */}
      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <a href="#hero" className="logo footer-logo">
              <span className="logo-icon">✈️</span>
              <div className="logo-text">
                <span className="logo-brand">
                  Lingua<span>Sky</span>
                </span>
                <span className="logo-sub">Языковая Академия</span>
              </div>
            </a>
            <p>
              Международный учебный центр иностранных языков. Обучаем английскому, немецкому,
              французскому, итальянскому, корейскому, японскому и китайскому языкам.
            </p>
            <p className="footer-license">
              Государственная образовательная лицензия №041982. Студенты могут оформить налоговый
              вычет 13% за обучение.
            </p>
          </div>

          <div className="footer-col">
            <h4>Навигация по блокам</h4>
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Языковые курсы</h4>
            <ul>
              {COURSES_DATA.map((c) => (
                <li key={c.id}>
                  <a
                    href="#apply"
                    onClick={(e) => {
                      e.preventDefault();
                      handleSelectCourseForApplication(c.language);
                    }}
                  >
                    {c.flag} {c.language}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Бесплатный пробный урок</h4>
            <p>Проверьте свой уровень языка и познакомьтесь с преподавателем уже на этой неделе.</p>
            <a href="#apply" className="btn btn-accent btn-block">
              Оставить заявку
            </a>
            <div className="footer-mini-contacts">
              <span>📍 г. Москва, ул. Тверская, д. 18, к. 1</span>
              <span>📞 +7 (495) 123-45-67</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="container footer-bottom-inner">
            <span>© 2014–2026 LinguaSky Academy. Все права защищены.</span>
            <span>Создано на Next.js • Дизайн в эстетике Skylands</span>
          </div>
        </div>
      </footer>

      {/* МОДАЛЬНОЕ ОКНО ПРОГРАММЫ КУРСА */}
      {selectedCourseModal && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedCourseModal(null)}
          role="presentation"
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedCourseModal(null)}
              aria-label="Закрыть"
            >
              ✕
            </button>
            <span className="section-tag">
              {selectedCourseModal.flag} {selectedCourseModal.examBadge}
            </span>
            <h3 style={{ fontSize: '1.6rem', marginBottom: '8px' }}>
              Курс «{selectedCourseModal.language}»
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
              {selectedCourseModal.description}
            </p>

            <div className="course-meta">
              <div className="meta-item">
                <span className="meta-label">Доступные уровни</span>
                <span className="meta-val">{selectedCourseModal.levels}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Длительность ступени</span>
                <span className="meta-val">{selectedCourseModal.duration}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Размер группы</span>
                <span className="meta-val">{selectedCourseModal.groupSize}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Стоимость</span>
                <span className="meta-val">{selectedCourseModal.price}</span>
              </div>
            </div>

            <div className="modal-syllabus">
              <h4>Структура и модули учебной программы:</h4>
              <ul>
                {selectedCourseModal.syllabus.map((mod, idx) => (
                  <li key={idx}>{mod}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              className="btn btn-accent btn-block"
              onClick={() => handleSelectCourseForApplication(selectedCourseModal.language)}
            >
              Записаться на пробный урок по этому курсу
            </button>
          </div>
        </div>
      )}
    </>
  );
}
