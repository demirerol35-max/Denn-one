// Client-side contract for the closed text-only community pilot.
// This is NOT an authorization boundary. The server must independently enforce
// membership, moderation, ownership, rate limits and the current rules version.
export const COMMUNITY_RULES_VERSION = 'pilot-1';
export const COMMUNITY_CATEGORIES = Object.freeze(['reminder', 'question', 'mutual-aid', 'dua-request']);
export const COMMUNITY_LIMITS = Object.freeze({ pseudonym: 32, post: 1500, comment: 500, report: 500 });
export const COMMUNITY_REPORT_REASONS = Object.freeze(['harassment', 'privacy', 'spam', 'unsafe', 'false-attribution', 'other']);

const control = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
const link = /(?:https?:\/\/|www\.|(?:[a-z][a-z0-9+.-]*):\/\/|mailto:)/iu;
const email = /[^\s@]+@[^\s@]+\.[^\s@]+/u;
const fail = (code) => ({ ok: false, code });
const pass = (value) => ({ ok: true, value });

function text(value, limit, { singleLine = false } = {}) {
  if (typeof value !== 'string' || value.length > limit * 4) return fail('invalid-text');
  const normalized = value.normalize('NFC').replace(/\r\n?/g, '\n').trim();
  if (!normalized || [...normalized].length > limit) return fail('invalid-length');
  if (control.test(normalized) || (singleLine && /[\n\t]/u.test(normalized))) return fail('invalid-text');
  // No clickable links or email addresses in this pilot. This is a conservative
  // UX check, not a complete detector of private data, abuse or malicious URLs.
  if (link.test(normalized) || email.test(normalized)) return fail('contact-or-link');
  return pass(normalized);
}

export function validatePseudonym(value) {
  const result = text(value, COMMUNITY_LIMITS.pseudonym, { singleLine: true });
  if (!result.ok) return result;
  if ([...result.value].length < 2 || !/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} _.-]*$/u.test(result.value)) return fail('invalid-pseudonym');
  return result;
}

export function validatePostDraft(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('invalid-draft');
  if (!COMMUNITY_CATEGORIES.includes(input.category)) return fail('invalid-category');
  const body = text(input.body, COMMUNITY_LIMITS.post);
  if (!body.ok) return body;
  // Allowlist output: never forward caller-supplied authors, roles, IDs, counts
  // or moderation states. Server derives those independently.
  return pass({ category: input.category, body: body.value });
}

export function validateCommentDraft(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('invalid-draft');
  const body = text(input.body, COMMUNITY_LIMITS.comment);
  return body.ok ? pass({ body: body.value }) : body;
}

export function validateReportDraft(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('invalid-draft');
  if (!COMMUNITY_REPORT_REASONS.includes(input.reason)) return fail('invalid-reason');
  if (input.details === undefined || input.details === '') return pass({ reason: input.reason, details: '' });
  const details = text(input.details, COMMUNITY_LIMITS.report);
  return details.ok ? pass({ reason: input.reason, details: details.value }) : details;
}

// The API must implement a SET-like reaction operation (unique account/post),
// not an ambiguous toggle. Retries with the same desired value are idempotent.
export function validateLikeIntent(liked) {
  return typeof liked === 'boolean' ? pass({ liked }) : fail('invalid-reaction');
}

// UI only: do not infer adult/pilot eligibility from a self-entered birthday,
// local storage or a user-editable profile. Await trusted server capabilities.
export function communityWriteState({ online, authenticated, capabilities } = {}) {
  if (online !== true) return 'offline';
  if (authenticated !== true) return 'sign-in';
  if (capabilities?.eligible !== true) return 'not-eligible';
  if (capabilities.rulesVersion !== COMMUNITY_RULES_VERSION) return 'accept-rules';
  if (capabilities.canWrite !== true) return 'read-only';
  return 'ready';
}
