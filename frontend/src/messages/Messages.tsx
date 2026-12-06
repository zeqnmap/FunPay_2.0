import { SessionGate } from '../shared/components/SessionGate';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SiteHeader } from '../shared/components/SiteHeader';
import { ConversationList } from './components/ConversationList';
import { ConversationThread } from './components/ConversationThread';
import { createOutgoingMessage } from './scripts/conversations.mjs';
import { demoConversations } from './scripts/demo-data.mjs';
import type { Conversation, Draft, Message } from './types';

const narrowScreen = window.matchMedia('(max-width: 760px)');
const emptyDraft: Draft = { text: '' };

function subscribeToHash(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function subscribeToScreen(listener: () => void) {
  narrowScreen.addEventListener('change', listener);
  return () => narrowScreen.removeEventListener('change', listener);
}

export function Messages() {
  return <SessionGate page="messages">{() => <MessagesContent />}</SessionGate>;
}

function MessagesContent() {
  const hash = useSyncExternalStore(subscribeToHash, () => location.hash);
  const narrow = useSyncExternalStore(subscribeToScreen, () => narrowScreen.matches);
  const [conversations, setConversations] = useState<Conversation[]>(demoConversations);
  const [drafts, setDrafts] = useState<Partial<Record<string, Draft>>>({});
  const sidebar = useRef<HTMLElement>(null);
  const personControl = useRef<HTMLButtonElement>(null);
  const attachmentUrls = useRef<string[]>([]);
  const selected = conversations.find(({ id }) => hash === `#${id}`);
  const active = selected ?? (narrow ? undefined : conversations[0]);
  const previous = useRef({ hash, id: active?.id });

  useEffect(() => {
    const urls = attachmentUrls.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.length = 0;
    };
  }, []);

  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = { hash, id: active?.id };
    if (from.hash === hash || !narrow) return;

    if (active) {
      personControl.current?.focus({ preventScroll: true });
    } else {
      const previousLink = sidebar.current?.querySelector<HTMLAnchorElement>(`a[href="#${CSS.escape(from.id ?? '')}"]`);
      const search = sidebar.current?.querySelector<HTMLInputElement>('#conversation-search');
      (previousLink ?? search)?.focus();
    }
  }, [active, hash, narrow]);

  function updateDraft(id: string, draft: Draft) {
    setDrafts((current) => ({ ...current, [id]: draft }));
  }

  function send(id: string) {
    const draft = drafts[id] ?? emptyDraft;
    const message: Message | undefined = createOutgoingMessage(draft.text, draft.file);
    if (!message) return;

    if (message.attachment) attachmentUrls.current.push(message.attachment.url);
    setConversations((current) => current.map((chat) => (
      chat.id === id ? { ...chat, messages: [...chat.messages, message] } : chat
    )));
    updateDraft(id, emptyDraft);
  }

  return <>
    <SiteHeader page="messages" help="Выберите чат и нажмите на имя собеседника, чтобы открыть его профиль." />
    <main id="messages-workspace" className="messages-workspace" data-chat-open={Boolean(selected)}>
      <header className="messages-page-heading">
        <h1>Сообщения</h1>
        <p>Демонстрационные переписки</p>
      </header>

      <ConversationList conversations={conversations} activeId={active?.id} sidebarRef={sidebar} />
      <section id="conversation-panel" className="conversation-panel panel" aria-label="Переписка">
        {active ? (
          <ConversationThread conversation={active} personRef={personControl} draft={drafts[active.id] ?? emptyDraft}
            onDraft={(draft) => updateDraft(active.id, draft)} onSend={() => send(active.id)} />
        ) : (
          <div id="conversation-empty" className="conversation-empty">
            <h2>Выберите чат</h2>
            <p>Откройте переписку из списка.</p>
          </div>
        )}
      </section>
    </main>
  </>;
}
