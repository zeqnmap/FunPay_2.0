import type { demoConversations } from './scripts/demo-data.mjs';

export type Message = {
  author: 'buyer' | 'person';
  timestamp: string;
  text: string;
  attachment?: { name: string; url: string };
};

type DemoConversation = (typeof demoConversations)[number];
export type Conversation = Omit<DemoConversation, 'messages'> & { messages: Message[] };
export type Person = Conversation['person'];
export type Draft = { text: string; file?: File };
