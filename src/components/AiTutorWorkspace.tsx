'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import {
  Lock,
  Sparkles,
  Clock,
  CheckCircle2,
  BookOpen,
  Mic,
  Volume2,
  PenTool,
  Send,
  Crown,
  ArrowLeft,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  TUTOR_LANGUAGES,
  TUTOR_STAGES,
  TUTOR_MODES,
  FREE_FIVE_LESSONS,
  FREE_DAILY_LIMIT_SECONDS,
  FREE_MAX_LESSONS,
  TutorLanguageId,
  TutorStageId,
  TutorModeId,
} from '@/lib/tutorCurriculum';

interface TutorProfileData {
  userId: string;
  plan: 'free' | 'pro';
  lockedLanguage: string | null;
  dailySecondsUsed: number;
  lastResetDate: string;
  lessonsCompleted: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

function formatMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function AiTutorWorkspace() {
  const [userId, setUserId] = useState<string>('');
  const [profile, setProfile] = useState<TutorProfileData | null>(null);
  const [loadingProfile, setLoadingProfile] = useState<boolean>(true);

  const [selectedLang, setSelectedLang] = useState<TutorLanguageId>('english');
  const [selectedStage, setSelectedStage] = useState<TutorStageId>('beginner');
  const [selectedMode, setSelectedMode] = useState<TutorModeId>('lessons');
  const [activeLessonNum, setActiveLessonNum] = useState<number>(1);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string>('');

  const [upgradeOpen, setUpgradeOpen] = useState<boolean>(false);
  const [upgradeReason, setUpgradeReason] = useState<string>('');
  const [checkoutLoading, setCheckoutLoading] = useState<boolean>(false);
  const [checkoutMessage, setCheckoutMessage] = useState<string>('');

  const [isListeningMic, setIsListeningMic] = useState<boolean>(false);
  const sessionStartRef = useRef<number>(Date.now());
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Инициализация userId и загрузка профиля из Neon PostgreSQL
  useEffect(() => {
    let uid = localStorage.getItem('linguasky_tutor_uid');
    if (!uid) {
      uid = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem('linguasky_tutor_uid', uid);
    }
    setUserId(uid);

    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get('checkout');
    const sessionId = params.get('session_id');

    const init = async () => {
      try {
        if (checkoutStatus === 'success' && sessionId) {
          const verifyRes = await fetch(
            `/api/stripe/verify?session_id=${encodeURIComponent(sessionId)}&userId=${encodeURIComponent(uid!)}`
          );
          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData?.ok) {
            setProfile(verifyData.profile);
            setCheckoutMessage('Оплата Stripe прошла успешно! Тариф Pro активирован.');
            setLoadingProfile(false);
            return;
          }
        }

        const res = await fetch(`/api/tutor/profile?userId=${encodeURIComponent(uid!)}`);
        const data = await res.json();
        if (res.ok && data?.ok) {
          setProfile(data.profile);
          if (data.profile.lockedLanguage) {
            setSelectedLang(data.profile.lockedLanguage as TutorLanguageId);
          }
        }
      } catch {
        setErrorBanner('Не удалось загрузить профиль из базы данных.');
      } finally {
        setLoadingProfile(false);
      }
    };

    init();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  // Живой таймер практики для Free (тик каждые 15 сек на сервер, локально каждую секунду)
  useEffect(() => {
    if (!profile || profile.plan === 'pro' || messages.length === 0) return;

    const timer = setInterval(() => {
      setProfile((prev) => {
        if (!prev || prev.plan === 'pro') return prev;
        if (prev.dailySecondsUsed >= FREE_DAILY_LIMIT_SECONDS) return prev;
        return { ...prev, dailySecondsUsed: prev.dailySecondsUsed + 1 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [profile?.plan, messages.length]);

  const remainingSeconds =
    profile?.plan === 'pro'
      ? null
      : Math.max(0, FREE_DAILY_LIMIT_SECONDS - (profile?.dailySecondsUsed || 0));

  const dailyUsagePercent =
    profile?.plan === 'pro'
      ? 100
      : Math.min(100, Math.round(((profile?.dailySecondsUsed || 0) / FREE_DAILY_LIMIT_SECONDS) * 100));

  const currentLangObj = TUTOR_LANGUAGES.find((l) => l.id === selectedLang) || TUTOR_LANGUAGES[0];
  const currentStageObj = TUTOR_STAGES.find((s) => s.id === selectedStage) || TUTOR_STAGES[0];
  const currentModeObj = TUTOR_MODES.find((m) => m.id === selectedMode) || TUTOR_MODES[0];

  const handleSelectLanguage = async (langId: TutorLanguageId) => {
    if (!profile || !userId) return;

    if (profile.plan === 'free' && profile.lockedLanguage && profile.lockedLanguage !== langId) {
      const lockedName =
        TUTOR_LANGUAGES.find((l) => l.id === profile.lockedLanguage)?.name || profile.lockedLanguage;
      setUpgradeReason(
        `В режиме Free вы уже выбрали язык «${lockedName}». Чтобы изучать другие языки, перейдите на тариф Pro.`
      );
      setUpgradeOpen(true);
      return;
    }

    setSelectedLang(langId);

    if (profile.plan === 'free' && !profile.lockedLanguage) {
      const res = await fetch('/api/tutor/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action: 'select_language', languageId: langId }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setProfile(data.profile);
      }
    }
  };

  const handleSelectMode = (modeId: TutorModeId) => {
    const mode = TUTOR_MODES.find((m) => m.id === modeId);
    if (!mode) return;
    if (profile?.plan === 'free' && mode.tier === 'pro') {
      setUpgradeReason(
        `Режим «${mode.label}» (${mode.description}) доступен только на тарифе Pro.`
      );
      setUpgradeOpen(true);
      return;
    }
    setSelectedMode(modeId);
    setErrorBanner('');
  };

  const handleSendToTutor = async (customPrompt?: string, lessonNumOverride?: number) => {
    if (!userId || !profile || sending) return;
    const text = (customPrompt ?? input).trim();
    if (!text) return;

    if (profile.plan === 'free' && profile.dailySecondsUsed >= FREE_DAILY_LIMIT_SECONDS) {
      setUpgradeReason(
        'Ваш бесплатный лимит 10 минут в день исчерпан. Он сбросится сегодня в полночь (00:00), или вы можете перейти на Pro прямо сейчас.'
      );
      setUpgradeOpen(true);
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const nextMsgs = [...messages, userMsg];
    setMessages(nextMsgs);
    if (!customPrompt) setInput('');
    setErrorBanner('');
    setSending(true);

    const now = Date.now();
    const elapsedSeconds = Math.max(15, Math.min(90, Math.round((now - sessionStartRef.current) / 1000)));
    sessionStartRef.current = now;

    try {
      const res = await fetch('/api/tutor/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          languageId: selectedLang,
          stageId: selectedStage,
          modeId: selectedMode,
          lessonNumber: selectedMode === 'lessons' ? lessonNumOverride ?? activeLessonNum : undefined,
          elapsedSeconds,
          messages: nextMsgs.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        if (res.status === 403) {
          setUpgradeReason(data?.error || 'Достигнут лимит тарифа Free.');
          setUpgradeOpen(true);
        } else {
          setErrorBanner(data?.error || 'Ошибка ответа AI-репетитора.');
        }
        return;
      }

      if (data.profile) {
        setProfile(data.profile);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
        },
      ]);
    } catch {
      setErrorBanner('Ошибка сети при обращении к AI-репетитору.');
    } finally {
      setSending(false);
    }
  };

  const handleStartStripeCheckout = async () => {
    if (!userId || checkoutLoading) return;
    setCheckoutLoading(true);
    setCheckoutMessage('');

    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (res.ok && data?.url) {
        window.location.href = data.url;
      } else {
        setCheckoutMessage(
          data?.error || 'Не удалось создать сессию оплаты Stripe. Проверьте STRIPE_SECRET_KEY.'
        );
      }
    } catch {
      setCheckoutMessage('Ошибка подключения к серверу Stripe.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleSpeakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 500));
    utter.lang = currentLangObj.speechLang;
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const handleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorBanner('Голосовой ввод поддерживается в браузерах Chrome / Edge.');
      return;
    }

    const recognition = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onstart: () => void;
      onend: () => void;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
    };
    recognition.lang = currentLangObj.speechLang;
    recognition.interimResults = false;
    recognition.onstart = () => setIsListeningMic(true);
    recognition.onend = () => setIsListeningMic(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.start();
  };

  return (
    <div className="min-h-screen bg-[#e4e9e5] text-[#020608]">
      {/* Верхняя панель SaaS */}
      <header className="sticky top-0 z-30 border-b border-solid border-[#b7c2ba] bg-[#CAD2CB]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-solid border-[#93B4BC] bg-[#f5f7f5] px-3 py-1.5 text-xs font-bold text-[#1C252B] hover:bg-[#486B85] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              На сайт центра
            </Link>
            <div>
              <h1 className="text-lg font-extrabold text-[#020608] m-0">
                LinguaSky <span className="text-[#486B85]">AI Tutor</span>
              </h1>
              <p className="text-xs text-[#486B85] m-0">
                Персональный AI-репетитор на базе Gemini 3.5 Flash Lite
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {profile?.plan === 'pro' ? (
              <Badge variant="pro" className="px-3 py-1 text-xs">
                <Crown className="h-3.5 w-3.5" />
                Тариф PRO • Безлимит
              </Badge>
            ) : (
              <>
                <div className="flex items-center gap-2 rounded-xl border border-solid border-[#93B4BC] bg-[#f5f7f5] px-3 py-1.5 text-xs font-semibold">
                  <Clock className="h-4 w-4 text-[#486B85]" />
                  <span>
                    Осталось сегодня:{' '}
                    <strong className="text-[#020608]">
                      {remainingSeconds !== null ? formatMMSS(remainingSeconds) : '10:00'}
                    </strong>
                  </span>
                  <span className="text-[11px] text-[#486B85]">(сброс в 00:00)</span>
                </div>
                <Button variant="pro" size="sm" onClick={() => {
                  setUpgradeReason('Откройте все 7 языков, безлимитное время и Pro-режимы через Stripe.');
                  setUpgradeOpen(true);
                }}>
                  <Crown className="h-4 w-4" />
                  Перейти на Pro ($19/мес)
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-6">
        {checkoutMessage && (
          <div className="rounded-xl border border-solid border-[#486B85] bg-[#f5f7f5] p-4 text-sm font-semibold text-[#020608]">
            ✅ {checkoutMessage}
          </div>
        )}

        {/* Верхняя сетка: Языки (слева) и Прогресс + Этап (справа) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Выбор языка */}
          <Card className="lg:col-span-7">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle>1. Выберите язык обучения</CardTitle>
                <Badge variant={profile?.plan === 'pro' ? 'pro' : 'secondary'}>
                  {profile?.plan === 'pro'
                    ? 'Все 7 языков открыты'
                    : profile?.lockedLanguage
                    ? 'Free: 1 язык закреплён'
                    : 'Free: выберите 1 язык'}
                </Badge>
              </div>
              <CardDescription>
                На тарифе Free доступен только 1 выбранный язык. Попытка переключиться на другой язык потребует тариф Pro.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {TUTOR_LANGUAGES.map((lang) => {
                  const isLockedByFree =
                    profile?.plan === 'free' &&
                    Boolean(profile.lockedLanguage) &&
                    profile.lockedLanguage !== lang.id;
                  const isSelected = selectedLang === lang.id;

                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleSelectLanguage(lang.id)}
                      className={`flex flex-col items-start gap-1 rounded-xl border border-solid p-3 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#486B85] bg-[#1C252B] text-[#f5f7f5] shadow-md'
                          : isLockedByFree
                          ? 'border-[#b7c2ba] bg-[#CAD2CB]/60 text-[#486B85] opacity-75 hover:opacity-100'
                          : 'border-[#b7c2ba] bg-white text-[#020608] hover:border-[#486B85]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xl">{lang.flag}</span>
                        {isLockedByFree && <Lock className="h-3.5 w-3.5 text-[#486B85]" />}
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-[#93B4BC]" />}
                      </div>
                      <span className="text-xs font-bold leading-tight">{lang.name}</span>
                      <span
                        className={`text-[10px] ${
                          isSelected ? 'text-[#93B4BC]' : 'text-[#486B85]'
                        }`}
                      >
                        {lang.examName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Этапы и дневной лимит */}
          <Card className="lg:col-span-5">
            <CardHeader className="pb-3">
              <CardTitle>2. Этап изучения и лимиты</CardTitle>
              <CardDescription>
                Выберите уровень сложности: начальный, средний, продвинутый или эксперт
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {TUTOR_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStage(st.id)}
                    className={`rounded-xl border border-solid p-2.5 text-left transition-all cursor-pointer ${
                      selectedStage === st.id
                        ? 'border-[#486B85] bg-[#486B85] text-[#f5f7f5]'
                        : 'border-[#b7c2ba] bg-white text-[#020608] hover:border-[#486B85]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{st.label}</span>
                      <span className="text-[10px] opacity-85">{st.cefr}</span>
                    </div>
                  </button>
                ))}
              </div>

              {profile?.plan !== 'pro' && (
                <div className="space-y-2 rounded-xl bg-[#CAD2CB] p-3.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#020608]">
                    <span>Дневной лимит (Free): 10 мин</span>
                    <span>
                      {formatMMSS(profile?.dailySecondsUsed || 0)} / 10:00
                    </span>
                  </div>
                  <Progress value={dailyUsagePercent} />
                  <div className="flex items-center justify-between text-[11px] text-[#1C252B]">
                    <span>
                      Бесплатных уроков: <strong>{profile?.lessonsCompleted || 0} / {FREE_MAX_LESSONS}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <RotateCcw className="h-3 w-3" /> Сброс в 00:00
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Основная рабочая зона: Режимы + AI Чат */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#486B85]" />
                  3. Тренажёр AI-репетитора: {currentLangObj.flag} {currentLangObj.name} ({currentStageObj.label})
                </CardTitle>
                <CardDescription className="mt-1">{currentModeObj.description}</CardDescription>
              </div>
              {loadingProfile && <Badge variant="secondary">Загрузка профиля...</Badge>}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Вкладки режимов Free и Pro */}
            <Tabs value={selectedMode} onValueChange={(v) => handleSelectMode(v as TutorModeId)}>
              <TabsList className="w-full">
                {TUTOR_MODES.map((mode) => {
                  const locked = profile?.plan === 'free' && mode.tier === 'pro';
                  return (
                    <TabsTrigger key={mode.id} value={mode.id}>
                      {locked ? <Lock className="h-3.5 w-3.5" /> : null}
                      <span>{mode.label}</span>
                      {mode.tier === 'pro' && (
                        <Badge variant="pro" className="ml-1 px-1.5 py-0 text-[10px]">
                          PRO
                        </Badge>
                      )}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>

            {/* Карточки 5 бесплатных уроков при выбранном режиме lessons */}
            {selectedMode === 'lessons' && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                {FREE_FIVE_LESSONS.map((lesson) => {
                  const isActive = activeLessonNum === lesson.number;
                  return (
                    <button
                      key={lesson.number}
                      type="button"
                      onClick={() => {
                        setActiveLessonNum(lesson.number);
                        handleSendToTutor(
                          `Начни ${lesson.title} (этап: ${currentStageObj.label}, тема: ${lesson.topic}).`,
                          lesson.number
                        );
                      }}
                      className={`rounded-xl border border-solid p-3 text-left transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#486B85] bg-[#1C252B] text-[#f5f7f5]'
                          : 'border-[#b7c2ba] bg-white text-[#020608] hover:border-[#486B85]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>Урок {lesson.number}</span>
                        <BookOpen className="h-3.5 w-3.5 opacity-80" />
                      </div>
                      <p className="mt-1 text-[11px] leading-snug opacity-85 m-0">{lesson.topic}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Быстрый старт текущего режима */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#CAD2CB] p-3">
              <span className="text-xs font-semibold text-[#1C252B]">
                Быстрый старт режима «{currentModeObj.label}»:
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => handleSendToTutor(currentModeObj.defaultPrompt)}
                  disabled={sending || loadingProfile}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Запустить задание от AI
                </Button>
                {profile?.plan === 'pro' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleVoiceInput}
                    disabled={sending}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {isListeningMic ? 'Слушаю микрофон...' : 'Сказать в микрофон'}
                  </Button>
                )}
              </div>
            </div>

            {errorBanner && (
              <div className="rounded-xl border border-solid border-red-400 bg-red-50 p-3 text-xs font-semibold text-red-800">
                ⚠️ {errorBanner}
              </div>
            )}

            {/* Окно диалога с AI-репетитором */}
            <div className="h-[400px] overflow-y-auto rounded-2xl border border-solid border-[#b7c2ba] bg-[#e4e9e5] p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-[#486B85] px-4">
                  <Sparkles className="h-10 w-10 mb-2 opacity-80" />
                  <p className="text-sm font-bold text-[#020608] m-0">
                    {currentLangObj.flag} {currentLangObj.sampleGreeting}
                  </p>
                  <p className="text-xs mt-1 max-w-md">
                    Нажмите «Запустить задание от AI» или выберите один из 5 уроков выше, чтобы начать практику.
                  </p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-[#486B85] text-[#f5f7f5] rounded-br-sm'
                          : 'bg-[#f5f7f5] text-[#020608] border border-solid border-[#b7c2ba] rounded-bl-sm shadow-sm'
                      }`}
                    >
                      {m.content}
                      {m.role === 'assistant' && (
                        <div className="mt-2 pt-2 border-t border-solid border-[#CAD2CB] flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleSpeakText(m.content)}
                            className="inline-flex items-center gap-1 border-0 bg-transparent text-[11px] font-semibold text-[#486B85] hover:text-[#020608] cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            Озвучить
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl bg-[#f5f7f5] px-4 py-3 text-xs font-semibold text-[#486B85] border border-solid border-[#b7c2ba]">
                    AI-репетитор готовит ответ...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Поле ввода ответа ученика */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendToTutor();
              }}
              className="flex items-center gap-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  selectedMode === 'writing_review'
                    ? 'Вставьте ваше эссе или текст для проверки...'
                    : 'Напишите ваш ответ или вопрос репетитору...'
                }
                disabled={sending || loadingProfile}
                className="flex-1 rounded-xl border border-solid border-[#93B4BC] bg-white px-4 py-3 text-sm text-[#020608] focus:outline-none focus:border-[#486B85]"
              />
              <Button type="submit" size="lg" disabled={sending || !input.trim() || loadingProfile}>
                <Send className="h-4 w-4" />
                Отправить
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Блок сравнения тарифов Free vs Pro */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Тариф Free</CardTitle>
                <Badge variant="secondary">$0 / навсегда</Badge>
              </div>
              <CardDescription>Идеально для старта на одном языке</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-[#1C252B]">
              <div>✓ Только <strong>1 выбранный язык</strong> (после выбора остальные блокируются)</div>
              <div>✓ <strong>10 минут практики в день</strong> (сброс каждый день в полночь 00:00)</div>
              <div>✓ <strong>5 бесплатных уроков</strong> по базовым темам</div>
              <div>✓ Квизы, практические задачи, грамматика и правописание</div>
            </CardContent>
          </Card>

          <Card className="border-2 border-[#486B85] bg-gradient-to-br from-[#020608] via-[#1C252B] to-[#2c4354] text-[#f5f7f5]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-[#f5f7f5] flex items-center gap-2">
                  <Crown className="h-5 w-5 text-[#93B4BC]" /> Тариф Pro
                </CardTitle>
                <Badge variant="pro">$19 / месяц</Badge>
              </div>
              <CardDescription className="text-[#CAD2CB]">
                Полный доступ ко всем языкам и AI-инструментам
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-[#CAD2CB]">
              <div>✓ <strong>Все 7 языков</strong> без ограничений и блокировок</div>
              <div>✓ <strong>Неограниченное время</strong> практики 24/7</div>
              <div>✓ <Mic className="inline h-3.5 w-3.5 text-[#93B4BC]" /> Проверка произношения и <strong>Speaking</strong></div>
              <div>✓ <Volume2 className="inline h-3.5 w-3.5 text-[#93B4BC]" /> <strong>Listening</strong> (аудирование с вопросами)</div>
              <div>✓ <PenTool className="inline h-3.5 w-3.5 text-[#93B4BC]" /> Глубокий <strong>разбор ошибок по Writing</strong></div>
              {profile?.plan !== 'pro' && (
                <Button
                  className="w-full mt-2 bg-[#93B4BC] text-[#020608] hover:bg-[#CAD2CB]"
                  onClick={() => {
                    setUpgradeReason('Переходите на Pro для безлимитного обучения на всех 7 языках.');
                    setUpgradeOpen(true);
                  }}
                >
                  Оформить Pro через Stripe
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Модальное окно апгрейда до Pro (Stripe) */}
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-[#486B85]" />
              Переход на LinguaSky AI Pro
            </DialogTitle>
            <DialogDescription>{upgradeReason}</DialogDescription>
          </DialogHeader>

          <div className="space-y-2 rounded-xl bg-[#CAD2CB]/60 p-4 text-sm text-[#020608]">
            <div>• Доступ ко всем 7 языкам без ограничений</div>
            <div>• Неограниченное время практики каждый день</div>
            <div>• Speaking, проверка произношения, Listening и разбор Writing</div>
          </div>

          {checkoutMessage && (
            <p className="text-xs font-semibold text-red-700 m-0">⚠️ {checkoutMessage}</p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setUpgradeOpen(false)}>
              Позже
            </Button>
            <Button variant="pro" onClick={handleStartStripeCheckout} disabled={checkoutLoading}>
              {checkoutLoading ? 'Переход в Stripe...' : 'Оплатить $19/мес через Stripe'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
