# Project agent skills: initial selection

These are concise project-specific adaptations, rather than a wholesale third-party plugin installation. Review scope: four upstream `SKILL.md` instruction files at commit [702dac3](https://github.com/addyosmani/agent-skills/commit/702dac3bb2282d8c88c003acb15070e21331cd08):

- debugging-and-error-recovery
- test-driven-development
- context-engineering
- security-and-hardening

Reviewed the selected textual workflows and their references to scripts, external tools and permission gates. Adapted only the applicable principles to Noor Al-Imene; did not import or execute the vendor's hooks, CLI commands, scripts, agents, dependencies or other skills. No new runtime or network integration is introduced. Project Codex skill folders are `.agents/skills/<name>/SKILL.md`. The app's Web and Android asset allowlists do not include these files.

Reassess before expanding the selection; do not assume faster token consumption or improved recognition without measurement. This is a limited review, not a full supply-chain audit or a change to the user's subscription.

## Upstream license notice

MIT License

Copyright (c) 2025 Addy Osmani

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
