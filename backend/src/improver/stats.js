// The improver's stat sheet: ratings from 1 to 99, set at a stat check every CHECK_EVERY days, each made from
// its tests and from parts of daily life read from the tracker. Pure functions, so they are tested without a database.
import {
  CHECK_EVERY, CHECK_GRACE, HABIT_ANCHORS, HABIT_WINDOW, LEARNED_ANCHORS, PUSH, RATING_MAX, RATING_MIN, SIGNALS, STATS,
  TEST_WEIGHT, TESTS, TITLES, WAM_ANCHORS
} from './statsData.js';

const toUtc = (day) => new Date(day + 'T00:00:00Z');
const addDays = (day, n) => new Date(toUtc(day).getTime() + n * 864e5).toISOString().slice(0, 10);
const daysFrom = (a, b) => Math.round((toUtc(b) - toUtc(a)) / 864e5);
const earlier = (a, b) => (a < b ? a : b);

// The result a rating stands for, on the straight line between the two nearest anchors.
export function resultAt(test, rating) {
  const a = test.anchors;
  const r = Math.max(a[0][0], Math.min(a.at(-1)[0], rating));
  const i = Math.max(1, a.findIndex(([x]) => x >= r));
  const [r0, v0] = a[i - 1], [r1, v1] = a[i];
  return v0 + (v1 - v0) * (r - r0) / (r1 - r0);
}

// The highest rating whose result has been reached (1 at least).
export function ratingFor(test, value) {
  let best = RATING_MIN;
  for (let r = RATING_MIN; r <= RATING_MAX; r += 1) {
    const need = resultAt(test, r);
    if (test.lower ? value <= need : value >= need) best = r;
  }
  return best;
}
export const habitRating = (days) => ratingFor({ anchors: HABIT_ANCHORS }, days);

