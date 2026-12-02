// The status window's figure: a see-through 3D body with the body stats on it. Switching to Mind moves the camera
// straight up to the head, where a brain sits under a glass dome with the mind stats around it.
// Drawn in code with plain WebGL (no packages): the body is rounded shapes blended into one, shaped like a fit
// adult with no hair and a very simple face, and the shader colours it like the background, with only a soft gradient at its edges and lines cut in.
// Each stat sits at the side, joined to its place on the body by a line and a dot.
import { esc } from '../format.js';

// Where each stat sits on the model, in metres (x right, y up, z towards the viewer).
const ANCHORS = {
  STR: [0.22, 1.22, 0.04], STA: [-0.07, 1.31, 0.1], AGI: [-0.28, 0.9, 0.04], VIT: [0.1, 0.68, 0.07],
  COR: [0, 1.07, 0.09], FLX: [-0.1, 0.3, 0.05],
  // Seen from the front: four on each half of the brain, spread apart.
  DIS: [-0.03, 1.68, 0.045], WIL: [-0.055, 1.66, 0.048], FOC: [-0.02, 1.645, 0.056], KNW: [-0.05, 1.622, 0.039],
  SKL: [0.03, 1.68, 0.045], CRE: [0.055, 1.66, 0.048], ANA: [0.02, 1.645, 0.056], WEL: [0.05, 1.622, 0.039]
};

const pin = (s) => `<span class="fig-pin ${s.measured ? '' : 'unrated'}" data-id="${esc(s.id)}" data-area="${esc(s.area)}" title="${esc(s.name)}">
  <b>${esc(s.id)}</b><span>${s.rating ?? '?'}</span></span>`;
const lead = (s) => `<g data-id="${esc(s.id)}"><polyline/><circle class="ring" r="8"/><circle r="3.5"/></g>`;

export function figureView(stats) {
  return `<div class="fig" role="img" aria-label="A 3D figure with the body stats on the body and the mind stats around the brain. The same stats are listed below.">
    <canvas class="fig-canvas" aria-hidden="true"></canvas>
    <svg class="fig-lines" aria-hidden="true" focusable="false">${stats.map(lead).join('')}</svg>${stats.map(pin).join('')}
  </div>`;
}

// The labels go in a column on each side, as close to their dot's height as they can without overlapping.
// Returns the label's side and height for each stat, in pixels.
export function placeLabels(points, width, height, gap = 48) {
  const out = {};
  for (const side of ['L', 'R']) {
    const list = points.filter((p) => (p.x < width / 2) === (side === 'L')).sort((a, b) => a.y - b.y);
    let y = -Infinity;
    for (const p of list) { y = Math.max(p.y, y + gap, gap / 2); out[p.id] = { side, y }; }
    let limit = height - gap / 2;   // push back up from the bottom if the column ran off the end
    for (const p of [...list].reverse()) { out[p.id].y = Math.min(out[p.id].y, limit); limit = out[p.id].y - gap; }
  }
  return out;
}

// ---------- The camera ----------

