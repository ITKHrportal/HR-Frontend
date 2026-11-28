'use client';

import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

type Message = { role: 'user' | 'assistant'; content: string; citations?: string[] };
type History = { sessionId: string | null; messages: { role: string; content: string }[] };
type ChatReply = { sessionId: string; answer: string; citations: { title?: string }[] | string[] };

const GREETING: Message = {
  role: 'assistant',
  content: "Hi, I'm EVA. Ask me about your payslips, leave balance, attendance or company holidays.",
};

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
        part.startsWith('**') && part.endsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong> : <span key={index}>{part}</span>,
      )}
    </>
  );
}

export function EvaChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<History>('/me/eva/history')
      .then((history) => {
        if (history.sessionId) setSessionId(history.sessionId);
        const past = history.messages.filter((m) => m.role === 'user' || m.role === 'assistant') as Message[];
        if (past.length) setMessages([GREETING, ...past]);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages, open]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    setInput('');
    setBusy(true);
    setMessages((current) => [...current, { role: 'user', content: message }]);
    try {
      const reply = await api<ChatReply>('/me/eva/chat', { method: 'POST', body: { message, ...(sessionId ? { sessionId } : {}) } });
      setSessionId(reply.sessionId);
      const citations = (reply.citations as (string | { title?: string })[]).map((c) => (typeof c === 'string' ? c : (c.title ?? ''))).filter(Boolean);
      setMessages((current) => [...current, { role: 'assistant', content: reply.answer, citations }]);
    } catch (error) {
      setMessages((current) => [...current, { role: 'assistant', content: error instanceof Error ? error.message : 'EVA is unavailable right now.' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {open && (
        <section className="eva-panel" aria-label="EVA assistant">
          <div className="eva-header">
            <span className="eva-avatar"><Bot size={18} /></span>
            <span className="eva-title"><strong>EVA</strong><small>Your HR assistant</small></span>
            <span className="eva-online"><i /> Online</span>
          </div>
          <div className="eva-messages">
            {messages.map((m, index) => (
              <div key={index} className={`chat-message ${m.role === 'user' ? 'user' : ''}`}>
                <p>
                  <Rich text={m.content} />
                  {m.citations && m.citations.length > 0 && <small className="chat-sources">Sources: {m.citations.join(' · ')}</small>}
                </p>
              </div>
            ))}
            {busy && <div className="chat-message"><p>Thinking…</p></div>}
            <div ref={bottom} />
          </div>
          <form className="chat-compose" onSubmit={send}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask EVA about your HR data" aria-label="Message EVA" />
            <button type="submit" disabled={busy} aria-label="Send"><Send size={15} /></button>
          </form>
          <p className="chat-privacy">EVA only answers from your own records.</p>
        </section>
      )}
      <button className={`eva-launcher ${open ? 'open' : ''}`} type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Close EVA' : 'Open EVA'}>
        {open ? <X size={18} /> : <><MessageCircle size={18} /> EVA</>}
      </button>
    </>
  );
}