// Results as people say them: whole reps, seconds to the next 5, kg to the next 0.5, times rounded down.
export function roundResult(test, value) {
  if (test.lower) return Math.floor(value);
  if (test.unit === 'seconds') return Math.ceil(value / 5) * 5;
  if (test.unit === 'kg') return Math.ceil(value * 2) / 2;
  return Math.ceil(value);
}
export const secondsText = (s) => (s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
export function canText(test, value) {
  const v = test.unit === 'seconds' ? secondsText(value) : test.unit === 'kg' ? `${value} kg`
    : test.unit === 'cm' ? (value >= 0 ? `${value} cm past your toes` : `to ${-value} cm short of your toes`) : String(value);
  return test.can.replace('{v}', v);
}

// Which days a part of daily life was done, from the tracker. Each returns null when that part is not in use,
// so an empty screen never pulls a stat down.
function signalDays(life, ticksOn, hasTicks) {
  const food = life.food ?? { targets: {}, days: [] };
  const health = life.health ?? { targets: {}, days: [] };
  const foodBy = new Map(food.days.map((d) => [d.date, d]));
  const healthBy = new Map(health.days.map((d) => [d.day, d]));
  const workouts = new Set(life.workouts ?? []);
  const spend = life.spending ?? null;
  const cut = new Set(spend?.days ?? []);
  const kcal = food.targets?.kcal ?? 0, protein = food.targets?.protein ?? 0;
  const tick = (id) => (hasTicks ? (d) => (ticksOn(d)[id] ?? 0) > 0 : null);
  return {
    'tick:main': tick('main'), 'tick:abs': tick('abs'), 'tick:flex': tick('flex'), 'tick:recovery': tick('recovery'),
    'tick:task': tick('task'), 'tick:study': tick('study'), 'tick:urge': tick('urge'), 'tick:breathe': tick('breathe'), 'tick:sleep': tick('sleep'), 'tick:meditate': tick('meditate'),
    protein: protein > 0 && food.days.length ? (d) => (foodBy.get(d)?.protein ?? 0) >= protein : null,
    diet: kcal > 0 && food.days.length ? (d) => foodBy.has(d) && Math.abs(foodBy.get(d).kcal - kcal) <= kcal * 0.1 : null,
    foodLog: food.days.length ? (d) => foodBy.has(d) : null,
    sleep: health.days.some((d) => d.sleepMinutes) ? (d) => { const m = healthBy.get(d)?.sleepMinutes; return m >= 420 && m <= 600; } : null,
    water: health.days.some((d) => d.waterMl) ? (d) => (healthBy.get(d)?.waterMl ?? 0) >= (health.targets?.waterMl || 2000) : null,
    steps: health.days.some((d) => d.steps) ? (d) => (healthBy.get(d)?.steps ?? 0) >= (health.targets?.steps || 8000) : null,
    workout: workouts.size ? (d) => workouts.has(d) : null,
    noImpulse: spend?.from ? (d) => d >= spend.from && d <= spend.to && !cut.has(d) : null
  };
}

// The whole sheet. `ticksOn(day)` gives that day's plan ticks; `tests` are {id, date, test, value};
// `life` is what the tracker knows (see api.js, lifeFor); `learned` is how many technique guides are marked learned.
export function statSheet({ day, start = null, ticksOn = () => ({}), hasTicks = false, tests = [], pastBest = {}, life = {}, learned = 0 }) {
  const checkDays = [];
  if (start) for (let d = start; d <= day; d = addDays(d, CHECK_EVERY)) checkDays.push(d);
  const lastCheck = checkDays.at(-1) ?? null;
  const prevCheck = checkDays.at(-2) ?? null;
  const nextCheck = !start ? null : lastCheck ? addDays(lastCheck, CHECK_EVERY) : start;
  const sorted = tests.filter((t) => t.date <= day).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const days = signalDays(life, ticksOn, hasTicks);

  // A part of daily life at day `at`: its rating and a short line about it.
  function signalAt(id, at) {
    if (id === 'wam') return life.wam == null ? null : { id, label: SIGNALS[id], rating: ratingFor({ anchors: WAM_ANCHORS }, life.wam), detail: `WAM ${Math.round(life.wam * 10) / 10}` };
    if (id === 'learned') return { id, label: SIGNALS[id], rating: ratingFor({ anchors: LEARNED_ANCHORS }, learned), detail: `${learned} learned` };
    const did = days[id];
    if (!did) return null;
    let count = 0;
    for (let i = 1; i <= HABIT_WINDOW; i += 1) { const d = addDays(at, -i); if (d <= day && did(d)) count += 1; }
    return { id, label: SIGNALS[id], rating: habitRating(count), detail: `${count} ${count === 1 ? 'day' : 'days'} in the last year` };
  }

  // The ratings at day `at`. A test counts with its best result in the CHECK_EVERY days up to `at` (plus the
  // grace days, never past today); with none, its last result before that.
  function rateAt(at) {
    const until = earlier(addDays(at, CHECK_GRACE), day);
    const from = addDays(at, -CHECK_EVERY + 1);
    return STATS.map((s) => {
      const tests = TESTS.filter((t) => t.stat === s.id).map((test) => {
        const mine = sorted.filter((t) => t.test === test.id && t.date <= until);
        const recent = mine.filter((t) => t.date >= from);
        const value = recent.length ? recent.map((t) => t.value).reduce((a, b) => (test.lower ? Math.min(a, b) : Math.max(a, b)))
          : mine.length ? mine.at(-1).value : null;
        return value === null ? null : { id: test.id, label: test.name, value, unit: test.unit, rating: ratingFor(test, value), weight: test.weight ?? TEST_WEIGHT, test: true };
      }).filter(Boolean);
      const signals = s.signals.map((id) => signalAt(id, at)).filter(Boolean).map((x) => ({ ...x, weight: 1, test: false }));
      const parts = [...tests, ...signals];
      const weight = parts.reduce((sum, p) => sum + p.weight, 0);
      // A stat is rated once one of its tests is done; daily life then moves it up or down.
      const rating = tests.length ? Math.max(RATING_MIN, Math.round(parts.reduce((sum, p) => sum + p.rating * p.weight, 0) / weight)) : null;
      return { rating, parts, tests };
    });
  }

  const shown = rateAt(lastCheck ?? day);
  const before = prevCheck ? rateAt(prevCheck) : null;
  const live = lastCheck && lastCheck !== day ? rateAt(day) : null;
  const bodyTests = shown.filter((r, i) => STATS[i].area === 'body').flatMap((r) => r.tests);
  const typical = bodyTests.length ? Math.round(bodyTests.reduce((sum, t) => sum + t.rating, 0) / bodyTests.length) : RATING_MIN;

  const stats = STATS.map((s, i) => {
    const r = shown[i];
    const testsFor = TESTS.filter((t) => t.stat === s.id);
    // Body stats say what you should manage at your best: the result of a test rating PUSH above yours, and
    // always more than you did. A body stat with no test yet takes its aim from your other body tests.
    const aims = s.area !== 'body' ? [] : (r.tests.length ? r.tests : testsFor.filter((t) => !t.needs).map((t) => ({ id: t.id, value: null, rating: typical })))
      .map((x) => {
        const test = TESTS.find((t) => t.id === x.id);
        let value = roundResult(test, resultAt(test, Math.min(RATING_MAX, x.rating + PUSH)));
        if (x.value !== null && !test.lower && value <= x.value) value = x.value + 1;
        if (x.value !== null && test.lower && value >= x.value) value = x.value - 1;
        return { id: test.id, value, text: canText(test, value) };
      });
    return {
      id: s.id, area: s.area, name: s.name, why: s.why, rating: r.rating, measured: r.rating !== null, parts: r.parts,
      change: before && before[i].rating !== null && r.rating !== null ? r.rating - before[i].rating : null,
      now: live ? live[i].rating : null,
      aims,
      tests: testsFor.map((t) => ({ id: t.id, name: t.name, unit: t.unit, kind: t.kind, needs: t.needs ?? [],
        pastBest: pastBest[t.id] ?? null, pastRating: pastBest[t.id] === undefined ? null : ratingFor(t, pastBest[t.id]) })),
      how: `Tests: ${testsFor.map((t) => `${t.name.toLowerCase()}${t.needs ? ' (gym)' : ''}${(t.weight ?? TEST_WEIGHT) !== TEST_WEIGHT ? `, counts ${t.weight}` : ''}`).join('; ')}.`
        + (s.signals.length ? ` Daily life: ${s.signals.map((id) => SIGNALS[id].toLowerCase()).join('; ')}.` : '')
    };
  });

  const rated = stats.filter((s) => s.rating !== null);
  const level = rated.length ? Math.max(RATING_MIN, Math.round(rated.reduce((sum, s) => sum + s.rating, 0) / rated.length)) : RATING_MIN;
  const titleIndex = TITLES.findLastIndex(([from]) => level >= from);
  const nextTitle = TITLES[titleIndex + 1] ?? null;
  return {
    stats, level, title: TITLES[titleIndex][1], rated: rated.length,
    nextTitle: nextTitle && { level: nextTitle[0], title: nextTitle[1], away: nextTitle[0] - level },
    levelPercent: nextTitle ? (level - TITLES[titleIndex][0]) / (nextTitle[0] - TITLES[titleIndex][0]) * 100 : 100,
    check: {
      last: lastCheck, next: nextCheck, every: CHECK_EVERY, grace: CHECK_GRACE,
      today: lastCheck === day || nextCheck === day,
      inDays: nextCheck ? daysFrom(day, nextCheck) : null,
      provisional: lastCheck === null, number: checkDays.length
    }
  };
}

// The check day marks for a week strip.
export const isCheckDay = (start, d) => Boolean(start) && d >= start && daysFrom(start, d) % CHECK_EVERY === 0;