const FOV = 30 * Math.PI / 180, FOCAL = 1 / Math.tan(FOV / 2);
const BODY_VIEW = { y: 0.9, dist: 3.75, pitch: 0.05 };
const MIND_VIEW = { y: 1.625, dist: 0.65, pitch: 0.06 };
// The body is drawn at a third of the head's zoom, so the canvas grows taller than the screen in the body view.
const BODY_SCALE = 1 / 3;
const MOVE_MS = 1800;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// t goes from 0 (whole body) to 1 (the head). The camera faces the front the whole time and never turns. The target height moves a little ahead of the zoom, so the head stays in view.
// On a narrow screen the camera stands further back, so the body and the labels round the head still fit.
export function cameraAt(t, seconds, still = false, aspect = 1) {
  const up = 1 - (1 - t) ** 2;
  const y = mix(BODY_VIEW.y, MIND_VIEW.y, up);
  const far = Math.max(BODY_VIEW.dist, 1.49 / aspect), near = Math.max(MIND_VIEW.dist, 0.45 / aspect);
  const dist = Math.exp(mix(Math.log(far), Math.log(near), t));
  const pitch = mix(BODY_VIEW.pitch, MIND_VIEW.pitch, t);
  const yaw = 0;   // the model never turns: the camera only moves up to the head and back
  const eye = [Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist];
  const fwd = norm([-eye[0], y - eye[1], -eye[2]]);
  const right = norm(cross(fwd, [0, 1, 0]));
  return { eye, fwd, right, up: cross(right, fwd) };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

// A point on the model to a place on the canvas, as a share of its width and height.
export function project(cam, p, aspect) {
  const d = [p[0] - cam.eye[0], p[1] - cam.eye[1], p[2] - cam.eye[2]];
  const z = dot(d, cam.fwd);
  const x = dot(d, cam.right) * FOCAL / z / aspect, y = dot(d, cam.up) * FOCAL / z;
  return [(x + 1) / 2, (1 - y) / 2];
}

// ---------- The shader ----------

const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
const FRAGMENT = `
precision highp float;
uniform vec2 uSize; uniform vec3 uEye, uFwd, uRight, uUp, uInk; uniform float uFocal, uMind, uGlow, uTime;

float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ell(vec3 p, vec3 c, vec3 r) { vec3 q = p - c; float k0 = length(q / r); float k1 = length(q / (r * r)); return k0 * (k0 - 1.0) / k1; }

float body(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  // The head, like a smooth mannequin: a bald skull and a smooth face that narrows to a soft chin.
  // It sits 2 cm lower than the shapes were drawn (hp), which keeps the neck short.
  vec3 hp = p + vec3(0.0, 0.02, 0.0), hq = vec3(abs(hp.x), hp.y, hp.z);
  float h = ell(hp, vec3(0.0, 1.655, -0.015), vec3(0.074, 0.088, 0.094));
  h = smin(h, ell(hp, vec3(0.0, 1.595, 0.025), vec3(0.06, 0.065, 0.06)), 0.04);
  h = smin(h, ell(hp, vec3(0.0, 1.548, 0.05), vec3(0.028, 0.022, 0.025)), 0.02);           // mouth area, no lips
  h = smin(h, cap(hq, vec3(0.055, 1.585, -0.015), vec3(0.028, 1.508, 0.045), 0.015), 0.035); // soft jaw
  h = smin(h, ell(hp, vec3(0.0, 1.515, 0.066), vec3(0.019, 0.015, 0.014)), 0.02);           // chin
  // The face, kept simple: closed eyes as a fine line, a straight nose that stands out, and ears. No brows, no lips.
  h = smax(h, -ell(hq, vec3(0.026, 1.615, 0.0835), vec3(0.012, 0.0007, 0.004)), 0.001);
  h = smin(h, cap(hp, vec3(0.0, 1.625, 0.083), vec3(0.0, 1.582, 0.101), 0.0055), 0.014);    // a slim bridge
  h = smin(h, ell(hp, vec3(0.0, 1.576, 0.1), vec3(0.012, 0.007, 0.009)), 0.01);              // the tip
  h = smin(h, ell(hq, vec3(0.011, 1.575, 0.091), vec3(0.007, 0.006, 0.006)), 0.008);         // nostril wings
  h = smin(h, ell(hq, vec3(0.074, 1.62, -0.012), vec3(0.009, 0.022, 0.014)), 0.008);
  // A short, slender neck, blended softly into the head.
  float d = smin(h, cap(p, vec3(0.0, 1.4, -0.005), vec3(0.0, 1.54, -0.02), 0.046), 0.025);
  d = smin(d, cap(q, vec3(0.02, 1.47, -0.025), vec3(0.15, 1.43, -0.02), 0.035), 0.05);        // trapezius
  // The torso: rib cage, chest, a narrower waist, hips and glutes.
  d = smin(d, ell(p, vec3(0.0, 1.3, -0.005), vec3(0.16, 0.17, 0.1)), 0.05);
  d = smin(d, ell(q, vec3(0.065, 1.345, 0.068), vec3(0.075, 0.045, 0.024)), 0.02);             // chest muscles, defined
  d = smax(d, -ell(p, vec3(0.0, 1.33, 0.094), vec3(0.004, 0.06, 0.01)), 0.005);                // the groove between them
  d = smin(d, cap(q, vec3(0.015, 1.44, 0.06), vec3(0.15, 1.45, 0.02), 0.008), 0.015);          // collarbones
  d = smin(d, ell(p, vec3(0.0, 1.1, 0.01), vec3(0.13, 0.15, 0.085)), 0.07);
  // Abs: three pairs, a line down the middle, and the navel.
  d = smin(d, ell(q, vec3(0.03, 1.175, 0.085), vec3(0.026, 0.03, 0.012)), 0.012);
  d = smin(d, ell(q, vec3(0.03, 1.105, 0.088), vec3(0.027, 0.031, 0.012)), 0.012);
  d = smin(d, ell(q, vec3(0.029, 1.035, 0.087), vec3(0.026, 0.032, 0.012)), 0.012);
  d = smax(d, -ell(p, vec3(0.0, 1.1, 0.1), vec3(0.0035, 0.115, 0.008)), 0.004);
  d = smax(d, -(length(p - vec3(0.0, 0.985, 0.094)) - 0.006), 0.004);
  d = smin(d, ell(p, vec3(0.0, 0.93, 0.0), vec3(0.133, 0.1, 0.092)), 0.06);
  d = smin(d, ell(q, vec3(0.06, 0.9, -0.05), vec3(0.065, 0.075, 0.055)), 0.04);               // glutes
  // The arms: shoulder, upper arm with the biceps, forearm, hand.
  d = smin(d, ell(q, vec3(0.19, 1.405, 0.0), vec3(0.062, 0.065, 0.06)), 0.04);
  d = smin(d, cap(q, vec3(0.2, 1.38, 0.0), vec3(0.235, 1.1, -0.01), 0.042), 0.03);
  d = smin(d, ell(q, vec3(0.215, 1.24, 0.025), vec3(0.035, 0.07, 0.035)), 0.02);
  d = smin(d, cap(q, vec3(0.235, 1.1, -0.01), vec3(0.26, 0.86, 0.02), 0.03), 0.02);
  d = smin(d, ell(q, vec3(0.243, 1.03, 0.0), vec3(0.036, 0.07, 0.034)), 0.02);
  d = smin(d, ell(q, vec3(0.265, 0.79, 0.025), vec3(0.022, 0.055, 0.035)), 0.02);
  // The legs: thigh, knee, calf, foot.
  d = smin(d, cap(q, vec3(0.08, 0.9, 0.0), vec3(0.1, 0.5, 0.0), 0.066), 0.05);
  d = smin(d, ell(q, vec3(0.1, 0.68, 0.03), vec3(0.07, 0.15, 0.065)), 0.04);
  d = smin(d, ell(q, vec3(0.1, 0.5, 0.045), vec3(0.025, 0.03, 0.015)), 0.02);                 // kneecaps
  d = smin(d, cap(q, vec3(0.1, 0.48, 0.0), vec3(0.1, 0.1, -0.01), 0.042), 0.03);
  d = smin(d, ell(q, vec3(0.1, 0.36, -0.025), vec3(0.05, 0.1, 0.05)), 0.03);
  d = smin(d, cap(q, vec3(0.1, 0.045, -0.02), vec3(0.11, 0.03, 0.11), 0.032), 0.02);
  return d;
}

// Two halves with soft folds, and the small part at the back.
float brain(vec3 p) {
  vec3 q = p - vec3(0.0, 1.65, -0.005);
  float d = ell(vec3(abs(q.x), q.y, q.z), vec3(0.031, 0.0, 0.0), vec3(0.038, 0.046, 0.068));
  d = smax(d, -ell(q, vec3(0.0, 0.01, 0.0), vec3(0.0025, 0.05, 0.08)), 0.004);
  d = smin(d, ell(q, vec3(0.0, -0.045, -0.045), vec3(0.042, 0.022, 0.028)), 0.01);
  return d + 0.0032 * sin(p.x * 170.0) * sin(p.y * 150.0 + p.z * 90.0) * sin(p.z * 160.0);
}

float dome(vec3 p) { return abs(length(p - vec3(0.0, 1.625, 0.0)) - 0.16) - 0.001; }

// A grid of lines cut into the skin, the same in all three directions, so it wraps round every shape.
// pix is the size of one screen pixel at that distance, so the lines stay sharp near and far.
const float CELL = 0.045;
float gridAt(vec3 p, vec3 n, float pix) {
  vec3 d = (0.5 - abs(fract(p / CELL) - 0.5)) * CELL;     // distance to the nearest line on each axis
  vec3 l = 1.0 - smoothstep(vec3(pix * 0.25), vec3(pix * 1.0), d);
  vec3 an = abs(n); an /= an.x + an.y + an.z;
  return max(l.y, l.z) * an.x + max(l.x, l.z) * an.y + max(l.x, l.y) * an.z;
}

vec3 normalOf(vec3 p, int which) {
  vec2 e = vec2(0.0008, -0.0008);
  if (which == 0) return normalize(e.xyy * body(p + e.xyy) + e.yyx * body(p + e.yyx) + e.yxy * body(p + e.yxy) + e.xxx * body(p + e.xxx));
  return normalize(e.xyy * brain(p + e.xyy) + e.yyx * brain(p + e.yyx) + e.yxy * brain(p + e.yxy) + e.xxx * brain(p + e.xxx));
}

// Where a ray enters a sphere, or -1.
float enter(vec3 ro, vec3 rd, vec3 c, float r) {
  vec3 oc = ro - c; float b = dot(oc, rd); float h = b * b - dot(oc, oc) + r * r;
  return h < 0.0 ? -1.0 : max(-b - sqrt(h), 0.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy / uSize) * 2.0 - 1.0;
  uv.x *= uSize.x / uSize.y;
  vec3 rd = normalize(uFwd * uFocal + uv.x * uRight + uv.y * uUp);
  vec3 ro = uEye;
  vec3 light = normalize(vec3(-0.4, 0.6, 0.7));
  float keep = 1.0;   // how much of the background still shows

  // The glass dome over the head, only in the mind view.
  if (uMind > 0.01) {
    float t = enter(ro, rd, vec3(0.0, 1.625, 0.0), 0.165);
    if (t >= 0.0) {
      for (int i = 0; i < 24; i++) {
        float d = dome(ro + rd * t);
        if (d < 0.0005) { vec3 n = normalize(ro + rd * t - vec3(0.0, 1.625, 0.0)); float f = 1.0 - abs(dot(n, rd));
          keep *= 1.0 - uMind * 0.28 * f * f * f * f; break; }
        t += d;
      }
    }
  }

  // The body: its front surface, then where the ray leaves it again, both see-through.
  float t0 = enter(ro, rd, vec3(0.0, 0.9, 0.0), 1.0);
  float hitBody = -1.0;
  if (t0 >= 0.0) {
    float t = t0;
    for (int i = 0; i < 90; i++) {
      float d = body(ro + rd * t);
      if (d < 0.0004) { hitBody = t; break; }
      t += d; if (t > t0 + 2.2) break;
    }
  }
  if (hitBody > 0.0) {
    vec3 p = ro + rd * hitBody; vec3 n = normalOf(p, 0);
    float f = 1.0 - abs(dot(n, rd));
    float headZone = smoothstep(1.47, 1.53, p.y);
    float shade = 0.012 + 0.035 * max(dot(n, light), 0.0) + uGlow * mix(0.6, 0.22, headZone) * f * f * f;
    // The cut lines: the groove itself, and a thin light edge on one side so it reads as pressed in.
    float pix = hitBody * 2.0 / (uFocal * uSize.y) / max(abs(dot(n, rd)), 0.35);
    float groove = gridAt(p, n, pix);
    float edge = max(gridAt(p + light * CELL * 0.08, n, pix) - groove, 0.0);
    // The pulse: a soft band that rises from the feet to the head every few seconds.
    float wave = exp(-pow((p.y - (mod(uTime * 0.55, 2.6) - 0.3)) / 0.09, 2.0));
    // The head has no lines, like a smooth mannequin, and the light is a little stronger, so the face reads clearly.
    float onHead = smoothstep(1.47, 1.53, p.y);
    shade += (groove * 0.14 + edge * 0.07) * mix(1.0, 0.0, onHead) * (0.75 + 0.25 * uGlow) * (1.0 + 2.2 * wave) + wave * 0.04;
    shade += onHead * 0.09 * max(dot(n, light), 0.0);
    // Body and mind are kept apart: in the mind view everything below the neck fades away.
    float alone = mix(1.0, smoothstep(1.36, 1.47, p.y), uMind);
    keep *= 1.0 - clamp(shade, 0.0, 0.9) * mix(0.7, 1.0, smoothstep(0.0, 1.8, p.y)) * alone;

    // The brain, inside the head. It only shows in the mind view, so the face stays clean in the body view.
    float tb = enter(ro, rd, vec3(0.0, 1.64, -0.01), 0.1);
    if (tb >= 0.0 && uMind > 0.01) {
      for (int i = 0; i < 60; i++) {
        float d = brain(ro + rd * tb);
        if (d < 0.0004) { vec3 bp = ro + rd * tb; vec3 bn = normalOf(bp, 1); float bf = 1.0 - abs(dot(bn, rd));
          float b = 0.08 + 0.14 * max(dot(bn, light), 0.0) + 0.4 * pow(bf, 1.5);
          keep *= 1.0 - b * uMind; break; }
        tb += d * 0.7; if (tb > 3.0 + hitBody) break;
      }
    }

    // The back of the body, seen through the front.
    float t = hitBody + 0.004;
    for (int i = 0; i < 40; i++) {
      float d = -body(ro + rd * t);
      if (d < 0.0004) { vec3 bn = normalOf(ro + rd * t, 0); float bf = 1.0 - abs(dot(bn, rd)); keep *= 1.0 - uGlow * 0.18 * bf * bf * bf * (1.0 - 0.85 * smoothstep(1.47, 1.53, (ro + rd * t).y)) * mix(1.0, smoothstep(1.36, 1.47, (ro + rd * t).y), uMind); break; }
      t += max(d, 0.002);
    }
  }
  float a = 1.0 - keep;
  gl_FragColor = vec4(uInk * a, a);
}`;

// ---------- Running it ----------

let active = null;

// Called after every redraw. Starts the figure on a new canvas and stops the one that was replaced.
export function mountFigure(root) {
  const canvas = root.querySelector('.fig-canvas');
  if (active && active.canvas === canvas) return;
  active?.stop();
  active = canvas ? start(canvas) : null;
}

function start(canvas) {
  const fig = canvas.parentElement, box = canvas.closest('.status-window');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  const program = gl && build(gl);
  if (!program) { fig.classList.add('fig-off'); return { canvas, stop() {} }; }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const where = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(where);
  gl.vertexAttribPointer(where, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uSize', 'uEye', 'uFwd', 'uRight', 'uUp', 'uInk', 'uFocal', 'uMind', 'uGlow', 'uTime'].map((n) => [n, gl.getUniformLocation(program, n)]));

  const pins = [...fig.querySelectorAll('.fig-pin')];
  const svg = fig.querySelector('.fig-lines');
  const leads = Object.fromEntries([...svg.querySelectorAll('g')].map((g) => [g.dataset.id, g]));
  let figHeight = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const isMind = () => box?.classList.contains('mind') ?? false;
  let t = isMind() ? 1 : 0, from = t, goal = t, began = 0, frame = 0, ink = [1, 1, 1], seen = true, raf = 0;
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
  watch.observe(fig);

  const draw = (now) => {
    raf = requestAnimationFrame(draw);
    if (!canvas.isConnected) { stop(); return; }
    const want = isMind() ? 1 : 0;
    if (want !== goal) { from = t; goal = want; began = now; }
    const length = still.matches ? 0 : MOVE_MS * Math.abs(goal - from);
    t = length ? mix(from, goal, ease(Math.min((now - began) / length, 1))) : goal;
    if (!seen || document.hidden) return;

    // The figure's height: the screen's height for the head, and taller for the body, so the body is drawn
    // at a third of the head's zoom. On a narrow screen the body is kept narrow enough to fit across.
    const screenH = Math.min(Math.max(innerHeight * 0.88, 520), 1300);
    const headNear = Math.max(MIND_VIEW.dist, 0.45 / (fig.clientWidth / screenH));
    const bodyH = Math.min(screenH * BODY_VIEW.dist / headNear * BODY_SCALE, fig.clientWidth * 2.5);
    const wantH = Math.round(mix(Math.max(bodyH, screenH), screenH, t));
    if (wantH !== figHeight) { figHeight = wantH; fig.style.height = wantH + 'px'; }

    if (frame++ % 30 === 0) ink = (getComputedStyle(box ?? fig).color.match(/[\d.]+/g) ?? [255, 255, 255]).slice(0, 3).map((v) => v / 255);
    const area = Math.max(canvas.clientWidth * canvas.clientHeight, 1);
    const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.3e6 / area));
    const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const seconds = now / 1000, aspect = w / h || 1;
    const cam = cameraAt(t, seconds, still.matches, aspect);

    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.uSize, w, h);
    gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uFwd, cam.fwd); gl.uniform3fv(u.uRight, cam.right); gl.uniform3fv(u.uUp, cam.up);
    gl.uniform3fv(u.uInk, ink);
    gl.uniform1f(u.uFocal, FOCAL);
    gl.uniform1f(u.uMind, Math.max(0, (t - 0.5) * 2));
    gl.uniform1f(u.uGlow, still.matches ? 0.9 : 0.8 + 0.2 * Math.sin(seconds * 1.9));
    gl.uniform1f(u.uTime, still.matches ? 1.5 : seconds % 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // The labels: a dot on the model, a line out to the side, and the label in a column there.
    // Body labels fade early on the way up, mind labels near the end.
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${cw} ${ch}`);
    const edge = Math.min(Math.max(cw * 0.2, 110), cw * 0.32);
    for (const area of ['body', 'mind']) {
      const show = area === 'mind' ? Math.min(Math.max((t - 0.75) / 0.25, 0), 1) : Math.min(Math.max(1 - t / 0.3, 0), 1);
      const mine = pins.filter((el) => el.dataset.area === area);
      const points = mine.map((el) => { const [x, y] = project(cam, ANCHORS[el.dataset.id] ?? [0, 1, 0], aspect); return { id: el.dataset.id, x: x * cw, y: y * ch }; });
      const places = placeLabels(points, cw, ch, area === 'mind' ? 64 : 48);
      for (const el of mine) {
        const p = points.find((q) => q.id === el.dataset.id), at = places[p.id], g = leads[p.id];
        const lx = at.side === 'L' ? edge : cw - edge, bend = at.side === 'L' ? lx + 26 : lx - 26;
        el.dataset.side = at.side;
        el.style.left = `${lx}px`;
        el.style.top = `${at.y}px`;
        el.style.opacity = g.style.opacity = show.toFixed(2);
        el.style.visibility = g.style.visibility = show > 0 ? 'visible' : 'hidden';
        g.querySelector('polyline').setAttribute('points', `${p.x.toFixed(1)},${p.y.toFixed(1)} ${bend},${at.y} ${lx},${at.y}`);
        for (const c of g.querySelectorAll('circle')) { c.setAttribute('cx', p.x.toFixed(1)); c.setAttribute('cy', p.y.toFixed(1)); }
      }
    }
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  raf = requestAnimationFrame(draw);
  return { canvas, stop };
}

function build(gl) {
  const part = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (console.warn(gl.getShaderInfoLog(s)), null);
  };
  const v = part(gl.VERTEX_SHADER, VERTEX), f = part(gl.FRAGMENT_SHADER, FRAGMENT);
  if (!v || !f) return null;
  const p = gl.createProgram();
  gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p);
  return p;
}
