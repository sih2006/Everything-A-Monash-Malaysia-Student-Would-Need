// Runs a mind test in a dialog over the page: questions, quizzes, a list and two short games.
// It works outside the app's redraws, so a running test is never wiped. At the end it shows the score and
// saves it only when you press Save.
import { esc } from '../format.js';

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const pick = (list, n) => shuffle(list).slice(0, n);
const pct = (right, of) => Math.round((right / of) * 100);

export function runTest(test, guide, save) {
  const dialog = document.createElement('dialog');
  dialog.className = 'test-dialog';
  dialog.setAttribute('aria-labelledby', 'test-title');
  document.body.append(dialog);
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.add(t); return t; };
  let keys = null;
  const close = () => { for (const t of timers) { clearTimeout(t); clearInterval(t); } if (keys) document.removeEventListener('keydown', keys); dialog.close(); dialog.remove(); };
  dialog.addEventListener('close', () => { if (dialog.isConnected) close(); });
  const show = (html) => { dialog.innerHTML = `<button type="button" class="test-close link" data-x aria-label="Close the test">Close</button>${html}`; dialog.querySelector('[data-x]').onclick = close; };
  const onKey = (fn) => { if (keys) document.removeEventListener('keydown', keys); keys = fn; if (keys) document.addEventListener('keydown', keys); };

  function finish(value, text, extra = '') {
    onKey(null);
    show(`<h2 id="test-title">${esc(test.name)}</h2><p class="test-score">${value}<small> ${esc(test.unit)}</small></p>
      <p>${esc(text)}</p>${extra}
      <div class="test-actions"><button type="button" class="btn primary" data-save>Save result</button><button type="button" class="btn quiet" data-skip>Do not save</button></div>`);
    dialog.querySelector('[data-save]').onclick = async () => { close(); await save(value); };
    dialog.querySelector('[data-skip]').onclick = close;
  }

  // Questions one at a time, each with its own buttons. `items` are {prompt, options: [labels], value(i)}.
  function questions(items, done, { seconds = null } = {}) {
    let i = 0, total = 0, over = false;
    const ends = seconds ? Date.now() + seconds * 1000 : null;
    const step = () => {
      if (over) return;
      if (i >= items.length || (ends && Date.now() >= ends)) { over = true; return done(total, i); }
      const q = items[i];
      show(`<p class="test-progress">${i + 1} of ${items.length}${ends ? ` · <span data-clock></span>` : ''}</p>
        <h2 id="test-title" class="test-q">${esc(q.prompt)}</h2>
        <div class="test-options">${q.options.map((o, k) => `<button type="button" class="btn test-option" data-k="${k}">${esc(o)}</button>`).join('')}</div>`);
      dialog.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { total += q.value(Number(b.dataset.k)); i += 1; step(); }; });
      dialog.querySelector('[data-k]')?.focus();
    };
    if (ends) every(() => { const c = dialog.querySelector('[data-clock]'); const left = Math.max(0, Math.ceil((ends - Date.now()) / 1000)); if (c) c.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`; if (left === 0) step(); }, 250);
    step();
  }
  const quiz = (pool, n, seconds) => questions(pick(pool, n).map((q) => {
    const options = shuffle(q.options.map((text, k) => ({ text, right: k === 0 })));
    return { prompt: q.prompt, options: options.map((o) => o.text), value: (k) => (options[k].right ? 1 : 0) };
  }), (right) => finish(pct(right, Math.min(n, pool.length)), `${right} of ${Math.min(n, pool.length)} right.`), { seconds });

  const C = guide.content;
  const RUN = {
    vocab: () => quiz(C.VOCAB, 15),
    logic: () => quiz(C.LOGIC, 10, 360),
    // Which cue belongs to which technique. The wrong options are real cues from other techniques.
    cues: () => {
      const known = guide.techniques.filter((t) => t.cues.length);
      const pool = pick(known, 10).map((t) => {
        const others = shuffle(known.filter((o) => o.id !== t.id).flatMap((o) => o.cues).filter((c) => !t.cues.includes(c)));
        return { prompt: `Which of these is a cue for ${t.name.toLowerCase()}?`, options: [pick(t.cues, 1)[0], ...others.slice(0, 3)] };
      });
      quiz(pool, pool.length);
    },
    routine: () => questions(C.ROUTINE.map((q) => ({ prompt: q.prompt, options: C.DAY_BANDS, value: (k) => (q.good === 'high' ? k : 4 - k) })),
      (total) => finish(pct(total, C.ROUTINE.length * 4), 'Counted from what you did, not from how you see yourself.')),
    choices: () => questions(C.CHOICES.map((c) => {
      const flip = Math.random() < 0.5;
      const options = [`RM ${c.now} today`, `RM ${c.later} in ${c.wait}`];
      return { prompt: 'Which would you take?', options: flip ? options.reverse() : options, value: (k) => ((k === (flip ? 0 : 1)) === c.laterIsBetter ? 1 : 0) };
    }), (right) => finish(pct(right, C.CHOICES.length), `${right} of ${C.CHOICES.length} sensible choices.`,
      '<p class="note">How it is scored: waiting is the sensible pick when it pays clearly more than a savings account would (about 3% a year). When it pays almost nothing extra, taking it now is. Always waiting scores about half.</p>')),
    who5: () => questions(C.WHO5.map((prompt) => ({ prompt: `Over the last two weeks: ${prompt}`, options: [...C.WHO5_SCALE].reverse(), value: (k) => 5 - k })),
      (total) => {
        const score = total * 4;
        finish(score, 'Out of 100. This stat has no target: it is here to notice how you are.',
          score < 50 ? '<p class="note test-care">A score under 50 can mean a hard stretch. Talking to someone helps, and it is not only for a crisis: Monash University Malaysia has a free, private counselling service for students.</p>' : '');
      }),
    uses: () => {
      const object = pick(C.USES_OBJECTS, 1)[0];
      const ends = Date.now() + 120000;
      show(`<p class="test-progress"><span data-clock>2:00 left</span></p><h2 id="test-title" class="test-q">How many different uses can you think of for ${esc(object)}?</h2>
        <label class="field"><span>One use per line</span><textarea rows="9" data-uses></textarea></label>
        <div class="test-actions"><button type="button" class="btn primary" data-done>Done</button></div>`);
      const box = dialog.querySelector('[data-uses]');
      box.focus();
      const end = () => {
        const ideas = new Set(box.value.split('\n').map((l) => l.trim().toLowerCase()).filter((l) => l.length >= 3));
        finish(ideas.size, `${ideas.size} different uses for ${object}. Only you know how different they really are; be honest with yourself.`);
      };
      dialog.querySelector('[data-done]').onclick = end;
      const tick = every(() => { const left = Math.max(0, Math.ceil((ends - Date.now()) / 1000)); dialog.querySelector('[data-clock]').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`; if (!left) { clearInterval(tick); end(); } }, 250);
    },
    // Hold back: tap for every shape except the star. 40 to tap, 15 to hold back on.
    gonogo: () => {
      const shapes = { circle: '<circle cx="50" cy="50" r="38"/>', square: '<rect x="14" y="14" width="72" height="72" rx="6"/>', triangle: '<path d="M50 10 L90 86 L10 86 Z"/>',
        star: '<path d="M50 6 L61 38 L95 38 L67 58 L78 92 L50 72 L22 92 L33 58 L5 38 L39 38 Z"/>' };
      const trials = shuffle([...Array(40)].map(() => pick(['circle', 'square', 'triangle'], 1)[0]).concat(Array(15).fill('star')));
      let n = -1, hits = 0, slips = 0, live = false, pressed = false;
      show(`<h2 id="test-title">Tap for every shape except the star</h2><p class="note">Space, Enter or tap the box. Hold back on stars.</p>
        <button type="button" class="test-arena" data-arena aria-label="Tap here"><svg viewBox="0 0 100 100" aria-hidden="true" data-shape></svg></button>
        <p class="test-progress" data-left></p>`);
      const svg = dialog.querySelector('[data-shape]');
      const press = () => { if (!live || pressed) return; pressed = true; if (trials[n] === 'star') slips += 1; else hits += 1; svg.classList.add('hit'); };
      dialog.querySelector('[data-arena]').onclick = press;
      onKey((e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } });
      const next = () => {
        n += 1;
        if (n >= trials.length) return finish(Math.max(0, pct(hits - 2 * slips, 40)), `${hits} of 40 tapped in time, ${slips} of 15 stars tapped. Each star tapped costs two.`);
        pressed = false; live = true;
        svg.classList.remove('hit');
        svg.innerHTML = shapes[trials[n]];
        dialog.querySelector('[data-left]').textContent = `${trials.length - n} to go`;
        later(() => { live = false; svg.innerHTML = ''; later(next, 350 + Math.random() * 300); }, 550);
      };
      later(next, 1200);
    },
    // Ink, not word: press the colour of the ink. One minute.
    stroop: () => {
      const COLOURS = [['Red', '#e5484d'], ['Blue', '#3e8ef7'], ['Green', '#30a46c'], ['Yellow', '#f5d90a']];
      let right = 0, wrong = 0, ink = 0;
      const ends = Date.now() + 60000;
      show(`<p class="test-progress"><span data-clock>1:00 left</span></p><h2 id="test-title">Press the colour of the ink, not the word</h2>
        <p class="test-word" data-word aria-live="off"></p>
        <div class="test-options four">${COLOURS.map(([name], k) => `<button type="button" class="btn test-option" data-k="${k}">${k + 1}. ${name}</button>`).join('')}</div>`);
      const word = dialog.querySelector('[data-word]');
      const next = () => {
        const w = Math.floor(Math.random() * 4);
        ink = Math.random() < 0.25 ? w : (w + 1 + Math.floor(Math.random() * 3)) % 4;   // mostly a different ink
        word.textContent = COLOURS[w][0].toUpperCase();
        word.style.color = COLOURS[ink][1];
      };
      const answer = (k) => { if (Date.now() >= ends) return; if (k === ink) right += 1; else wrong += 1; next(); };
      dialog.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => answer(Number(b.dataset.k)); });
      onKey((e) => { if (['1', '2', '3', '4'].includes(e.key)) answer(Number(e.key) - 1); });
      next();
      const tick = every(() => {
        const left = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
        dialog.querySelector('[data-clock]').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`;
        if (!left) { clearInterval(tick); finish(Math.max(0, right - wrong), `${right} right, ${wrong} wrong. Each wrong one takes one off.`); }
      }, 250);
    }
  };

  // The start screen: what the test is, how long it takes.
  show(`<h2 id="test-title">${esc(test.name)}</h2><p>${esc(test.about ?? '')}</p>
    ${test.minutes ? `<p class="note">About ${test.minutes} ${test.minutes === 1 ? 'minute' : 'minutes'}. Somewhere quiet, without help.</p>` : ''}
    <div class="test-actions"><button type="button" class="btn primary" data-go>Start</button></div>`);
  dialog.querySelector('[data-go]').onclick = () => RUN[test.id]();
  dialog.showModal();
  dialog.querySelector('[data-go]').focus();
}
