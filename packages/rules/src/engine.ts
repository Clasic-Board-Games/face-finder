import { OK, fail, newSeed, rng, type BotLevel, type FinalSeat, type LogLine, type PlayerInfo, type Result } from './kit.js';
import { boardFaces, face, question } from './faces.js';
import type { LadderId, Rules } from './modes.js';

export type Phase =
  | { k: 'turn' }
  /** The current player asked; they flip faces down, then end the turn. */
  | { k: 'flip'; q: string; yes: boolean }
  | { k: 'roundEnd'; winner: number; reveal: number[]; ready: boolean[] }
  | { k: 'over'; reason: string };

export type Action =
  | { t: 'ask'; q: string }
  | { t: 'flip'; face: number; down?: boolean }
  | { t: 'autoflip' }
  | { t: 'end' }
  | { t: 'guess'; face: number }
  | { t: 'next' };

export interface Asked { seat: number; q: string; yes: boolean; round: number }
export interface Stats { questions: number; guesses: number; rightGuesses: number; wrongGuesses: number; gamesWon: number; fewestQuestions: number }

export interface GameState {
  rules: Rules;
  ladder: LadderId | null;
  players: (PlayerInfo & { score: number })[];
  board: number[];
  secret: number[];
  /** Faces each player has flipped down on their own board. */
  down: number[][];
  asked: Asked[];
  cur: number;
  starter: number;
  phase: Phase;
  round: number;
  /** Questions asked this game, per seat. */
  qThisGame: number[];
  turns: number;
  stats: Stats[];
  log: LogLine[];
  final: FinalSeat[] | null;
  seed: number;
  startedAt: number;
  endedAt: number | null;
}

export interface NewGame { rules: Rules; ladder?: LadderId | null; players: { id: string; name: string; bot: boolean; level: BotLevel }[]; seed?: number }

export const MAX_TURNS = 200;

export function createGame(o: NewGame, now = Date.now()): GameState {
  const seed = o.seed ?? newSeed();
  const s: GameState = {
    rules: o.rules, ladder: o.ladder ?? null,
    players: o.players.map(p => ({ ...p, score: 0 })),
    board: boardFaces(o.rules.faces), secret: [], down: [[], []], asked: [],
    cur: 0, starter: seed % 2, phase: { k: 'turn' }, round: 0, qThisGame: [0, 0], turns: 0,
    stats: o.players.map(() => ({ questions: 0, guesses: 0, rightGuesses: 0, wrongGuesses: 0, gamesWon: 0, fewestQuestions: 0 })),
    log: [], final: null, seed, startedAt: now, endedAt: null,
  };
  s.starter = 1 - s.starter;
  newGame(s, now);
  return s;
}

function say(s: GameState, seat: number, text: string, at = Date.now()) {
  s.log.push({ at: Math.max(at, (s.log[s.log.length - 1]?.at ?? 0) + 1), seat, text });
  if (s.log.length > 200) s.log.shift();
}

function newGame(s: GameState, now: number) {
  s.round++;
  const r = rng(s.seed + s.round * 7919);
  s.secret = [0, 1].map(() => s.board[Math.floor(r() * s.board.length)]);
  s.down = [[], []];
  s.qThisGame = [0, 0];
  s.starter = 1 - s.starter;
  s.cur = s.starter;
  s.phase = { k: 'turn' };
  say(s, -1, `Game ${s.round}. Both secret faces are picked. ${s.players[s.cur].name} asks first.`, now);
}

/** Does the other player's secret face answer yes? */
export const answer = (s: GameState, seat: number, q: string) => !!question(q)?.test(face(s.secret[1 - seat]));
/** Faces still standing on this seat's board. */
export const standing = (s: GameState, seat: number) => s.board.filter(f => !s.down[seat].includes(f));
/** The faces that still fit everything this seat has been told this game. */
export function consistent(s: GameState, seat: number): number[] {
  const mine = s.asked.filter(a => a.seat === seat && a.round === s.round);
  return s.board.filter(f => mine.every(a => !!question(a.q)!.test(face(f)) === a.yes));
}

export function canAct(s: GameState, seat: number): boolean {
  if (s.phase.k === 'turn' || s.phase.k === 'flip') return s.cur === seat;
  if (s.phase.k === 'roundEnd') return !s.phase.ready[seat];
  return false;
}

