// Server-only adapter; never import into the web shell or APK.
// No network call until a trusted worker supplies an approved secret and text.
// The result is a triage signal ONLY. Human approval remains mandatory.
export const MODERATION_MODEL = 'omni-moderation-latest';
const ENDPOINT = 'https://api.openai.com/v1/moderations';
const KNOWN = new Set(['harassment','harassment/threatening','hate','hate/threatening',
  'illicit','illicit/violent','self-harm','self-harm/intent','self-harm/instructions',
  'sexual','sexual/minors','violence','violence/graphic']);
const result = (queue, reason, categories = []) => ({queue, reason, categories, humanReviewRequired: true});
const unavailable = () => result('manual', 'service-unavailable');

export async function screenCommunityText({text, apiKey, enabled = false, fetchImpl = globalThis.fetch} = {}) {
  if (!enabled) return result('manual','disabled');
  if (typeof text !== 'string' || !text.trim() || text.length > 6000 || [...text].length > 1500) {
    return result('manual','invalid-input');
  }
  if (typeof apiKey !== 'string' || !apiKey.trim() || typeof fetchImpl !== 'function') return unavailable();
  try {
    const response = await fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: {'Authorization': 'Bearer '+apiKey.trim(), 'Content-Type': 'application/json'},
      body: JSON.stringify({model: MODERATION_MODEL, input: text}),
      redirect: 'error',
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return unavailable();
    const payload = await response.json();
    if (!Array.isArray(payload?.results) || payload.results.length !== 1) return unavailable();
    const item = payload.results[0];
    if (typeof item?.flagged !== 'boolean' || !item.categories || typeof item.categories !== 'object' || Array.isArray(item.categories)) return unavailable();
    const entries = Object.entries(item.categories);
    if (!entries.length || entries.some(([,value]) => typeof value !== 'boolean')) return unavailable();
    // Unexpected categories or inconsistent response go to human review.
    const active = entries.filter(([,value]) => value).map(([name]) => name);
    if (item.flagged || active.length) return result('priority','flagged',active.filter(name => KNOWN.has(name)).sort());
    if ([...KNOWN].some(name => typeof item.categories[name] !== 'boolean')) return unavailable();
    return result('standard','no-flag');
  } catch {
    // Never log text, credentials, response body or provider exception.
    return unavailable();
  }
}
