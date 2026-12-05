import { useLayoutEffect, useRef } from 'react';
import type { Ref } from 'react';
import type { Conversation, Draft } from '../types';
import { ConversationProfile } from './ConversationProfile';
import { MessageAvatar } from './MessageAvatar';
import { MessageComposer } from './MessageComposer';
import { MessageHistory } from './MessageHistory';

type Props = {
  conversation: Conversation;
  personRef: Ref<HTMLButtonElement>;
  draft: Draft;
  onDraft: (draft: Draft) => void;
  onSend: () => void;
};

export function ConversationThread({ conversation, personRef, draft, onDraft, onSend }: Props) {
  const { id, person, context, messages } = conversation;
  const profile = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (profile.current?.open) profile.current.close();
  }, [id]);

  return (
    <article id="conversation-thread" className="conversation-thread">
      <header className="conversation-header">
        <a id="conversation-back" className="message-button conversation-back" href="#"><span aria-hidden="true">←</span> Чаты</a>
        <button ref={personRef} id="conversation-person" className="conversation-person" type="button" aria-haspopup="dialog"
          aria-label={`Профиль: ${person.name}`} onClick={() => profile.current?.showModal()}>
          <MessageAvatar person={person} />
          <span className="conversation-person-copy">
            <strong id="conversation-person-name">{person.name}</strong>
            <small id="conversation-person-handle">{person.username}</small>
          </span>
          <span className="conversation-profile-label">Профиль <span aria-hidden="true">›</span></span>
        </button>
      </header>
      <p id="conversation-context" className="conversation-context">{context}</p>
      <MessageHistory messages={messages} personName={person.name} />
      <MessageComposer key={id} draft={draft} onDraft={onDraft} onSend={onSend} />
      <ConversationProfile person={person} dialogRef={profile} />
    </article>
  );
}
