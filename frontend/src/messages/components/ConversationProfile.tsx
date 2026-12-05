import type { Ref } from 'react';
import type { Person } from '../types';
import { MessageAvatar } from './MessageAvatar';

export function ConversationProfile({ person, dialogRef }: { person: Person; dialogRef: Ref<HTMLDialogElement> }) {
  return (
    <dialog id="conversation-profile" ref={dialogRef} className="conversation-profile" aria-labelledby="conversation-profile-title">
      <div className="conversation-profile-header">
        <p>Профиль собеседника</p>
        <form method="dialog">
          <button type="submit" className="message-button profile-close" aria-label="Закрыть профиль">×</button>
        </form>
      </div>
      <MessageAvatar person={person} large />
      <h2 id="conversation-profile-title">{person.name}</h2>
      <p id="conversation-profile-handle" className="conversation-profile-handle">{person.username}</p>
      <p id="conversation-profile-bio">{person.bio}</p>
    </dialog>
  );
}
