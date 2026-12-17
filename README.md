# Face Finder

A two-player guess-the-face game with an original name and art. Each player has a secret face from the same
board of 24. Take turns asking yes-or-no questions ("Do they wear glasses?"); the game answers truthfully from the
secret face, so nobody can slip up. Flip down the faces that don't fit, or tap Flip for me. Name the face to win.

* **Ranked**: official rules (24 faces, a wrong guess loses, one game). One ladder: Duel.
* **Casual**: a 16-face board for little kids, a wrong guess just ends your turn, and best of 3 or 5.

* Bots at four levels (Easy, Normal, Hard, Expert), lobby, quick match, create table, spectators, chat and LiveKit
  voice. Plays on phones and computers (side panel with players, chat and log on wide screens). Works with the
  launcher's couch mode: a paired TV watches from a spectator seat (`#tv=1`), friends can watch (`#watch=`), and a
  dropped player's seat is saved for 5 minutes before a bot covers it.

## Layout

| Package | What |
| --- | --- |
| `packages/rules` | Pure TypeScript rules engine, bots and per-seat views (tests in `test/`). |
| `packages/server` | Colyseus server: lobby, tables, bots, signed results to the launcher, voice tokens. Also serves the built client. |
| `packages/client` | Vite + plain TypeScript client: lobby, create table, board, rankings, profile. |
| `packages/launcher-mock` | A small dev launcher (sign-in, settings, OpenSkill ratings) for local play. |

The launcher contract is in [`docs/launcher-sync.md`](docs/launcher-sync.md). In production the game runs as its own
container behind the launcher at `/play/face-finder/` (see the launcher repo's `games/face-finder/`).

## Develop

```bash
npm install
npm run dev      # dev launcher :4000, game server :2567, client :5173 (dev name sign-in)
npm test         # rules + server tests
npm run build
```

Docker: `docker build -f deploy/Dockerfile --build-arg VITE_BASE=/play/face-finder/ .`
