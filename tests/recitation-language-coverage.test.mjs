import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, TEXT, t } from '../recitation-i18n.mjs';
const tokens = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
test('recitation dictionary covers all five supported languages', () => {
  assert.deepEqual(LANGUAGES, ['fr','en','tr','de','ar']);
  for (const [key, row] of Object.entries(TEXT)) {
    assert.equal(row.length, LANGUAGES.length, key);
    for (const [i, lang] of LANGUAGES.entries()) {
      assert.equal(typeof row[i], 'string', `${key}/${lang}`);
      assert.ok(row[i].trim(), `${key}/${lang}`);
      assert.deepEqual(tokens(row[i]), tokens(row[0]), `${key}/${lang} placeholders`);
      const params = Object.fromEntries(tokens(row[0]).map(k => [k, '123']));
      assert.equal(tokens(t(key, params, lang)).length, 0, `${key}/${lang}`);
    }
  }
});
test('unsupported language falls back to French', () => {
  assert.equal(t('ready', {}, 'unknown'), t('ready', {}, 'fr'));
});
