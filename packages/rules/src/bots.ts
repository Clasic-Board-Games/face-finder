import type { BotLevel } from './kit.js';
import { consistent, standing, type Action, type GameState } from './engine.js';
import { QUESTIONS, face } from './faces.js';

/** The bot's move for this seat, or null if it has nothing to do. */
export function botAction(s: GameState, level: BotLevel, seat = s.cur, rnd: () => number = Math.random): Action | null {
  const ph = s.phase;
  if (ph.k === 'roundEnd') return ph.ready[seat] ? null : { t: 'next' };
  if (s.cur !== seat || (ph.k !== 'turn' && ph.k !== 'flip')) return null;
  const left = consistent(s, seat);
  if (ph.k === 'flip') {
    // Flip, then end the turn. Easy sometimes leaves a face up by mistake; it costs it later.
    const up = standing(s, seat).filter(f => !left.includes(f));
    if (up.length && !(level === 0 && rnd() < 0.15)) return { t: 'autoflip' };
    return { t: 'end' };
  }
  const guessAt = level === 0 ? 2 : level === 3 && theirLeft(s) <= 1 ? 2 : 1;
  if (left.length <= guessAt) {
    return { t: 'guess', face: left[Math.floor(rnd() * left.length)] };
  }
  const asked = new Set(s.asked.filter(a => a.seat === seat && a.round === s.round).map(a => a.q));
  const useful = QUESTIONS.filter(q => !asked.has(q.id)).map(q => ({ q, yes: left.filter(f => q.test(face(f))).length })).filter(x => x.yes > 0 && x.yes < left.length);
  if (!useful.length) return { t: 'guess', face: left[0] };
  if (level === 0) return { t: 'ask', q: useful[Math.floor(rnd() * useful.length)].q.id };
  const half = left.length / 2;
  useful.sort((a, b) => Math.abs(a.yes - half) - Math.abs(b.yes - half));
  // Normal picks among the better half of questions; Hard and Expert take the best split.
  const pickFrom = level === 1 ? useful.slice(0, Math.max(1, Math.ceil(useful.length / 2))) : useful.filter(x => Math.abs(x.yes - half) === Math.abs(useful[0].yes - half));
  return { t: 'ask', q: pickFrom[Math.floor(rnd() * pickFrom.length)].q.id };
}

/** How many faces the other player still has standing: an Expert takes a coin-flip guess when it is about to lose. */
function theirLeft(s: GameState) { return consistent(s, 1 - s.cur).length; }
