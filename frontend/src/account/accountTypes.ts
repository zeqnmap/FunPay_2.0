import type { demoProfile } from './scripts/account.mjs';
import type { demoPurchases } from './scripts/purchases/demo-data.mjs';

export type ProfileData = typeof demoProfile;
export type Contact = 'email' | 'phone';
export type SecurityField = Contact | 'password';
export type Purchase = (typeof demoPurchases)[number] & {
  status: 'delivered' | 'pending' | 'completed' | 'cancelled';
};

export function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('');
}
