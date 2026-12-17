import { FACES, QUESTIONS, question } from '@facefinder/rules';
import type { Ctx } from './table.js';
import { faceSvg } from './faceart.js';
import { $, ask, esc } from './ui.js';

export const AV_GAME = 'facefinder';

interface Hooks { get(): Ctx | null; act(a: object): void; render(): void; burst(text: string, delay?: number): void }
let H: Hooks;
/** Guess mode: the next face you tap is your guess. */
let guessing = false;
let shown = '';

export function reset() { guessing = false; shown = ''; }

const GROUPS: [string, string[]][] = [
  ['Hair', ['hair:black', 'hair:brown', 'hair:blond', 'hair:red', 'hair:white', 'bald', 'long', 'curly', 'bun']],
  ['Face', ['eyes:blue', 'eyes:green', 'eyes:brown', 'beard', 'mustache', 'freckles']],
  ['Wearing', ['hat', 'glasses', 'earrings', 'bow']],
];
const SHORT: Record<string, string> = {
  'hair:black': 'Black hair', 'hair:brown': 'Brown hair', 'hair:blond': 'Blond hair', 'hair:red': 'Red hair', 'hair:white': 'White hair',
  bald: 'Bald', long: 'Long hair', curly: 'Curly hair', bun: 'Hair bun', 'eyes:blue': 'Blue eyes', 'eyes:green': 'Green eyes', 'eyes:brown': 'Brown eyes',
  beard: 'Beard', mustache: 'Mustache', freckles: 'Freckles', hat: 'Hat', glasses: 'Glasses', earrings: 'Earrings', bow: 'Bow',
};

export function renderBoard(c: Ctx) {
  const { v, me } = c;
  const host = $('#board');
  const box = host.getBoundingClientRect();
  const n = v.board.length, cols = n === 16 ? 4 : 6, rows = n / cols;
  const side = c.desk || box.width > box.height * 1.15;
  const panelW = side ? Math.min(330, box.width * 0.36) : 0;
  const panelH = side ? 0 : Math.min(250, box.height * 0.42);
  const tile = Math.floor(Math.max(44, Math.min((box.width - panelW - 30) / cols - 8, (box.height - panelH - 20) / rows / 1.2 - 8, 120)));
  const down = new Set(v.you?.down ?? []);
  const turn = c.myTurn && (v.phase.k === 'turn' || v.phase.k === 'flip');
  const reveal = v.reveal ?? (v.phase.k === 'roundEnd' ? v.phase.reveal : null);
  const target = reveal && me !== null ? reveal[1 - me] : null;
  const tiles = v.board.map(id => {
    const f = FACES[id], d = down.has(id);
    return `<button class="tile${d ? ' down' : ''}${guessing && !d ? ' pick' : ''}${target === id ? ' found' : ''}" data-face="${id}" ${turn || guessing ? '' : 'tabindex="-1"'} aria-label="${esc(f.name)}${d ? ', flipped down' : ''}"><span class="flipper"><span class="front">${faceSvg(f)}<b>${esc(f.name)}</b></span><span class="back"></span></span></button>`;
  }).join('');
  // The panel: your secret face, the question picker or the answer, and what has been asked.
  let panel = '';
  if (me !== null && v.you) {
    const sec = FACES[v.you.secret];
    panel += `<div class="secret private"><span class="lbl">YOUR SECRET FACE</span>${faceSvg(sec)}<b>${esc(sec.name)}</b></div>`;
  }
  const ph = v.phase;
  if (ph.k === 'turn' && c.myTurn) {
    const asked = new Set(v.asked.filter(a => a.seat === me).map(a => a.q));
    panel += guessing
      ? `<div class="ask"><b>Tap the face you think it is.</b><p class="note">${v.rules.wrongLoses ? 'Careful: a wrong guess loses the game.' : 'A wrong guess just ends your turn.'}</p></div>`
      : `<div class="ask"><b>Ask a question</b>${GROUPS.map(([g, ids]) => `<div class="qg"><span>${g}</span>${ids.map(id => `<button class="q" data-q="${id}" ${asked.has(id) ? 'disabled' : ''} title="${esc(question(id)!.text)}">${SHORT[id]}</button>`).join('')}</div>`).join('')}</div>`;
  } else if (ph.k === 'flip' && c.myTurn) {
    const q = question(ph.q)!;
    const left = v.you!.fits.length, up = v.board.filter(id => !down.has(id)).length;
    panel += `<div class="ans ${ph.yes ? 'yes' : 'no'}"><small>${esc(q.text)}</small><b>${ph.yes ? 'YES!' : 'NO.'}</b><p>${up > left ? `Flip down the faces that ${ph.yes ? "don't have it" : 'have it'}.` : `${left} face${left === 1 ? '' : 's'} left.`}</p></div>`;
  } else if (ph.k === 'turn' || ph.k === 'flip') {
    const last = v.asked[v.asked.length - 1];
    panel += `<div class="wait">${esc(v.players[v.cur].name)} is ${ph.k === 'flip' ? 'flipping faces' : 'thinking'}…${last && last.seat !== me ? `<small>They asked: ${esc(question(last.q)!.text)} <b>${last.yes ? 'Yes' : 'No'}</b></small>` : ''}</div>`;
  }
  const hist = v.asked.slice(-8).reverse().map(a => `<li><span class="who">${esc(c.nameOf(a.seat))}</span> ${esc(SHORT[a.q])}? <b class="${a.yes ? 'y' : 'n'}">${a.yes ? 'Yes' : 'No'}</b></li>`).join('');
  if (hist) panel += `<ul class="hist">${hist}</ul>`;
  host.innerHTML = `<div class="ffd ${side ? 'side' : 'stack'}" style="--tile:${tile}px;--cols:${cols}"><div class="faces">${tiles}</div><div class="panel" style="${side ? `width:${panelW}px` : `max-height:${panelH}px`}">${panel}</div></div>`;
  // Action buttons
  const acts: string[] = [];
  if (c.myTurn && ph.k === 'turn') acts.push(`<button data-a="guess" class="${guessing ? 'go' : ''}">${guessing ? 'Cancel guess' : 'Name the face'}</button>`);
  if (c.myTurn && ph.k === 'flip') {
    const fits = new Set(v.you!.fits);
    const need = v.board.some(id => !fits.has(id) && !down.has(id));
    acts.push(`<button data-a="auto" ${need ? 'class="go"' : 'disabled'}>Flip for me</button>`, `<button data-a="guess">Name the face</button>`, `<button data-a="end" class="${need ? '' : 'go'}">End turn</button>`);
  }
  $('#acts').innerHTML = acts.join('');
  // Between games
  const pop = $('#pop');
  let html = '';
  if (ph.k === 'roundEnd') {
    const w = ph.winner, ready = me !== null && ph.ready[me];
    html = `<div class="box"><b class="t">${esc(c.nameOf(w))} found it!</b><div class="reveal">${ph.reveal.map((id, i) => `<div>${faceSvg(FACES[id])}<small>${esc(c.nameOf(i))}${i === me ? 'r' : "'s"} face: <b>${esc(FACES[id].name)}</b></small></div>`).join('')}</div>
      <p>${v.players.map((p, i) => `${esc(c.nameOf(i))} <b>${p.score}</b>`).join(' · ')} · first to ${v.rules.firstTo}</p>
      ${me === null ? '' : ready ? '<p class="note">Waiting for the other player…</p>' : '<button class="pri" data-next="1">Next game</button>'}</div>`;
    if (shown !== `r${v.round}`) { shown = `r${v.round}`; H.burst(w === me ? 'FOUND IT!' : 'THEY FOUND IT!'); }
  }
  if (ph.k === 'over' && shown !== 'over') { shown = 'over'; const win = v.final?.find(f => f.place === 1)?.seat; if (win !== undefined) H.burst(win === me ? 'FOUND IT!' : 'GOOD GAME'); }
  if (pop.dataset.html !== html) { pop.innerHTML = html; pop.dataset.html = html; }
  pop.hidden = !html;
}

