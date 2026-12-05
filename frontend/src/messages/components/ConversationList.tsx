import { useState } from 'react';
import type { Ref } from 'react';
import { chatTimeZone, filterConversations, messagePreview } from '../scripts/conversations.mjs';
import type { Conversation } from '../types';
import { MessageAvatar } from './MessageAvatar';

type Props = {
  conversations: Conversation[];
  activeId?: string;
  sidebarRef: Ref<HTMLElement>;
};

const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: chatTimeZone });

export function ConversationList({ conversations, activeId, sidebarRef }: Props) {
  const [query, setQuery] = useState('');
  const visible: Conversation[] = filterConversations(conversations, query);

  return (
    <section ref={sidebarRef} className="conversation-sidebar sidebar-frame" aria-labelledby="conversation-list-title">
      <div className="conversation-sidebar-heading">
        <h2 id="conversation-list-title">Все чаты</h2>
        <p id="conversation-count" role="status">{visible.length}</p>
        <label className="conversation-search">
          <span className="visually-hidden">Поиск чатов</span>
          <input id="conversation-search" type="search" placeholder="Имя, ник, товар" value={query}
            onChange={(event) => setQuery(event.currentTarget.value)} />
        </label>
      </div>
      <nav className="conversation-nav" aria-label="Чаты">
        <ul id="conversation-list" role="list">
          {visible.map(({ id, person, messages }) => {
            const last = messages.at(-1);
            return (
              <li key={id}>
                <a className="conversation-link" href={`#${id}`} aria-current={id === activeId ? 'location' : undefined}>
                  <MessageAvatar person={person} />
                  <span className="conversation-link-copy">
                    <strong>{person.name}</strong>
                    <span className="conversation-link-preview">
                      <small>{messagePreview(last)}</small>
                      <time dateTime={last?.timestamp}>{last && shortDate.format(new Date(last.timestamp))}</time>
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        <p id="conversation-no-matches" className="conversation-no-matches" hidden={visible.length > 0}>Чаты не найдены.</p>
      </nav>
    </section>
  );
}
