import type { FinalSeat, LogLine } from './kit.js';
import { canAct, consistent, standing, type Asked, type GameState, type Phase } from './engine.js';
import type { LadderId, Rules } from './modes.js';

export interface SeatView { id: string; name: string; bot: boolean; level: number; score: number; standing: number }
export interface YourView { seat: number; canAct: boolean; secret: number; down: number[]; fits: number[] }

export interface GameView {
  rules: Rules;
  ladder: LadderId | null;
  players: SeatView[];
  you: YourView | null;
  board: number[];
  asked: Asked[];
  cur: number;
  phase: Phase;
  round: number;
  log: LogLine[];
  final: FinalSeat[] | null;
  /** Both secret faces, only once the match is over. */
  reveal: number[] | null;
}

/** Your secret face and your own flips are yours alone. Watchers see how many faces each player has left. */
export function viewFor(s: GameState, seat: number | null): GameView {
  return {
    rules: s.rules, ladder: s.ladder,
    players: s.players.map((p, i) => ({ id: p.id, name: p.name, bot: p.bot, level: p.level, score: p.score, standing: standing(s, i).length })),
    you: seat === null ? null : { seat, canAct: canAct(s, seat), secret: s.secret[seat], down: s.down[seat].slice(), fits: consistent(s, seat) },
    board: s.board, asked: s.asked.filter(a => a.round === s.round), cur: s.cur, phase: s.phase, round: s.round,
    log: s.log.slice(-60), final: s.final, reveal: s.phase.k === 'over' ? s.secret.slice() : null,
  };
}
