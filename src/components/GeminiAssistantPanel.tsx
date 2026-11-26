import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { ChatMessage, NasaApodData, ScienceCenter } from '../types/science.ts';

interface GeminiAssistantPanelProps {
  centers: ScienceCenter[];
  apod: NasaApodData | null;
  externalPrompt: string | null;
  onClearExternalPrompt: () => void;
}

const SUGGESTED_QUESTIONS = [
  '¿Qué centros registrados ofrecen observación astronómica?',
  '¿Qué explica la publicación astronómica del día?',
  '¿Cuáles son los centros científicos gratuitos y sus horarios?',
  'Compara los costos y servicios del Planetario Galileo Galilei y el Planetario de Bogotá',
];

export const GeminiAssistantPanel: React.FC<GeminiAssistantPanelProps> = ({
  centers,
  apod,
  externalPrompt,
  onClearExternalPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Hola. Soy el Asistente Científico de ScienceMap AI conectado en tiempo real a la API de Gemini. Tengo acceso directo al catálogo actual (${centers.length} centros científicos registrados con sus actividades, horarios, tarifas y coordenadas) y a la publicación astronómica del día de NASA APOD. ¿Qué deseas consultar?`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const sendMessageToGemini = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          clientApod: apod,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || data.error) {
        throw new Error(
          data.error ||
            `Error HTTP ${response.status} al comunicarse con el asistente Gemini.`
        );
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content:
          data.reply ||
          'No se obtuvo respuesta textual desde el modelo Gemini.',
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error inesperado al consultar la API de Gemini.'
      );
    } finally {
      setLoading(false);
    }
  };

  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (externalPrompt) {
      sendMessageToGemini(externalPrompt);
      onClearExternalPrompt();
    }
  }, [externalPrompt]);

  useEffect(() => {
    if (messages.length > 1 && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessageToGemini(input);
  };

  return (
    <section
      id="asistente-gemini"
      aria-label="Asistente Inteligente con la API de Gemini"
      className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
    >
      {/* Cabecera del Asistente */}
      <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-[#0B0F17]">
        <div>
          <div className="text-xs font-mono text-cyan-400">
            04. ASISTENTE CONVERSACIONAL CONTEXTUALIZADO · GEMINI API
          </div>
          <h2 className="text-lg font-bold text-slate-100 mt-0.5 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Asistente Astrofísico ScienceMap AI</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Conectado en servidor (/api/assistant/chat) con contexto en vivo de los{' '}
            <span className="font-mono tabular-nums text-slate-200">
              {centers.length}
            </span>{' '}
            centros registrados y la publicación del día NASA APOD (
            <span className="font-mono text-cyan-300">
              {apod ? `${apod.title} · ${apod.date}` : 'Pendiente'}
            </span>
            ).
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setMessages([
              {
                id: `welcome-${Date.now()}`,
                role: 'assistant',
                content: `Historial reiniciado. El contexto activo incluye ${centers.length} centros científicos y la publicación NASA APOD${
                  apod ? ` "${apod.title}" (${apod.date})` : ''
                }. ¿En qué puedo ayudarte?`,
                timestamp: new Date().toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              },
            ])
          }
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Limpiar Conversación</span>
        </button>
      </div>

      {/* Consultas Rápidas Sugeridas */}
      <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-mono text-slate-400 mr-1">CONSULTAS SUGERIDAS:</span>
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => sendMessageToGemini(q)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-cyan-300 transition-colors text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Historial de Mensajes */}
      <div
        ref={chatContainerRef}
        className="p-6 space-y-4 max-h-[420px] min-h-[260px] overflow-y-auto bg-[#07090E]/60"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                isUser ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-cyan-400" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-xl p-4 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-cyan-600 text-white font-medium'
                    : 'bg-slate-900 border border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1 text-[11px] font-mono opacity-75">
                  <span>{isUser ? 'TÚ' : 'GEMINI AI · CONTEXTO SUPABASE + APOD'}</span>
                  <span className="tabular-nums">{msg.timestamp}</span>
                </div>
                <div className="whitespace-pre-line">{msg.content}</div>
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4 text-slate-300" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div
            role="status"
            className="flex items-center gap-3 text-xs text-cyan-300 bg-slate-900/90 border border-slate-800 rounded-xl p-4 max-w-md"
          >
            <Loader2 className="w-4 h-4 animate-spin text-cyan-400 shrink-0" />
            <span>
              Gemini AI está analizando el catálogo de centros y la publicación astronómica del día...
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-950/50 border border-rose-800 text-rose-200 text-xs flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Error en la consulta a Gemini API</div>
              <p className="text-rose-300 mt-0.5">{error}</p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Entrada de Chat */}
      <form
        onSubmit={handleFormSubmit}
        className="p-4 bg-[#0B0F17] border-t border-slate-800 flex items-center gap-3"
      >
        <label htmlFor="gemini-chat-input" className="sr-only">
          Escribe tu pregunta sobre centros científicos o astronomía
        </label>
        <input
          id="gemini-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pregunta abierta: ej. ¿Qué centros registrados ofrecen observación astronómica o qué explica el APOD de hoy?"
          className="flex-1 px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>Enviar Consulta</span>
        </button>
      </form>
    </section>
  );
};
