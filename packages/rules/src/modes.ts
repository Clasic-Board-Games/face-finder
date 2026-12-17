import { bool, cleanName, type BotLevel, type LadderInfo, type RuleField, type RuleSet } from './kit.js';

export const GAME_TITLE = 'Face Finder';

/** Table rules. Official: 24 faces, a wrong guess loses the game, one game. Only that can be ranked. */
export interface Rules {
  /** 24 faces (official) or 16 for little kids. */
  faces: 16 | 24;
  /** A wrong guess loses the game (official). Off: a wrong guess just ends your turn. */
  wrongLoses: boolean;
  /** Games needed to win the match: 1, 2 (best of 3) or 3 (best of 5). */
  firstTo: 1 | 2 | 3;
}
export interface TableSettings extends Rules { name: string; players: number; ranked: boolean }

export const OFFICIAL: Rules = { faces: 24, wrongLoses: true, firstTo: 1 };
export const CASUAL_DEFAULT: Rules = { ...OFFICIAL, firstTo: 2 };
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 2;

export type LadderId = 'duel';
export const LADDERS: Record<LadderId, LadderInfo> = {
  duel: { label: 'Duel', desc: 'One on one', blurb: '24 faces, a wrong guess loses.', color: '#7c3aed', min: 2, max: 2, quick: 2 },
};
export const PRESETS: Record<LadderId, { label: string; desc: string; players: number; rules: Rules }> = {
  duel: { label: 'Duel', desc: 'One on one', players: 2, rules: OFFICIAL },
};

export const RULE_SETS: RuleSet<Rules>[] = [
  { id: 'official', label: 'Official', blurb: '24 faces, one game, a wrong guess loses. Can be ranked.', color: '#7c3aed', rules: OFFICIAL },
  { id: 'bo3', label: 'Best of 3', blurb: 'First to find two faces. Starts swap each game.', color: '#db2777', rules: CASUAL_DEFAULT },
  { id: 'kids', label: 'Little kids', blurb: '16 faces, and a wrong guess just ends your turn.', color: '#0891b2', rules: { faces: 16, wrongLoses: false, firstTo: 1 } },
];
export const RULE_FIELDS: RuleField[] = [
  { k: 'firstTo', label: 'How long', opts: [[1, 'One game'], [2, 'Best of 3'], [3, 'Best of 5']] },
  { k: 'faces', label: 'Faces on the board', opts: [[24, '24 faces (official)'], [16, '16 faces (little kids)']] },
  { k: 'wrongLoses', label: 'A wrong guess loses the game (off: it just ends your turn)' },
];

export const BOT_BLURB: Record<BotLevel, string> = {
  0: 'Easy: asks random questions, guesses early',
  1: 'Normal: asks sensible questions',
  2: 'Hard: always splits the faces in half',
  3: 'Expert: splits in half and takes smart risks',
};

export function sanitizeRules(i: any): Rules {
  i = i ?? {};
  const f = Number(i.firstTo);
  return { faces: Number(i.faces) === 16 ? 16 : 24, wrongLoses: bool(i.wrongLoses, true), firstTo: f === 2 || f === 3 ? f : 1 };
}
export function sanitizeTable(input: any): TableSettings {
  return { ...sanitizeRules(input), name: cleanName(input?.name, 'My table'), players: 2, ranked: input?.ranked !== false };
}
export const isOfficial = (r: Rules) => r.faces === 24 && r.wrongLoses && r.firstTo === 1;
export function ladderFor(r: Rules & { players: number }): LadderId | null { return isOfficial(r) ? 'duel' : null; }

export function rulesSummary(r: Rules): string[] {
  return [
    `Both players share a board of ${r.faces} faces, and each has a secret face from it.`,
    'On your turn, ask one yes-or-no question. The game answers truthfully for the other player.',
    'Flip down the faces that don\'t fit (or tap Flip for me), then end your turn.',
    `Instead of asking, you can name a face. Right, and you win${r.firstTo > 1 ? ' the game' : ''}. ${r.wrongLoses ? 'Wrong, and you lose it.' : 'Wrong, and your turn ends.'}`,
    r.firstTo === 1 ? 'One game.' : `First to find ${r.firstTo} faces takes the match. The other player starts the next game.`,
  ];
}