export function turnText(c: Ctx) {
  const { v, me } = c;
  if (v.phase.k === 'roundEnd') return `GAME ${v.round} OVER`;
  if (me === null || v.cur !== me) return `${v.players[v.cur].name.toUpperCase()}'S TURN`;
  if (guessing) return 'TAP YOUR GUESS';
  return v.phase.k === 'flip' ? 'FLIP FACES, THEN END TURN' : 'YOUR TURN: ASK OR GUESS';
}

export function seatNote(c: Ctx, i: number) {
  const p = c.v.players[i];
  return `${p.standing} face${p.standing === 1 ? '' : 's'} up${c.v.rules.firstTo > 1 ? ` · ${p.score} of ${c.v.rules.firstTo}` : ''}`;
}

export function scoreHtml(c: Ctx) {
  const { v } = c;
  return `<span>${v.ladder ? 'Ranked · Duel' : 'Casual'}</span><b>${v.rules.firstTo === 1 ? 'One game' : `Game ${v.round} · first to ${v.rules.firstTo}`}</b>`;
}

export function resultCols(c: Ctx) {
  return { head: ['Faces found', 'Secret face'], cells: (seat: number) => [String(c.v.players[seat].score), esc(c.v.reveal ? FACES[c.v.reveal[seat]].name : '')] };
}

export function initBoard(h: Hooks) {
  H = h;
  const host = $('#board');
  host.addEventListener('click', async e => {
    const t = e.target as HTMLElement;
    const c = H.get();
    if (!c) return;
    const q = t.closest<HTMLElement>('[data-q]');
    if (q && c.myTurn) { H.act({ t: 'ask', q: q.dataset.q }); return; }
    const f = t.closest<HTMLElement>('[data-face]');
    if (!f || !c.myTurn) return;
    const id = +f.dataset.face!;
    if (guessing) {
      const name = FACES[id].name;
      const ok = await ask(`Is it ${esc(name)}?`, `<div style="width:120px;margin:0 auto">${faceSvg(FACES[id])}</div><p>${c.v.rules.wrongLoses ? 'If you are wrong, you lose this game.' : 'If you are wrong, your turn ends.'}</p><div class="row"><button class="pri" data-v="go">Yes, it's ${esc(name)}</button><button data-v="x">Not yet</button></div>`);
      if (ok === 'go') { guessing = false; H.act({ t: 'guess', face: id }); } else H.render();
      return;
    }
    H.act({ t: 'flip', face: id });
  });
  $('#acts').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
    if (!b) return;
    if (b.dataset.a === 'guess') { guessing = !guessing; H.render(); }
    else if (b.dataset.a === 'auto') H.act({ t: 'autoflip' });
    else if (b.dataset.a === 'end') H.act({ t: 'end' });
  });
  $('#pop').addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-next]')) H.act({ t: 'next' }); });
  void QUESTIONS;
}
