import { describe, expect, it } from 'vitest';
import { CASUAL_DEFAULT, FACES, OFFICIAL, QUESTIONS, apply, botAction, consistent, createGame, ladderFor, rng, viewFor, type BotLevel, type GameState, type Rules } from '../src/index.js';

const game = (rules: Partial<Rules> = {}, levels: BotLevel[] = [2, 2], seed = 4) =>
  createGame({ rules: { ...OFFICIAL, ...rules }, players: levels.map((l, i) => ({ id: `p${i}`, name: `P${i}`, bot: true, level: l })), seed });

function playOut(s: GameState, r = rng(1)) {
  for (let i = 0; i < 3000 && s.phase.k !== 'over'; i++) {
    const seat = s.phase.k === 'roundEnd' ? s.phase.ready.findIndex(x => !x) : s.cur;
    const a = botAction(s, s.players[seat].level, seat, r)!;
    expect(a).toBeTruthy();
    expect(apply(s, seat, a), JSON.stringify(a)).toEqual({ ok: true });
  }
  expect(s.phase.k).toBe('over');
  return s;
}

describe('faces', () => {
  it('every question splits the 24-face board, and no two faces look the same', () => {
    for (const q of QUESTIONS) {
      const n = FACES.filter(q.test).length;
      expect(n, q.id).toBeGreaterThanOrEqual(2);
      expect(n, q.id).toBeLessThanOrEqual(14);
    }
    const sig = FACES.map(f => QUESTIONS.map(q => (q.test(f) ? 1 : 0)).join(''));
    expect(new Set(sig).size).toBe(FACES.length);
    expect(new Set(sig.slice(0, 16)).size).toBe(16);
  });
});

describe('rules', () => {
  it('only the official table is ranked', () => {
    expect(ladderFor({ ...OFFICIAL, players: 2 })).toBe('duel');
    expect(ladderFor({ ...CASUAL_DEFAULT, players: 2 })).toBeNull();
  });
  it('answers questions truthfully from the other secret face', () => {
    const s = game();
    const a = s.cur;
    const sec = FACES[s.secret[1 - a]];
    expect(apply(s, a, { t: 'ask', q: 'glasses' })).toEqual({ ok: true });
    expect((s.phase as any).yes).toBe(sec.glasses);
    expect(apply(s, a, { t: 'ask', q: 'hat' }).ok).toBe(false); // one question per turn
    expect(apply(s, a, { t: 'autoflip' })).toEqual({ ok: true });
    expect(s.down[a].every(f => FACES[f].glasses !== sec.glasses)).toBe(true);
    expect(s.down[a]).not.toContain(sec.id);
    expect(apply(s, a, { t: 'end' })).toEqual({ ok: true });
    expect(s.cur).toBe(1 - a);
  });
  it('a right guess wins, a wrong guess loses in the official game', () => {
    const s = game();
    const a = s.cur;
    expect(apply(s, a, { t: 'guess', face: s.secret[1 - a] })).toEqual({ ok: true });
    expect(s.phase.k).toBe('over');
    expect(s.final!.find(f => f.place === 1)!.seat).toBe(a);
    const t = game({}, [2, 2], 9);
    const b = t.cur;
    const wrong = t.board.find(f => f !== t.secret[1 - b])!;
    apply(t, b, { t: 'guess', face: wrong });
    expect(t.final!.find(f => f.place === 1)!.seat).toBe(1 - b);
  });
  it('with wrong-guess-loses off, a wrong guess just passes the turn', () => {
    const s = game({ wrongLoses: false, faces: 16 });
    const a = s.cur;
    const wrong = s.board.find(f => f !== s.secret[1 - a])!;
    apply(s, a, { t: 'guess', face: wrong });
    expect(s.phase.k).toBe('turn');
    expect(s.cur).toBe(1 - a);
    expect(s.down[a]).toContain(wrong);
  });
  it('bots always find the face, at every level and on both boards', () => {
    for (const r of [OFFICIAL, CASUAL_DEFAULT, { faces: 16 as const, wrongLoses: false, firstTo: 3 as const }])
      for (const lv of [[0, 3], [1, 2], [3, 3], [0, 0]] as BotLevel[][]) for (let i = 0; i < 4; i++) playOut(game(r, lv, 20 + i), rng(i));
  });
  it('a Hard bot narrows 24 faces down in about five questions', () => {
    let qs = 0, n = 0;
    for (let i = 0; i < 30; i++) { const s = playOut(game({ wrongLoses: false }, [2, 2], 50 + i), rng(i)); const w = s.final!.find(f => f.place === 1)!.seat; qs += s.stats[w].questions; n++; }
    expect(qs / n).toBeLessThan(6.5);
  });
  it('the view hides the other secret face and your flips from everyone else', () => {
    const s = game();
    const v = viewFor(s, 0);
    expect(v.you!.secret).toBe(s.secret[0]);
    expect(JSON.stringify(viewFor(s, null))).not.toContain('"secret"');
    expect(JSON.stringify(v)).not.toContain(`"secret":${s.secret[1]},`);
    expect(consistent(s, 0)).toHaveLength(24);
  });
});
