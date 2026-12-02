// The Health screen's tabs and the text for the training plan, the techniques and the stats.
// Pure functions, so they are tested without a browser.

export const HEALTH_TABS = [['tracker', 'Tracker'], ['physical', 'Physical'], ['mental', 'Mental'], ['stats', 'Stats']];
export const SUB_TABS = {
  physical: [['plan', 'Plan'], ['techniques', 'Techniques'], ['gear', 'Equipment'], ['log', 'Log']],
  mental: [['plan', 'Plan'], ['techniques', 'Techniques']]
};
export const isHealthTab = (tab) => HEALTH_TABS.some(([id]) => id === tab);
export const isSubTab = (tab, sub) => (SUB_TABS[tab] ?? []).some(([id]) => id === sub);

const DAY_NAMES = { legs: 'Legs day', upper: 'Upper body day', stamina: 'Stamina day', light: 'Light day' };
export const sessionName = (session) => DAY_NAMES[session] ?? session;

// One line that says where you are in the plan.
export function planLine(f) {
  const p = f.plan;
  const today = sessionName(p.session);
  if (p.state === 'not set') return { title: 'No start day yet', text: `Today would be a ${today.toLowerCase()}. Set your start day on Physical, Plan.`, tone: '' };
  if (p.state === 'before') return { title: `Starts in ${p.daysToStart} ${p.daysToStart === 1 ? 'day' : 'days'}`, text: `Use the days before to recover: train what is not sore. Today would be a ${today.toLowerCase()}.`, tone: '' };
  if (p.state === 'after') return { title: 'The four weeks are done', text: 'Do the tests again on Stats and compare. Then set a new start day for the next month.', tone: 'good' };
  return { title: `Day ${p.dayNumber} of ${f.progress.of} · Week ${p.week}`, text: `Today: ${today.toLowerCase()}. ${f.progress.done} ${f.progress.done === 1 ? 'day' : 'days'} trained so far.`, tone: '' };
}

// The streak in words, with "never miss twice" when yesterday was missed.
export function streakLine(f) {
  if (f.missedYesterday) return { text: 'Yesterday was missed. Never miss twice: even the warm-up and one round counts today.', tone: 'warn' };
  if (f.streak === 0) return { text: 'Do today’s main session to start a streak.', tone: '' };
  return { text: `${f.streak} ${f.streak === 1 ? 'day' : 'days'} in a row.`, tone: 'good' };
}

// The techniques of one area, in their groups, each with the equipment you do not have yet.
// Each also says where it is used in the plan, so the guide and the plan point at each other.
export function techniqueGroups(guide, area, gear = []) {
  const usedIn = new Map();
  const note = (id, where) => usedIn.set(id, [...new Set([...(usedIn.get(id) ?? []), where])]);
  for (const s of Object.values(guide.sessions)) for (const item of s.items) note(item.technique, s.name);
  for (const item of guide.abs.items) note(item.technique, guide.abs.name);
  for (const item of guide.flexibility.items) note(item.technique, guide.flexibility.name);
  for (const c of guide.checks) if (c.technique) note(c.technique, 'Daily check list');
  return (guide.groups[area] ?? []).map((group) => ({
    group,
    techniques: guide.techniques.filter((t) => t.area === area && t.group === group).map((t) => ({
      ...t, missing: t.needs.filter((n) => !gear.includes(n)), usedIn: usedIn.get(t.id) ?? []
    }))
  })).filter((g) => g.techniques.length);
}

// The status window rows. Each stat is a rating from 1 to 99, set at the last stat check, made from its tests
// and from daily life in the rest of the app. The note lists every part; body stats also say what you should
// manage at your best (set a little high on purpose).
const short = (name) => name.split(',')[0].split(' (')[0];
const join = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
export function statRows(f) {
  return f.stats.map((s) => {
    const parts = s.parts.map((p) => (p.test ? `${short(p.label)}: ${p.value} ${p.unit} = ${p.rating}` : `${p.label}: ${p.detail} = ${p.rating}`));
    if (!s.measured) parts.unshift('Not rated yet: do one of its tests');
    for (const t of s.tests) if (t.pastRating !== null) parts.push(`old record ${t.pastBest} ${t.unit} = ${t.pastRating}`);
    if (s.now !== null && s.now !== s.rating) parts.push(`a check today would give ${s.now}`);
    const texts = s.aims.map((a) => a.text);
    const aim = !texts.length ? ''
      : s.measured ? `At your current stats you should be able to ${join(texts)} if you give it everything.`
        : `At your level, your first test should reach: ${join(texts)}.`;
    return { id: s.id, name: s.name, area: s.area, rating: s.rating, change: s.change, now: s.now, note: parts.join(' · '), aim,
      how: s.how, why: s.why, percent: s.rating ?? 0, measured: s.measured };
  });
}

// The last result of each test, for the stat check list.
export function lastResults(f) {
  const last = {};
  for (const t of f.tests) if (!last[t.test]) last[t.test] = t;   // tests come newest first
  return last;
}

// A gentle word when the last wellbeing check was low. Never a diagnosis.
export function wellbeingNote(f) {
  const who5 = lastResults(f).who5;
  return who5 && who5.value < 50
    ? 'Your last wellbeing check was under 50. That can mean a hard stretch. Talking to someone helps, and it is not only for a crisis: Monash University Malaysia has a free, private counselling service for students.'
    : '';
}

// One line about the stat checks: when the next one is, or that it is today.
export function checkLine(f) {
  const c = f.check;
  if (!c.next) return { title: 'No stat checks yet', text: 'Set your start day on Physical, Plan. The first stat check is Day 1, then every 2 weeks.', tone: '' };
  if (c.today) return { title: 'Stat check today', text: `Do the tests on Stats. Results from the next ${c.grace} days still count for this check.`, tone: 'warn' };
  const when = c.inDays === 1 ? 'tomorrow' : `in ${c.inDays} days`;
  if (c.provisional) return { title: `First stat check ${when}`, text: 'Until then your stats are provisional: they show what today’s tests would give.', tone: '' };
  return { title: `Next stat check ${when}`, text: `Your stats are from check ${c.number}. Tests you do before the next one count towards it.`, tone: '' };
}
