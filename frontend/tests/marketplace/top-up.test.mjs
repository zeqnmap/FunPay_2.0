import assert from 'node:assert/strict';
import test from 'node:test';

class Control extends EventTarget {
  attributes = new Map();
  children = [];
  dataset = {};
  textContent = '';
  value = '';
  validationMessage = '';

  get valueAsNumber() { return Number(this.value); }
  append(...children) { this.children.push(...children); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  setCustomValidity(message) { this.validationMessage = message; }
  reportValidity() { return this.validationMessage === ''; }
}

test('top-up switches service, applies a preset and confirms the demo with the selected region', async (t) => {
  const controls = new Map([
    '.top-up-services', '.top-up-form', '#top-up-region', '#top-up-amount',
    '#top-up-recipient', '#top-up-recipient-label', '.top-up-feedback',
  ].map((name) => [name, new Control()]));
  const preset = Object.assign(new Control(), { dataset: { amount: '500' } });
  t.after(() => { delete globalThis.document; });
  globalThis.document = {
    querySelector: () => ({
      querySelector: (selector) => controls.get(selector),
      querySelectorAll: () => [preset],
    }),
    createElement: () => new Control(),
  };

  await import('../../src/marketplace/scripts/top-up.mjs');
  const [steam, appStore] = controls.get('.top-up-services').children;
  const recipient = controls.get('#top-up-recipient');
  const form = controls.get('.top-up-form');
  const feedback = controls.get('.top-up-feedback');

  recipient.value = 'steam-name';
  appStore.dispatchEvent(new Event('click'));
  assert.equal(recipient.value, '');
  assert.equal(steam.attributes.get('aria-pressed'), 'false');
  assert.equal(appStore.attributes.get('aria-pressed'), 'true');

  preset.dispatchEvent(new Event('click'));
  assert.equal(preset.attributes.get('aria-pressed'), 'true');
  assert.equal(controls.get('#top-up-amount').value, '500');

  recipient.value = '  ';
  assert.equal(form.dispatchEvent(new Event('submit', { cancelable: true })), false);
  assert.ok(recipient.validationMessage);
  recipient.value = 'recipient';
  recipient.dispatchEvent(new Event('input'));
  assert.equal(recipient.validationMessage, '');

  controls.get('#top-up-region').value = 'Беларусь';
  assert.equal(form.dispatchEvent(new Event('submit', { cancelable: true })), false);
  assert.match(feedback.textContent, /500.*App Store.*Беларусь/u);
});
