import { useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, KeyboardEvent, MouseEvent } from 'react';
import type { Purchase } from '../accountTypes';
import { demoPurchases } from '../scripts/purchases/demo-data.mjs';
import { filterPurchases, purchaseStatuses } from '../scripts/purchases/purchases.mjs';
import { attachmentError, createDemoSupportChat, supportTopics } from '../scripts/support/chat.mjs';

type Topic = keyof typeof supportTopics;
type Message = {
  ticketId: string;
  text: string;
  topic: Topic;
  order: { id: string; title: string } | null;
  attachment: { name: string; size: number } | null;
  createdAt: string;
};
const time = new Intl.DateTimeFormat('ru-RU', { timeStyle: 'short' });
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

function messageRow(message: Message, index: number) {
  const context = [supportTopics[message.topic].label];
  if (message.order) context.push(`${message.order.id} · ${message.order.title}`);
  return <li className="support-message support-message-user" key={index}>
    <div className="support-message-heading"><strong>Вы</strong><time dateTime={message.createdAt}>{time.format(new Date(message.createdAt))}</time></div>
    <p className="support-message-text">{message.text}</p>
    <p className="support-message-context">{context.join(' · ')}</p>
    {message.attachment && <p className="support-message-file">Файл в демо: {message.attachment.name}</p>}
  </li>;
}

