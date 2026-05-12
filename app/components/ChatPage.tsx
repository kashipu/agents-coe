'use client';

import { useEffect, useRef, useState } from 'react';
import type { ProductoMeta } from '@/lib/productos';

type Message = { role: 'user' | 'assistant'; content: string };

type SidebarState = {
  productoId: string;
  tipoPieza: string;
  numVariantes: number;
  maxCaracteres: number;
  contextoGeneral: string;
};

const TIPOS_PIEZA = [
  'titular',
  'subtítulo',
  'body',
  'CTA',
  'mensaje de error',
  'etiqueta',
  'tooltip',
  'otro',
];

const INITIAL_SIDEBAR: SidebarState = {
  productoId: '',
  tipoPieza: '',
  numVariantes: 3,
  maxCaracteres: 0,
  contextoGeneral: '',
};

export function ChatPage({ productos }: { productos: ProductoMeta[] }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [threadId, setThreadId] = useState('');
  const [sidebar, setSidebar] = useState<SidebarState>(INITIAL_SIDEBAR);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stored = sessionStorage.getItem('threadId');
    if (!stored) {
      stored = crypto.randomUUID();
      sessionStorage.setItem('threadId', stored);
    }
    setThreadId(stored);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const nuevaConversacion = () => {
    const nuevo = crypto.randomUUID();
    sessionStorage.setItem('threadId', nuevo);
    setThreadId(nuevo);
    setMessages([]);
  };

  const enviar = async () => {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: 'user', content: input };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mensaje: input,
          estadoSidebar: sidebar,
          threadId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error');
      setMessages((m) => [...m, { role: 'assistant', content: data.texto }]);
    } catch (e) {
      const err = e instanceof Error ? e.message : String(e);
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: `⚠️ Error: ${err}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="layout">
      <main className="chat">
        <header className="chat-header">
          <h1>Voz y Tono — Banco de Bogotá</h1>
          <button className="btn-secondary" onClick={nuevaConversacion}>
            Nueva conversación
          </button>
        </header>

        <div className="messages">
          {messages.length === 0 && (
            <div className="empty">
              <p>
                Empieza a escribir. Puedes configurar el sidebar para fijar
                producto, tipo de pieza o un contexto general que el agente
                tendrá en cuenta.
              </p>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`msg msg-${m.role}`}>
              <div className="msg-content">{m.content}</div>
            </div>
          ))}
          {loading && (
            <div className="msg msg-assistant">
              <div className="msg-content">…</div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form
          className="input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                enviar();
              }
            }}
            placeholder="Escribe tu mensaje…  (Enter para enviar, Shift+Enter para nueva línea)"
            rows={2}
          />
          <button type="submit" disabled={loading || !input.trim()}>
            Enviar
          </button>
        </form>
      </main>

      <aside className="sidebar">
        <h2>Configuración</h2>

        <label>
          Producto
          <select
            value={sidebar.productoId}
            onChange={(e) =>
              setSidebar((s) => ({ ...s, productoId: e.target.value }))
            }
          >
            <option value="">— Sin producto —</option>
            {productos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tipo de pieza
          <select
            value={sidebar.tipoPieza}
            onChange={(e) =>
              setSidebar((s) => ({ ...s, tipoPieza: e.target.value }))
            }
          >
            <option value="">— Sin definir —</option>
            {TIPOS_PIEZA.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label>
          N° variantes
          <input
            type="number"
            min={1}
            max={10}
            value={sidebar.numVariantes}
            onChange={(e) =>
              setSidebar((s) => ({
                ...s,
                numVariantes: parseInt(e.target.value) || 3,
              }))
            }
          />
        </label>

        <label>
          Máx. caracteres (0 = sin límite)
          <input
            type="number"
            min={0}
            max={500}
            value={sidebar.maxCaracteres}
            onChange={(e) =>
              setSidebar((s) => ({
                ...s,
                maxCaracteres: parseInt(e.target.value) || 0,
              }))
            }
          />
        </label>

        <label>
          Contexto general
          <textarea
            value={sidebar.contextoGeneral}
            placeholder="Describe la pieza, ubicación, audiencia específica…"
            onChange={(e) =>
              setSidebar((s) => ({ ...s, contextoGeneral: e.target.value }))
            }
            rows={5}
          />
        </label>

        <div className="sidebar-hint">
          El sidebar se envía como contexto efímero en cada mensaje. Cambiarlo
          no contamina mensajes previos.
        </div>
      </aside>
    </div>
  );
}
