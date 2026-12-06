import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeInquiry, whatsappLink, money } from '../src/utils/inquiry.ts';
const products = JSON.parse(readFileSync(new URL('../../backend/src/data/products.json', import.meta.url), 'utf8'));
test('message includes selected variant and customer requirements', () => {
  const message = makeInquiry(products[0], 'two-qr', 2, 'Website', 'A & B Studio', 'Black + gold');
  for (const text of ['2 QR Codes', '₹400', 'Additional QR Codes: 2', 'Website', 'A & B Studio', 'Black + gold', 'Please share the final price']) assert.ok(message.includes(text));
});
test('unconfirmed product price is explicitly quote required', () => {
  assert.ok(makeInquiry(products.find(p=>p.id==='slanted-acrylic-stand'), 'standard', 0, 'Instagram', '', '').includes('Quote Required'));
});
test('WhatsApp never generates a link for missing or invalid contact details', () => {
  for (const value of [null, '', 'placeholder', '123', '+910000000000']) assert.equal(whatsappLink(value, 'hello'), null);
  const message = 'Example inquiry & details\nQR: 2';
  const url = new URL(whatsappLink('919876543210', message));
  assert.equal(url.searchParams.get('text'), message);
  assert.equal(url.hostname, 'wa.me');
});
test('prices use INR formatting without fractional amounts', () => { assert.equal(money(1100), '₹1,100'); });
