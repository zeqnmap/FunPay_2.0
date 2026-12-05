import { useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import type { Draft } from '../types';

type Props = {
  draft: Draft;
  onDraft: (draft: Draft) => void;
  onSend: () => void;
};

export function MessageComposer({ draft, onDraft, onSend }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const attach = useRef<HTMLButtonElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState('');
  const canSend = Boolean(draft.file || draft.text.trim());

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSend) return;
    onSend();
    text.current?.focus({ preventScroll: true });
    setStatus('Сообщение добавлено в чат');
  }

  function handleEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    event.preventDefault();
    if (canSend) event.currentTarget.form?.requestSubmit();
  }

  return (
    <form id="message-composer" className="message-composer" aria-label="Новое сообщение" onSubmit={submit}>
      <div className="composer-attachment" hidden={!draft.file}>
        <span className="composer-filename" role="status">{draft.file?.name}</span>
        <button className="message-button composer-remove" type="button" aria-label="Удалить вложение"
          onClick={() => { onDraft({ text: draft.text }); attach.current?.focus(); }}>×</button>
      </div>
      <button ref={attach} className="message-button composer-attach" type="button" aria-label="Прикрепить файл"
        title="Прикрепить файл" onClick={() => picker.current?.click()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m21 11.5-8.5 8.5a5 5 0 0 1-7-7l9-9a3 3 0 0 1 4.2 4.2l-9 9a1 1 0 0 1-1.4-1.4l8-8" />
        </svg>
      </button>
      <input ref={picker} name="attachment" type="file" hidden onChange={(event) => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = '';
        if (file) onDraft({ ...draft, file });
      }} />
      <textarea ref={text} name="message" rows={1} aria-label="Текст сообщения" placeholder="Напишите сообщение…"
        value={draft.text} onKeyDown={handleEnter} onChange={(event) => {
          onDraft({ ...draft, text: event.currentTarget.value });
          setStatus('');
        }} />
      <button className="message-button composer-send" type="submit" aria-label="Отправить сообщение"
        title="Отправить сообщение" disabled={!canSend}>
        <span>Отправить</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />
        </svg>
      </button>
      <div className="visually-hidden composer-status" role="status">{status}</div>
    </form>
  );
}
