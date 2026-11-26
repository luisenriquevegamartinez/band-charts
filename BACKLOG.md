# Backlog

Pending work for Band Charts, in the order the user prioritized it. Chords and harmony come first.

## Next up

1. **GitHub login and shared songs and setlists**
   - Goal: the band shares one song library and setlists through a Git repository instead of exporting files.
   - Sharing rules: **read-only** vs **read and write**, mapped to the repository's collaborator roles (Read / Write).
   - Verified constraint: GitHub's OAuth token exchange requires `client_secret`, and its token endpoint has no CORS. This holds even with PKCE. A small serverless function must handle the code → token step.
   - Plug-in point: implement `SongRepository` and `SetlistRepository` adapters. Both are ports with a localStorage default, and features do not change.
2. **UX review with the impeccable skill**, including:
   - Swap the icons to Hugeicons (`@ng-icons/huge-icons`). Only `projects/ui/src/lib/icon/icon.ts` changes.
   - Mobile quick entry: on phones the chord tools panel sits below every section. Consider a suggestion strip near the transport bar.
3. **Sampled instruments** for piano, guitar and bass. Today they are oscillators in `projects/playback/src/lib/synth.ts`.
4. **Lyrics** per measure or section. Viable within the model, but lower priority than chords.
5. **Lessons module**:
   - Chord construction, major/minor, Greek modes, circle of fifths.
   - Reading progress tracking.

## Known minor issues

- When the browser has not had a real user gesture, `AudioContext.resume()` never resolves. "Metronome only" can then show "Stop metronome" while nothing plays. Real clicks are not affected.

## How to resume

- `bun install`, then `bunx ng serve web` (dev server) or `bunx ng test <project> --watch=false`. The projects are music-theory, playback, ui and web.
- New UI text needs `$localize`/`i18n` with an `@@id`.
  - Run `bunx ng extract-i18n web --format json --output-path projects/web/src/locale`.
  - Add the Spanish to `projects/web/public/i18n/messages.es.json`. `i18n.spec.ts` fails if anything is missing.
- Pushing to `main` runs the tests and deploys to GitHub Pages: https://luisenriquevegamartinez.github.io/band-charts/
- Requirements that always apply:
  - WCAG 2.2 AA, with axe at 0.
  - Full keyboard support per the WAI-ARIA APG.
  - Mobile-first down to 320 px.
  - Spanish and English.
  - Official Angular tooling only.
