import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMMUNITY_RULES_VERSION, COMMUNITY_CATEGORIES, COMMUNITY_LIMITS,
  validatePseudonym, validatePostDraft, validateCommentDraft,
  validateReportDraft, validateLikeIntent, communityWriteState
} from '../community/contract.mjs';

test('community: five-language text, line breaks and Arabic pseudonyms', () => {
  for (const body of ['Un rappel bienveillant', 'A kind reminder', 'Güzel bir hatırlatma', 'Eine freundliche Erinnerung', 'تذكير بالخير']) {
    assert.deepEqual(validatePostDraft({category: 'reminder', body}), {ok: true, value: {category: 'reminder', body}});
  }
  assert.equal(validatePseudonym('نور الإيمان').ok, true);
  assert.equal(validatePseudonym('  Érol  ').value, 'Érol');
  assert.equal(validateCommentDraft({body: 'a\r\nb'}).value.body, 'a\nb');
});

test('community: reject unknown categories and empty or oversized content', () => {
  assert.equal(validatePostDraft(null).ok, false);
  assert.equal(validatePostDraft({category: 'advertisement', body: 'hello'}).code, 'invalid-category');
  for (const category of COMMUNITY_CATEGORIES) {
    assert.equal(validatePostDraft({category, body: 'hello'}).ok, true);
    assert.equal(validatePostDraft({category, body: '   '}).ok, false);
  }
  assert.equal(validatePostDraft({category: 'question', body: 'a'.repeat(COMMUNITY_LIMITS.post + 1)}).ok, false);
  assert.equal(validateCommentDraft({body: '🌙'.repeat(COMMUNITY_LIMITS.comment)}).ok, true);
  assert.equal(validateCommentDraft({body: '🌙'.repeat(COMMUNITY_LIMITS.comment + 1)}).ok, false);
  assert.equal(validatePseudonym('a').ok, false);
  assert.equal(validatePseudonym('a\nb').ok, false);
});

test('community: drafts cannot carry privileged fields', () => {
  const malicious = { category: 'question', body: 'Bonjour', authorId: 'other', status: 'approved', role: 'moderator', likes: 999, id: 'existing' };
  assert.deepEqual(validatePostDraft(malicious).value, {category: 'question', body: 'Bonjour'});
  assert.deepEqual(validateCommentDraft(malicious).value, {body: 'Bonjour'});
  assert.deepEqual(validateReportDraft({reason: 'privacy', details: '', moderator: true}).value, {reason: 'privacy', details: ''});
});

test('community: pilot rejects contact links and dangerous control characters', () => {
  for (const body of ['https://example.test', 'www.example.test', 'a@example.test', 'mailto:person@example.test', 'ab\u0000c', 'abc\u202e']) {
    assert.equal(validateCommentDraft({body}).ok, false);
  }
  assert.equal(validatePseudonym('<script>').ok, false);
  // HTML-like text is never markup: future rendering must use textContent.
  assert.equal(validateCommentDraft({body: '<b>bonjour</b>'}).value.body, '<b>bonjour</b>');
});

test('community: explicit reaction intent and report reason', () => {
  assert.deepEqual(validateLikeIntent(true), {ok: true, value: {liked: true}});
  assert.deepEqual(validateLikeIntent(false), {ok: true, value: {liked: false}});
  assert.equal(validateLikeIntent('false').ok, false);
  assert.equal(validateReportDraft({reason: 'unknown'}).ok, false);
  assert.equal(validateReportDraft({reason: 'spam'}).ok, true);
});

test('community: write controls fail closed until trusted capabilities arrive', () => {
  const caps = {eligible: true, rulesVersion: COMMUNITY_RULES_VERSION, canWrite: true};
  assert.equal(communityWriteState(), 'offline');
  assert.equal(communityWriteState({online: true}), 'sign-in');
  assert.equal(communityWriteState({online: true, authenticated: true}), 'not-eligible');
  assert.equal(communityWriteState({online: true, authenticated: true, capabilities: {...caps, rulesVersion: 'old'}}), 'accept-rules');
  assert.equal(communityWriteState({online: true, authenticated: true, capabilities: {...caps, canWrite: false}}), 'read-only');
  assert.equal(communityWriteState({online: true, authenticated: true, capabilities: caps}), 'ready');
  assert.equal(communityWriteState({online: false, authenticated: true, capabilities: caps}), 'offline');
});
