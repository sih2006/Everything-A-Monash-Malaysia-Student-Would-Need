// The status window's figure: a see-through body with the body stats on it, and a head with a glass dome,
// a brain and a face for the mind stats. Plain lines drawn in code, no art: the artist can replace it later.
// Switching to Mind zooms the body into its head (CSS in health.css); nothing is redrawn for that.
import { esc } from '../format.js';

// A limb is a thick round line. Drawn twice, wide in the line colour and then a little narrower in the fill,
// every shape merges into one outline.
const limb = (x1, y1, x2, y2, w) => ({ kind: 'line', x1, y1, x2, y2, w });
const BODY = [
  { kind: 'circle', cx: 100, cy: 40, r: 24 },
  limb(100, 60, 100, 82, 18),
  { kind: 'path', d: 'M64 86 Q100 77 136 86 L131 160 Q128 180 125 202 L75 202 Q72 180 69 160 Z' },
  limb(67, 93, 53, 160, 20), limb(133, 93, 147, 160, 20),
  limb(53, 160, 46, 222, 15), limb(147, 160, 154, 222, 15),
  { kind: 'circle', cx: 45, cy: 232, r: 9 }, { kind: 'circle', cx: 155, cy: 232, r: 9 },
  limb(87, 204, 83, 300, 30), limb(113, 204, 117, 300, 30),
  limb(83, 300, 81, 384, 21), limb(117, 300, 119, 384, 21),
  limb(80, 392, 68, 397, 12), limb(120, 392, 132, 397, 12)
];
// Faint lines inside, so the body reads as see-through: chest, the middle line, the abs, the knees.
const BODY_INSIDE = ['M76 112 Q88 123 100 114 Q112 123 124 112', 'M100 118 L100 196', 'M86 140 L114 140', 'M86 160 L114 160',
  'M88 180 L112 180', 'M77 298 Q83 304 89 298', 'M111 298 Q117 304 123 298', 'M90 54 Q100 60 110 54'];

const shape = (s, cls, grow) => (s.kind === 'line'
  ? `<line class="${cls}" x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke-width="${s.w + grow}" stroke-linecap="round"/>`
  : s.kind === 'circle' ? `<circle class="${cls}" cx="${s.cx}" cy="${s.cy}" r="${s.r}" stroke-width="${grow}"/>`
    : `<path class="${cls}" d="${s.d}" stroke-width="${grow}" stroke-linejoin="round"/>`);

function bodySvg() {
  return `<svg class="fig-svg" viewBox="0 0 200 410" aria-hidden="true" focusable="false">
    <g class="fig-outline">${BODY.map((s) => shape(s, 'o', 4)).join('')}</g>
    <g class="fig-fill">${BODY.map((s) => shape(s, 'f', 0)).join('')}</g>
    <g class="fig-inside">${BODY_INSIDE.map((d) => `<path d="${d}"/>`).join('')}</g>
  </svg>`;
}

// The head, from the front: a glass dome over the top, the brain under it, and a simple face.
function headSvg() {
  const gyri = ['M84 66 Q92 58 100 66 Q108 74 114 64', 'M76 86 Q86 80 94 88 Q102 96 110 86', 'M82 104 Q92 98 100 106 Q108 112 114 104',
    'M126 64 Q134 56 142 66 Q150 74 156 66', 'M128 86 Q138 80 146 88 Q154 96 164 86', 'M126 104 Q136 98 144 106 Q152 112 158 104'];
  return `<svg class="fig-svg" viewBox="0 0 240 260" aria-hidden="true" focusable="false">
    <ellipse class="fig-dome" cx="120" cy="120" rx="96" ry="104"/>
    <path class="fig-dome-rim" d="M24 128 Q120 150 216 128"/>
    <g class="fig-outline"><ellipse class="o" cx="120" cy="130" rx="70" ry="92" stroke-width="4"/>
      <path class="o" d="M50 132 Q40 140 46 156 Q50 166 56 164" stroke-width="4"/><path class="o" d="M190 132 Q200 140 194 156 Q190 166 184 164" stroke-width="4"/></g>
    <g class="fig-brain">
      <path d="M118 46 C96 42 72 54 68 78 C60 90 64 110 78 118 C88 124 104 122 118 118 Z"/>
      <path d="M122 46 C144 42 168 54 172 78 C180 90 176 110 162 118 C152 124 136 122 122 118 Z"/>
      ${gyri.map((d) => `<path class="gyrus" d="${d}"/>`).join('')}
    </g>
    <g class="fig-face">
      <path d="M86 150 Q96 144 106 150"/><path d="M134 150 Q144 144 154 150"/>
      <ellipse cx="96" cy="160" rx="8" ry="4"/><ellipse cx="144" cy="160" rx="8" ry="4"/>
      <path d="M120 162 L114 186 L124 188"/><path d="M102 202 Q120 212 138 202"/>
    </g>
  </svg>`;
}

// Where each stat sits, as a share of the drawing's width and height.
const PINS = {
  STR: [74, 33], STA: [43, 27], AGI: [27, 22], VIT: [61, 62], COR: [50, 38], FLX: [38, 73],
  SKL: [50, 8], DIS: [24, 19], WIL: [76, 19], FOC: [50, 30], KNW: [13, 40], CRE: [87, 40], ANA: [33, 51], WEL: [67, 51]
};

const pin = (s) => {
  const [x, y] = PINS[s.id] ?? [50, 50];
  return `<span class="fig-pin ${s.measured ? '' : 'unrated'}" style="left:${x}%;top:${y}%" title="${esc(s.name)}">
    <b>${esc(s.id)}</b><span>${s.rating ?? '?'}</span></span>`;
};

export function figureView(stats) {
  const body = stats.filter((s) => s.area === 'body'), mind = stats.filter((s) => s.area === 'mind');
  return `<div class="fig" role="img" aria-label="Body and mind stats, shown on a figure. The same stats are listed below.">
    <div class="fig-scene scene-body">${bodySvg()}${body.map(pin).join('')}</div>
    <div class="fig-scene scene-mind"><div class="head-box">${headSvg()}${mind.map(pin).join('')}</div></div>
  </div>`;
}
