import { createOutgoingMessage } from './conversations.mjs';

export function connectComposer(form, onSend) {
  const text = form.elements.namedItem('message');
  const picker = form.elements.namedItem('attachment');
  const attach = form.querySelector('.composer-attach');
  const preview = form.querySelector('.composer-attachment');
  const fileName = form.querySelector('.composer-filename');
  const remove = form.querySelector('.composer-remove');
  const send = form.querySelector('.composer-send');
  const status = form.querySelector('.composer-status');
  const drafts = new Map();
  let conversationId;
  let file;

  function update() {
    preview.hidden = !file;
    fileName.textContent = file?.name ?? '';
    send.disabled = !file && !text.value.trim();
  }

  attach.addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => {
    file = picker.files[0] ?? file;
    picker.value = '';
    update();
  });
  remove.addEventListener('click', () => {
    file = undefined;
    attach.focus();
    update();
  });
  text.addEventListener('input', () => {
    status.textContent = '';
    update();
  });
  text.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!send.disabled) form.requestSubmit();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!conversationId) return;
    const message = createOutgoingMessage(text.value, file);
    if (!message) return;
    onSend(conversationId, message);
    text.value = '';
    file = undefined;
    update();
    text.focus({ preventScroll: true });
    status.textContent = 'Сообщение добавлено в чат';
  });

  return function selectConversation(id) {
    if (conversationId && (text.value || file)) drafts.set(conversationId, { text: text.value, file });
    conversationId = id;
    const draft = drafts.get(id);
    drafts.delete(id);
    text.value = draft?.text ?? '';
    file = draft?.file;
    picker.value = '';
    status.textContent = '';
    update();
  };
}
