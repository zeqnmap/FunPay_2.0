import type { Person } from '../types';

export function MessageAvatar({ person, large = false }: { person: Person; large?: boolean }) {
  const words = person.name.split(/\s+/);
  const initials = words.length === 1 ? words[0].slice(0, 2) : words.slice(0, 2).map((word) => word[0]).join('');
  return <span className={large ? 'message-avatar profile-avatar-large' : 'message-avatar'} aria-hidden="true"
    data-tone={person.tone}>{initials.toUpperCase()}</span>;
}
