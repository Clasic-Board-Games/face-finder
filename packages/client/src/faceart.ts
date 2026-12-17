import { FACES, type Face } from '@facefinder/rules';

const SKIN = ['#f7d7b8', '#ebc29b', '#c99067', '#a26b45', '#6f472c'];
const HAIR: Record<string, string> = { black: '#2b2522', brown: '#6d4328', blond: '#e8c35c', red: '#c6552c', white: '#ece8e1', none: '#6d4328' };
const IRIS: Record<string, string> = { brown: '#6b3f1f', blue: '#2f7fd8', green: '#2f9a58' };
const BG = ['#fde7c8', '#d9f0ff', '#e7defb', '#d8f5e4', '#ffe0e6', '#fff3c4'];
const HAT = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0f766e'];

/** One face as an inline SVG, drawn from its traits. */
export function faceSvg(f: Face, cls = ''): string {
  const skin = SKIN[f.skin], hc = HAIR[f.hair], dark = shade(skin, -18);
  const p: string[] = [];
  p.push(`<rect width="100" height="100" rx="10" fill="${BG[f.id % BG.length]}"/>`);
  p.push(`<path d="M18 100c3-17 16-25 32-25s29 8 32 25z" fill="${HAT[(f.id + 2) % HAT.length]}" opacity=".85"/>`);
  if (f.hair !== 'none' && f.style === 'long') p.push(`<path d="M24 50c-3 18 0 36 6 44h40c6-8 9-26 6-44z" fill="${hc}"/>`);
  p.push(`<rect x="44" y="70" width="12" height="10" fill="${dark}"/>`);
  p.push(`<ellipse cx="27" cy="55" rx="5" ry="7" fill="${dark}"/><ellipse cx="73" cy="55" rx="5" ry="7" fill="${dark}"/>`);
  if (f.earrings) p.push(`<circle cx="26" cy="64" r="3" fill="#f5c518" stroke="#b8860b"/><circle cx="74" cy="64" r="3" fill="#f5c518" stroke="#b8860b"/>`);
  p.push(`<ellipse cx="50" cy="52" rx="23" ry="26" fill="${skin}"/>`);
  if (f.freckles) p.push(`<g fill="${shade(skin, -35)}" opacity=".75"><circle cx="38" cy="60" r="1.2"/><circle cx="41" cy="62" r="1.2"/><circle cx="36" cy="63" r="1.1"/><circle cx="62" cy="60" r="1.2"/><circle cx="59" cy="62" r="1.2"/><circle cx="64" cy="63" r="1.1"/></g>`);
  // eyes
  p.push(`<g><ellipse cx="41" cy="50" rx="4.6" ry="4" fill="#fff"/><ellipse cx="59" cy="50" rx="4.6" ry="4" fill="#fff"/><circle cx="41" cy="50.5" r="2.6" fill="${IRIS[f.eyes]}"/><circle cx="59" cy="50.5" r="2.6" fill="${IRIS[f.eyes]}"/><circle cx="41" cy="50.5" r="1.1" fill="#111"/><circle cx="59" cy="50.5" r="1.1" fill="#111"/></g>`);
  p.push(`<path d="M36 43q5-3 10 0M54 43q5-3 10 0" stroke="${f.hair === 'none' || f.hair === 'white' ? '#8a7a70' : hc}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  p.push(`<path d="M50 52v7l-2 1" stroke="${shade(skin, -30)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
  const facial = f.hair === 'none' || f.hair === 'blond' || f.hair === 'white' ? (f.hair === 'white' ? HAIR.white : '#7a5232') : hc;
  if (f.beard) p.push(`<path d="M28 56c0 16 10 24 22 24s22-8 22-24c-4 6-8 9-12 10q-10 3-20 0c-4-1-8-4-12-10z" fill="${facial}"/>`);
  p.push(`<path d="M43 66q7 5 14 0" stroke="#7a2e2e" stroke-width="2" fill="${f.beard ? 'none' : '#fff'}" stroke-linecap="round"/>`);
  if (f.mustache) p.push(`<path d="M40 63q5-5 10-1q5-4 10 1q-5 2-10 0q-5 2-10 0z" fill="${facial}"/>`);
  if (f.glasses) p.push(`<g fill="rgba(255,255,255,.18)" stroke="#1f2937" stroke-width="2"><circle cx="41" cy="50" r="7"/><circle cx="59" cy="50" r="7"/><path d="M48 50h4M34 49l-7-2M66 49l7-2" fill="none"/></g>`);
  // hair on top
  if (f.hair === 'none') p.push(`<path d="M37 31q6-4 12-3" stroke="#fff" stroke-width="2.5" opacity=".5" fill="none" stroke-linecap="round"/>`);
  else if (f.style === 'curly') p.push(`<g fill="${hc}">${[[30, 40], [34, 31], [42, 26], [51, 24], [60, 26], [67, 31], [71, 40], [38, 34], [62, 34], [50, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>`);
  else {
    p.push(`<path d="M26 50c-2-18 10-29 24-29s26 11 24 29c-3-9-8-14-12-15-8 6-22 7-33 3-2 3-3 7-3 12z" fill="${hc}"/>`);
    if (f.style === 'bun') p.push(`<circle cx="50" cy="19" r="9" fill="${hc}"/>`);
  }
  if (f.bow) p.push(`<g transform="translate(68 30) rotate(20)"><path d="M0 0l-8-5v10zM0 0l8-5v10z" fill="#ec4899"/><circle r="2.6" fill="#be185d"/></g>`);
  if (f.hat) {
    const c = HAT[f.id % HAT.length];
    p.push(`<path d="M24 36q26-8 52 0l2 4q-28-7-56 0z" fill="${shade(c, -25)}"/><path d="M31 36c0-12 8-19 19-19s19 7 19 19q-19-5-38 0z" fill="${c}"/><path d="M31 33q19-5 38 0v3q-19-5-38 0z" fill="#fff" opacity=".55"/>`);
  }
  return `<svg class="fc ${cls}" viewBox="0 0 100 100" role="img" aria-label="${f.name}">${p.join('')}</svg>`;
}

export const faceById = (id: number) => FACES[id];

function shade(hex: string, pct: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (pct / 100) * 255)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('')}`;
}
