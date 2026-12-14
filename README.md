# NEURAL ARCADE

A synthwave-style learning game about AI concepts and terminology, built for daily play by teens (13+) and adults. It's an installable web app (PWA) that works offline on iPhone and Android.

**Play:** https://lockbox-cmd.github.io/AI-arcade/

## Install on a phone
- **iPhone (Safari):** open the link, tap Share, then **Add to Home Screen**.
- **Android (Chrome):** open the link, tap ⋮, then **Install app** (or **Add to Home screen**).

## What's inside
- **Daily Challenge:** 10 questions, the same for everyone each day. Builds a streak (freezes protect it) and makes a Wordle-style share card. **Challenge codes** let family members race on the same quiz.
- **Campaign:** 12 regions, from Origins Valley to Frontier Nebula. Each has lessons, quizzes, a boss battle and lore. After the final boss, **Hard mode** (Prestige) opens up.
- **Arcade:** Lightning Round, Memory Match, Sort It, AI or Not?, Pipeline Builder and Crossword.
- **Review and Codex:** spaced-repetition flashcards (SM-2 style) with mastery levels, plus a searchable codex of 313 terms.
- **Progression:** 100 XP levels with titles, about 75 achievements, coins, a shop (themes, frames, sounds, avatars, streak freezes) and weekly quests.
- **Profiles:** several players on one device. Backup and restore codes let you move saves between devices.

### Optional Claude AI features (parent-controlled)
In **Settings → Parent Zone**:
1. Set a PIN.
2. Paste an Anthropic API key. It's stored only on this device and sent only to Anthropic's API.
3. Allow AI for each player.

This unlocks:
- **Byte**, an AI tutor.
- **Endless Mode**, with AI-generated questions that are cached for offline play.
- **Explain It**, which grades answers written in your own words.

Usage is billed to the key's account.

## Content
- 313 hand-written terms across 12 regions.
- 143 hand-written questions.
- 4 derived question types per term (definition↔term, example→term, true/false), for roughly 1,400 playable questions.
- Mini-game sets.

## Development
```bash
npm install
npm run dev      # local dev server
npm test         # content + engine tests
npm run build    # typecheck + production build to dist/
```
Stack: Vite, Preact and signals, TypeScript, vite-plugin-pwa and idb-keyval. Saves are kept in IndexedDB on the device; there is no server. Every push to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.