export function Support({ active, orders, onOrder }: { active: boolean; orders: Purchase[]; onOrder: (id: string) => void }) {
  const [chat] = useState(() => createDemoSupportChat(demoPurchases));
  const [topic, setTopic] = useState<Topic>('order');
  const [query, setQuery] = useState('');
  const [orderId, setOrderId] = useState('');
  const [body, setBody] = useState('');
  const [attachment, setAttachment] = useState<File>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [feedback, setFeedback] = useState('');
  const [ticketFeedback, setTicketFeedback] = useState('');
  const [pending, setPending] = useState(false);
  const sending = useRef(false);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const orderSelect = useRef<HTMLSelectElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const fileButton = useRef<HTMLButtonElement>(null);
  const order = orders.find(({ id }) => id === orderId);
  const matches: Purchase[] = filterPurchases(demoPurchases, 'all', query);
  const count = matches.length;
  const limit = 12;
  const choices = matches.slice(0, limit);
  const ticketId = messages.at(-1)?.ticketId;
  const resultMessage = count === 0 ? 'Заказы не найдены. Проверьте номер, товар или продавца.'
    : count > limit ? `Показано ${limit} из ${count}. Уточните поиск, чтобы сузить список.` : `Найдено заказов: ${count}.`;

  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);

  function focusOrder(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    orderSelect.current?.focus();
  }

  function goToOrder(event: MouseEvent<HTMLAnchorElement>) {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) onOrder(orderId);
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    const error = attachmentError(file);
    if (!error) setAttachment(file);
    setFeedback(error || 'В демо в сообщении отобразится имя файла.');
  }

  function removeFile() {
    setAttachment(undefined);
    setFeedback('');
    fileButton.current?.focus();
  }

  function submitShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    if (!body.trim()) {
      input.current?.setCustomValidity('Напишите сообщение.');
      input.current?.reportValidity();
      return;
    }
    sending.current = true;
    setPending(true);
    setFeedback('');
    try {
      const message = await chat.send({ text: body, orderId, topic, attachment });
      setMessages((current) => [...current, { ...message, topic }]);
      setBody('');
      setAttachment(undefined);
      setFeedback('Сообщение добавлено в демо-чат.');
      input.current?.focus();
    } catch (error) {
      setFeedback((error as Error).message);
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  async function copy() {
    if (!ticketId) return;
    try {
      await navigator.clipboard.writeText(ticketId);
      setTicketFeedback('Номер скопирован.');
    } catch {
      setTicketFeedback(`Скопируйте номер вручную: ${ticketId}.`);
    }
  }

  return (
    <main id="support-view" className="content" hidden={!active}>
      <header className="page-heading"><h1>Поддержка</h1></header>
      <div className="support-layout">
        <section className="panel support-chat" aria-labelledby="support-chat-title">
          <div className="support-chat-header">
            <span className="sidebar-mark" aria-hidden="true"><span className="icon icon-help">?</span></span>
            <div>
              <h2 id="support-chat-title">Чат поддержки</h2>
              <p>Демонстрационный чат</p>
            </div>
            <span id="support-chat-status" className="support-status">{ticketId ? "Записано в демо" : "Новое обращение"}</span>
          </div>
          <div id="support-log" ref={log} className="support-log" role="log" aria-label="Переписка с поддержкой" tabIndex={0}>
            <div className="support-message support-message-system">
              <strong>Поддержка</strong>
              <p>Опишите, что произошло. Если вопрос связан с покупкой, выберите заказ ниже.</p>
            </div>
            <ol id="support-messages" role="list">{messages.map(messageRow)}</ol>
          </div>
          <form id="support-form" className="support-composer" onSubmit={send}>
            <div id="support-topics" className="support-topics" role="group" aria-label="Тема сообщения">
              <button type="button" className="button button-small button-quiet" data-support-topic="order" aria-pressed={topic === "order"} onClick={() => setTopic("order")}>Заказ</button>
              <button type="button" className="button button-small button-quiet" data-support-topic="payment" aria-pressed={topic === "payment"} onClick={() => setTopic("payment")}>Платёж</button>
              <button type="button" className="button button-small button-quiet" data-support-topic="account" aria-pressed={topic === "account"} onClick={() => setTopic("account")}>Аккаунт</button>
              <button type="button" className="button button-small button-quiet" data-support-topic="other" aria-pressed={topic === "other"} onClick={() => setTopic("other")}>Другое</button>
            </div>
            <div className="support-order-picker">
              <label className="form-field">Найти заказ
                <input id="support-order-search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} onKeyDown={focusOrder} type="search" placeholder="Номер, товар или продавец" aria-controls="support-order" aria-describedby="support-order-results" />
              </label>
              <label className="form-field">Связанный заказ
                <select id="support-order" ref={orderSelect} value={orderId} onChange={(event) => setOrderId(event.currentTarget.value)} aria-describedby="support-order-results">
                      <option value="">Без заказа</option>
                      {order && !choices.some(({ id }) => id === order.id) && <option value={order.id}>{order.id} · {order.title} (связан)</option>}
                      {choices.map(({ id, title, seller }) => <option key={id} value={id}>{id} · {title} · {seller}</option>)}
                    </select>
              </label>
              <p id="support-order-results" role="status" hidden={!query.trim() && count > 0 && count <= limit}>{resultMessage}</p>
            </div>
            <label className="form-field">Сообщение
              <textarea id="support-message" ref={input} value={body} onChange={(event) => { event.currentTarget.setCustomValidity(""); setBody(event.currentTarget.value); }} onKeyDown={submitShortcut} rows={3} maxLength={2000} required placeholder="Расскажите, что произошло"></textarea>
            </label>
            <div id="support-attachment" className="support-attachment" hidden={!attachment}>
              <span id="support-attachment-name">{attachment?.name}</span>
              <button id="support-remove-file" onClick={removeFile} type="button" className="button button-small button-quiet">Убрать файл</button>
            </div>
            <div className="support-composer-actions">
              <button id="support-choose-file" ref={fileButton} onClick={() => fileInput.current?.click()} type="button" className="button button-small button-quiet">Приложить файл</button>
              <input id="support-file" ref={fileInput} onChange={chooseFile} type="file" accept="image/png,image/jpeg,image/webp,application/pdf" hidden />
              <button id="support-send" disabled={pending} type="submit" className="button button-primary">Отправить</button>
            </div>
            <p id="support-feedback" className="feedback" role="status">{feedback}</p>
          </form>
        </section>

        <aside className="support-side" aria-label="Контекст обращения">
          <section className="panel support-context" aria-labelledby="support-context-title">
            <h2 id="support-context-title">Что увидит поддержка</h2>
            <p id="support-context-topic">Тема: {supportTopics[topic].label}</p>
            <div id="support-context-order" className="support-order-card" hidden={!order}>
              <strong id="support-order-title">{order?.title}</strong>
              <p id="support-order-summary">{order && `${order.id} · ${purchaseStatuses[order.status].label} · ${rubles.format(order.price)}`}</p>
              <a id="support-order-link" onClick={goToOrder} className="support-order-link" href="#purchases">Открыть покупку <span aria-hidden="true">→</span></a>
            </div>
            <p id="support-no-order" hidden={Boolean(order)}>Заказ пока не прикреплён.</p>
          </section>
          <section className="panel support-context" aria-labelledby="support-hints-title">
            <h2 id="support-hints-title">Что поможет разобраться</h2>
            <ul id="support-hints">{supportTopics[topic].hints.map((hint) => <li key={hint}>{hint}</li>)}</ul>
          </section>
          <section id="support-ticket" className="panel support-context" aria-labelledby="support-ticket-title" hidden={!ticketId}>
            <h2 id="support-ticket-title">Обращение в демо</h2>
            <p id="support-ticket-number">{ticketId}</p>
            <button id="support-copy-ticket" onClick={copy} type="button" className="button button-small button-quiet">Скопировать номер</button>
            <p id="support-ticket-feedback" className="feedback" role="status">{ticketFeedback}</p>
          </section>
        </aside>
      </div>

    </main>
  );
}
