# Deen One — Feature expansion roadmap

Approved 2026-12-01. Planned features, not implemented features. Keep the existing app name, emerald/gold identity, free access, no advertising or premium tier. Donations remain pending license clarification.

| Area | Initial deliverable | Later deliverable |
|---|---|---|
| Deen Khatma | Private reading goals and local completion tracking | Invite-only collective Quran reading circles, voluntary progress sharing |
| Deen Family | Local family profiles with isolated progress | Consent-based family groups and parental controls |
| Deen Academy | Local teacher assessments and export | Secure remote exams, teacher invitations and feedback |
| Deen Studio | Local shareable achievement cards, preview and explicit export | Optional multilingual templates; no audio or personal information by default |
| Deen Kids | Age-appropriate Arabic alphabet, short surahs and activities | Parent-managed learning paths, offline content, no public profiles or advertising |
| Deen Ramadan | Local daily planner, reading goals and fasting calendar | Optional reminders and personalized progress |

## Delivery order

1. Continue independent audit remediation and existing prayer/Quran reliability work.
2. Implement local-first Studio, Khatma and Ramadan foundations with tests.
3. Build Kids and Family with profile isolation, consent and child privacy by design.
4. Extend Academy and Khatma to remote collaboration only after server authorization, deletion, abuse prevention and privacy tests are ready.
5. Verify Android, web, iOS and Wear OS according to each platform's actual capabilities.

## Acceptance criteria

- Preserve existing microphone and Tilawa integration; no regression to Quran, prayers, accounts or notifications.
- Provide complete French, Arabic (RTL), Turkish, English and German translations for every new visible feature.
- Local-first functionality where practical; explicit opt-in for cloud sharing, no public ranking of children or religious practice.
- Never expose recitation audio, account identifiers or children's personal information in shared cards by default.
- Verify religious content and calendar conventions with reliable sources; do not claim automated tajwid certification.
- Add unit and browser regression tests and device checks before marking a feature complete.
- Do not display unfinished navigation as functional; release each area only when its minimum flow works.
