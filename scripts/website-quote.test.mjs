import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
const { steps, answer, summary, budget, emailLink } = createRequire(import.meta.url)('../assets/js/website-quote.js');
const fresh = () => ({ type: 'store', answers: {}, index: 0, email: '' });

function newStore(platform = 'shopify') {
  let draft = fresh();
  for (const [key, value] of Object.entries({ platform, status: 'new', products: '10-25', payments: 'yes', emails: 'no', support: 'yes' })) draft = answer(draft, key, value);
  return draft;
}

test('new stores collect every required choice before the estimate', () => {
  const draft = newStore();
  assert.equal(steps(draft)[draft.index], 'contact');
  assert.deepEqual(summary(draft).map(([key]) => key), ['Project', 'Platform', 'Products', 'Payment integration', 'Automated email flows', 'Two-week support & training']);
  assert.equal(budget(draft).range, 'KSh 65,000–120,000');
  assert.match(budget(draft).note, /confirm the exact scope and price/);
  assert.equal(budget(newStore('wordpress')).range, 'KSh 65,000–120,000');
});

test('backtracking keeps unchanged answers and clears stale choices after a change', () => {
  const original = newStore();
  const unchanged = answer({ ...original, index: 0 }, 'platform', 'shopify');
  assert.deepEqual(unchanged.answers, original.answers);
  const changed = answer(original, 'platform', 'wordpress');
  assert.deepEqual(changed.answers, { platform: 'wordpress' });
  assert.equal(changed.index, 1);
  assert.throws(() => answer(original, 'platform', 'invented'), /Unknown option/);
});

test('project brief is encoded as one email body without extra headers', () => {
  const draft = { ...newStore(), email: 'person+quote@example.com\nBcc: attacker@example.com' };
  const url = new URL(emailLink('owner@example.com', draft));
  assert.equal(url.pathname, 'owner@example.com');
  assert.deepEqual([...url.searchParams.keys()], ['subject', 'body']);
  assert.match(url.searchParams.get('body'), /Products: 10 – 25/);
  assert.match(url.searchParams.get('body'), /Reply email: person\+quote@example.com/);
});

test('every existing-store improvement skips new-store questions for both platforms', () => {
  for (const platform of ['shopify', 'wordpress']) {
    for (const improvement of ['sales', 'design', 'speed', 'advice']) {
      let draft = fresh();
      for (const [key, value] of Object.entries({ platform, status: 'existing', improvement, emails: 'yes', support: 'no' })) draft = answer(draft, key, value);
      assert.equal(steps(draft)[draft.index], 'contact');
      assert.ok(!steps(draft).includes('products'));
      assert.ok(!steps(draft).includes('payments'));
      assert.equal(budget(draft).range, 'KSh 65,000–120,000');
      assert.match(summary(draft)[0][1], /existing/);
      assert.ok(summary(draft).some(([label]) => label === 'Main improvement'));
    }
  }
});

test('changing between new and existing stores removes the other branch from the brief', () => {
  let draft = answer(newStore(), 'status', 'existing');
  assert.deepEqual(draft.answers, { platform: 'shopify', status: 'existing' });
  draft = answer(draft, 'improvement', 'design');
  assert.ok(!summary(draft).some(([label]) => label === 'Products'));
  draft = answer(draft, 'status', 'new');
  assert.deepEqual(draft.answers, { platform: 'shopify', status: 'new' });
  assert.equal(steps(draft)[draft.index], 'products');
  assert.ok(!summary(draft).some(([label]) => label === 'Main improvement'));
});

function website(project, size, features = [], ownership = 'self', growth = []) {
  let draft = { ...fresh(), type: 'website' };
  for (const [key, value] of Object.entries({ project, size, features, ownership, growth })) draft = answer(draft, key, value);
  return draft;
}

test('new websites and redesigns support every size, optional features and ownership choice', () => {
  for (const project of ['new', 'redesign']) {
    for (const size of ['landing', 'business', 'complex']) {
      for (const ownership of ['self', 'managed']) {
        for (const features of [[], ['bookings'], ['crm'], ['bookings', 'crm']]) {
          const draft = website(project, size, features, ownership, ['whatsapp', 'seo']);
          assert.equal(steps(draft)[draft.index], 'contact');
          assert.equal(budget(draft).range, 'KSh 65,000–120,000');
          assert.equal(summary(draft)[0][1], project === 'new' ? 'New general website' : 'Redesign an existing website');
          assert.ok(!summary(draft).some(([label]) => ['Products', 'Payment integration', 'Main improvement'].includes(label)));
        }
      }
    }
  }
});

test('optional extras may be skipped and changed choices remove outdated scope', () => {
  const draft = website('new', 'business');
  assert.deepEqual(summary(draft).filter(([label]) => ['Key features', 'Growth & marketing'].includes(label)).map(([, value]) => value), ['None selected', 'None selected']);
  const changed = answer(draft, 'size', 'landing');
  assert.deepEqual(changed.answers, { project: 'new', size: 'landing' });
  assert.throws(() => answer(draft, 'features', 'bookings'), /Unknown option/);
  assert.throws(() => answer(draft, 'features', ['fake']), /Unknown option/);
  assert.throws(() => answer(draft, 'products', '1-10'), /Unknown question/);
});