export function apply(s: GameState, seat: number, a: Action, now = Date.now()): Result {
  if (!a || typeof a !== 'object') return fail('Bad move');
  const ph = s.phase;
  if (ph.k === 'over') return fail('The game is over');
  if (a.t === 'next') {
    if (ph.k !== 'roundEnd') return fail('Not now');
    ph.ready[seat] = true;
    if (ph.ready.every(Boolean)) newGame(s, now);
    return OK;
  }
  if (ph.k === 'roundEnd') return fail('Wait for the next game');
  if (s.cur !== seat) return fail('It is not your turn');
  const me = s.players[seat];
  switch (a.t) {
    case 'flip': {
      const f = Math.floor(Number(a.face));
      if (!s.board.includes(f)) return fail('No such face');
      const d = s.down[seat], i = d.indexOf(f);
      const down = a.down ?? i < 0;
      if (down && i < 0) d.push(f); else if (!down && i >= 0) d.splice(i, 1);
      return OK;
    }
    case 'autoflip': {
      const ok = new Set(consistent(s, seat));
      s.down[seat] = s.board.filter(f => !ok.has(f));
      return OK;
    }
    case 'ask': {
      if (ph.k !== 'turn') return fail('You already asked this turn');
      const q = question(String(a.q));
      if (!q) return fail('Pick a question from the list');
      const yes = answer(s, seat, q.id);
      s.asked.push({ seat, q: q.id, yes, round: s.round });
      s.qThisGame[seat]++;
      s.stats[seat].questions++;
      s.phase = { k: 'flip', q: q.id, yes };
      say(s, seat, `${me.name} asked "${q.text}" ${yes ? 'Yes!' : 'No.'}`, now);
      return OK;
    }
    case 'end': {
      if (ph.k !== 'flip') return fail('Ask a question or make a guess first');
      return pass(s, now);
    }
    case 'guess': {
      if (ph.k !== 'turn' && ph.k !== 'flip') return fail('Not now');
      const f = Math.floor(Number(a.face));
      if (!s.board.includes(f)) return fail('No such face');
      s.stats[seat].guesses++;
      if (f === s.secret[1 - seat]) {
        s.stats[seat].rightGuesses++;
        say(s, seat, `${me.name} guessed ${face(f).name}. Right!`, now);
        return winGame(s, seat, now);
      }
      s.stats[seat].wrongGuesses++;
      say(s, seat, `${me.name} guessed ${face(f).name}. Wrong!`, now);
      if (!s.down[seat].includes(f)) s.down[seat].push(f);
      if (s.rules.wrongLoses) return winGame(s, 1 - seat, now);
      return pass(s, now);
    }
  }
  return fail('Unknown move');
}

function pass(s: GameState, now: number): Result {
  s.turns++;
  if (s.turns >= MAX_TURNS) { endMatch(s, 'The game ran out of turns', now); return OK; }
  s.cur = 1 - s.cur;
  s.phase = { k: 'turn' };
  return OK;
}

function winGame(s: GameState, w: number, now: number): Result {
  s.players[w].score++;
  const st = s.stats[w];
  st.gamesWon++;
  if (!st.fewestQuestions || s.qThisGame[w] < st.fewestQuestions) st.fewestQuestions = s.qThisGame[w];
  if (s.players[w].score >= s.rules.firstTo) {
    endMatch(s, s.rules.firstTo === 1 ? `${s.players[w].name} found ${face(s.secret[1 - w]).name}` : `${s.players[w].name} won the match ${s.players[w].score}–${s.players[1 - w].score}`, now);
    return OK;
  }
  s.phase = { k: 'roundEnd', winner: w, reveal: s.secret.slice(), ready: [false, false] };
  return OK;
}

export function endMatch(s: GameState, reason: string, now = Date.now()) {
  const [a, b] = s.players;
  s.final = a.score === b.score
    ? [{ seat: 0, place: 1, total: a.score }, { seat: 1, place: 1, total: b.score }]
    : a.score > b.score ? [{ seat: 0, place: 1, total: a.score }, { seat: 1, place: 2, total: b.score }] : [{ seat: 1, place: 1, total: b.score }, { seat: 0, place: 2, total: a.score }];
  s.phase = { k: 'over', reason };
  s.endedAt = now;
  say(s, -1, reason + '.', now);
}

export function seatStats(s: GameState, seat: number): Record<string, number> {
  const st = s.stats[seat];
  return { gamesWon: st.gamesWon, questions: st.questions, guesses: st.guesses, rightGuesses: st.rightGuesses, wrongGuesses: st.wrongGuesses, fewestQuestions: st.fewestQuestions };
}
