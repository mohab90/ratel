'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';

type Conversation = { id: string; messages: Array<{ body: string | null; audioUrl?: string; createdAt: string }> };
type Message = { id: string; senderId: string; body: string | null; audioUrl: string | null; createdAt: string };

function MessagesContent() {
  const params = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState('');
  const [profileId, setProfileId] = useState('');

  async function loadMessages(id: string) {
    setSelected(id);
    const result = await apiRequest<{ data: Message[] }>(`/messages/conversations/${id}`, {}, getToken());
    setMessages(result.data);
  }

  useEffect(() => {
    Promise.all([
      apiRequest<{ data: Conversation[] }>('/messages/conversations', {}, getToken()),
      apiRequest<{ data: { id: string } }>('/me', {}, getToken())
    ]).then(([conversationResult, profile]) => {
      setConversations(conversationResult.data);
      setProfileId(profile.data.id);
      const requested = params.get('conversation');
      const initial = conversationResult.data.find((item) => item.id === requested) ?? conversationResult.data[0];
      if (initial) void loadMessages(initial.id);
    });
  }, []);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!selected || !body.trim()) return;
    await apiRequest(`/messages/conversations/${selected}`, { method: 'POST', body: JSON.stringify({ body }) }, getToken());
    setBody('');
    await loadMessages(selected);
  }

  return <AppShell>
    <div className="page-heading compact"><div><span className="eyebrow">تواصل آمن</span><h1>الرسائل</h1></div></div>
    <section className="messages-layout">
      <aside className="conversation-list">
        <h2>محادثاتك</h2>
        {conversations.map((conversation) => <button key={conversation.id} className={selected === conversation.id ? 'active' : ''} onClick={() => void loadMessages(conversation.id)}><span className="avatar-letter small">م</span><span><b>محادثة تعليمية</b><small>{conversation.messages[0]?.body ?? 'رسالة صوتية'}</small></span></button>)}
        {!conversations.length && <p className="muted">ابدأ محادثة من ملف المقرئ.</p>}
      </aside>
      <main className="chat-window">
        {selected ? <><header><span className="avatar-letter small">م</span><div><b>المقرئ المعتمد</b><small>التواصل داخل نفس القسم فقط</small></div><button title="خيارات" className="icon-button">•••</button></header><div className="chat-messages">
          {messages.map((message) => <div key={message.id} className={`message-bubble ${message.senderId === profileId ? 'mine' : ''}`}>{message.body}{message.audioUrl && <audio controls src={message.audioUrl} />}<small>{new Date(message.createdAt).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}</small></div>)}
          {!messages.length && <div className="empty-inline">ابدأ محادثتك برسالة قصيرة ومحترمة.</div>}
        </div><form className="chat-composer" onSubmit={send}><input value={body} onChange={(event) => setBody(event.target.value)} placeholder="اكتب رسالة قصيرة…" /><button className="primary-button" type="submit">إرسال</button></form></> : <div className="chat-placeholder"><Icon name="message" size={46} /><h2>اختر محادثة</h2><p>ستظهر هنا الملاحظات والردود الخاصة بالمقرئ.</p></div>}
      </main>
    </section>
  </AppShell>;
}

export default function MessagesPage() {
  return <Suspense fallback={<div className="app-loading"><span className="loader" /></div>}><MessagesContent /></Suspense>;
}

