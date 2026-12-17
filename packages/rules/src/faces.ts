/**
 * The face board. Every face is drawn from these traits in the client (no pictures to load), and every question is
 * answered from them, so the game can answer for the player who holds the secret face.
 */
export type Hair = 'black' | 'brown' | 'blond' | 'red' | 'white' | 'none';
export type Style = 'short' | 'long' | 'curly' | 'bun';
export type Eyes = 'brown' | 'blue' | 'green';
export interface Face {
  id: number; name: string;
  skin: 0 | 1 | 2 | 3 | 4;
  hair: Hair; style: Style;
  eyes: Eyes;
  hat: boolean; glasses: boolean; beard: boolean; mustache: boolean; earrings: boolean; freckles: boolean; bow: boolean;
}

const F = (id: number, name: string, skin: Face['skin'], hair: Hair, style: Style, eyes: Eyes, flags: string): Face => ({
  id, name, skin, hair, style, eyes,
  hat: flags.includes('H'), glasses: flags.includes('G'), beard: flags.includes('B'), mustache: flags.includes('M'),
  earrings: flags.includes('E'), freckles: flags.includes('F'), bow: flags.includes('W'),
});

/** 24 faces, balanced so every question splits the board into useful halves or quarters. */
export const FACES: Face[] = [
  F(0, 'Abe', 1, 'brown', 'short', 'brown', 'BM'),
  F(1, 'Bea', 0, 'red', 'long', 'green', 'FE'),
  F(2, 'Cyrus', 3, 'black', 'short', 'brown', 'G'),
  F(3, 'Dot', 2, 'white', 'bun', 'blue', 'GE'),
  F(4, 'Eli', 4, 'black', 'curly', 'brown', 'H'),
  F(5, 'Fern', 1, 'blond', 'long', 'blue', 'W'),
  F(6, 'Gus', 0, 'none', 'short', 'blue', 'M'),
  F(7, 'Hana', 2, 'black', 'long', 'brown', 'GW'),
  F(8, 'Ike', 3, 'brown', 'curly', 'green', 'F'),
  F(9, 'Juno', 4, 'black', 'bun', 'brown', 'E'),
  F(10, 'Kit', 0, 'blond', 'short', 'green', 'HF'),
  F(11, 'Lou', 1, 'white', 'short', 'brown', 'GBM'),
  F(12, 'Mae', 3, 'brown', 'long', 'blue', 'HE'),
  F(13, 'Ned', 2, 'red', 'curly', 'blue', 'BF'),
  F(14, 'Opal', 4, 'brown', 'curly', 'brown', 'GW'),
  F(15, 'Pip', 0, 'red', 'short', 'green', 'H'),
  F(16, 'Quin', 2, 'none', 'short', 'brown', 'GH'),
  F(17, 'Rosa', 1, 'black', 'curly', 'green', 'EW'),
  F(18, 'Sol', 3, 'blond', 'short', 'brown', 'M'),
  F(19, 'Tess', 2, 'blond', 'bun', 'green', 'G'),
  F(20, 'Umar', 4, 'black', 'short', 'brown', 'B'),
  F(21, 'Vi', 1, 'brown', 'bun', 'blue', 'FW'),
  F(22, 'Wes', 0, 'white', 'curly', 'blue', 'H'),
  F(23, 'Yara', 3, 'red', 'long', 'brown', 'E'),
];

/** The 16-face kids board: the first 16 faces. */
export const boardFaces = (size: 16 | 24) => FACES.slice(0, size).map(f => f.id);

export interface Question { id: string; text: string; test(f: Face): boolean }
export const QUESTIONS: Question[] = [
  { id: 'hair:black', text: 'Do they have black hair?', test: f => f.hair === 'black' },
  { id: 'hair:brown', text: 'Do they have brown hair?', test: f => f.hair === 'brown' },
  { id: 'hair:blond', text: 'Do they have blond hair?', test: f => f.hair === 'blond' },
  { id: 'hair:red', text: 'Do they have red hair?', test: f => f.hair === 'red' },
  { id: 'hair:white', text: 'Do they have white hair?', test: f => f.hair === 'white' },
  { id: 'bald', text: 'Are they bald?', test: f => f.hair === 'none' },
  { id: 'long', text: 'Is their hair long?', test: f => f.hair !== 'none' && f.style === 'long' },
  { id: 'curly', text: 'Is their hair curly?', test: f => f.hair !== 'none' && f.style === 'curly' },
  { id: 'bun', text: 'Is their hair in a bun?', test: f => f.hair !== 'none' && f.style === 'bun' },
  { id: 'hat', text: 'Are they wearing a hat?', test: f => f.hat },
  { id: 'glasses', text: 'Do they wear glasses?', test: f => f.glasses },
  { id: 'beard', text: 'Do they have a beard?', test: f => f.beard },
  { id: 'mustache', text: 'Do they have a mustache?', test: f => f.mustache },
  { id: 'earrings', text: 'Are they wearing earrings?', test: f => f.earrings },
  { id: 'freckles', text: 'Do they have freckles?', test: f => f.freckles },
  { id: 'bow', text: 'Are they wearing a bow?', test: f => f.bow },
  { id: 'eyes:blue', text: 'Do they have blue eyes?', test: f => f.eyes === 'blue' },
  { id: 'eyes:green', text: 'Do they have green eyes?', test: f => f.eyes === 'green' },
  { id: 'eyes:brown', text: 'Do they have brown eyes?', test: f => f.eyes === 'brown' },
];
export const question = (id: string) => QUESTIONS.find(q => q.id === id);
export const face = (id: number) => FACES[id];
