'use client';

import React, { useState, useRef, useEffect } from 'react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
  isError?: boolean;
}

const SUGGESTED_QUESTIONS = [
  'Какие свободные окна есть у Пак Сонхуна на 2026-11-30?',
  'Запиши меня на корейский к Пак Сонхуну на 2026-11-30 в 15:00',
  'Сколько стоит курс корейского и есть ли рассрочка?',
  'Что нужно взять с собой на первое занятие?',
];

export default function RagAssistantWidget() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Здравствуйте! Я AI-консультант LinguaSky Academy на базе gemini-3.5-flash-lite. Подскажу цены в сумах, условия рассрочки, расписание преподавателей и ответы на частые вопросы.',
      sources: ['Прайс-лист', 'FAQ', 'График работы и контакты'],
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const syncGoogleDocs = async (force = false) => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await fetch('/api/rag-sync', {
        method: force ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: force ? JSON.stringify({ force: true }) : undefined,
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        if (Array.isArray(data.updatedDocuments) && data.updatedDocuments.length > 0) {
          setSyncStatus(`Обновлено: ${data.updatedDocuments.join(', ')} (${data.totalChunks} чанков)`);
        } else {
          setSyncStatus(`Актуально (${data.totalChunks} чанков из Google Drive)`);
        }
      }
    } catch {
      // Тихо игнорируем сетевую ошибку фоновой проверки
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      syncGoogleDocs(false);
    }
  }, [isOpen]);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const apiHistory = nextMessages
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiHistory }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: data?.error || 'Произошла ошибка при получении ответа.',
            isError: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            role: 'assistant',
            content: data.reply,
            sources: Array.isArray(data.sources) ? data.sources : [],
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: 'Не удалось связаться с сервером. Проверьте подключение.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="rag-widget-root">
      {isOpen && (
        <div className="rag-chat-window" role="dialog" aria-label="AI-ассистент LinguaSky">
          <div className="rag-chat-header">
            <div className="rag-header-info">
              <div className="rag-avatar">🤖</div>
              <div>
                <div className="rag-title">Ассистент LinguaSky</div>
                <div className="rag-subtitle">
                  <span className="rag-online-dot"></span>
                  Vector RAG (gemini-embedding-001) • gemini-3.5-flash-lite
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="rag-close-btn"
                onClick={() => syncGoogleDocs(true)}
                disabled={syncing}
                title="Пересобрать RAG-данные из Google Диска"
                aria-label="Синхронизировать с Google Диском"
              >
                {syncing ? '⏳' : '🔄'}
              </button>
              <button
                type="button"
                className="rag-close-btn"
                onClick={() => setIsOpen(false)}
                aria-label="Свернуть чат"
              >
                ✕
              </button>
            </div>
          </div>

          {syncStatus && (
            <div className="rag-sync-banner">
              <span>☁️ Google Drive: {syncStatus}</span>
            </div>
          )}

          <div className="rag-chat-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rag-msg-row ${msg.role === 'user' ? 'is-user' : 'is-bot'}`}
              >
                <div className={`rag-msg-bubble ${msg.isError ? 'is-error' : ''}`}>
                  <div className="rag-msg-text">{msg.content}</div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="rag-msg-sources">
                      <span>Источники:</span>
                      {msg.sources.map((src) => (
                        <span key={src} className="rag-source-pill">
                          {src}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="rag-msg-row is-bot">
                <div className="rag-msg-bubble rag-typing">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {messages.length <= 2 && !loading && (
            <div className="rag-suggestions">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="rag-suggestion-btn"
                  onClick={() => sendMessage(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form className="rag-chat-input-bar" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Спросите про цены, рассрочку, график..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Отправить">
              ➤
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="rag-launcher-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Открыть AI-ассистента"
      >
        <span className="rag-launcher-icon">{isOpen ? '✕' : '💬'}</span>
        <span className="rag-launcher-label">{isOpen ? 'Закрыть' : 'AI-консультант'}</span>
      </button>
    </div>
  );
}
