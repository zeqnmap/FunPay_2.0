import { useLayoutEffect, useRef } from 'react';
import { chatTimeZone, groupMessagesByDay } from '../scripts/conversations.mjs';
import type { Message } from '../types';

const longDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: chatTimeZone });
const hour = new Intl.DateTimeFormat('ru-RU', { timeStyle: 'short', timeZone: chatTimeZone });

export function MessageHistory({ messages, personName }: { messages: Message[]; personName: string }) {
  const history = useRef<HTMLDivElement>(null);
  const days: Map<string, Message[]> = groupMessagesByDay(messages);

  useLayoutEffect(() => {
    const panel = history.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [messages]);

  return (
    <div id="conversation-history" ref={history} className="conversation-history" role="region" aria-label="История сообщений" tabIndex={0}>
      {days.size === 0 && <p className="conversation-empty">Пока нет сообщений.</p>}
      {Array.from(days, ([day, entries]) => (
        <section className="message-day" key={day}>
          <h3>{longDate.format(new Date(day + 'T12:00:00+03:00'))}</h3>
          <ol role="list">
            {entries.map((entry, index) => (
              <li className="conversation-bubble" key={index} data-author={entry.author}
                aria-label={entry.author === 'buyer' ? 'Вы' : personName}>
                <p hidden={!entry.text}>{entry.text}</p>
                {entry.attachment && (
                  <a className="conversation-attachment" href={entry.attachment.url} download={entry.attachment.name}>{entry.attachment.name}</a>
                )}
                <time dateTime={entry.timestamp}>{hour.format(new Date(entry.timestamp))}</time>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
