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

// The status window rows. A measured stat shows how it was measured and what changed. The bar fills
// towards your old record when there is one, or else towards the highest stat you have now.
export function statRows(f) {
  const top = Math.max(10, ...f.stats.map((s) => s.points));
  return f.stats.map((s) => {
    const parts = [];
    if (s.from === 'test') {
      if (!s.measured) parts.push(`Not tested yet: record "${s.testName}" below`);
      else {
        parts.push(`Best: ${s.best} ${s.unit}`);
        if (s.gained > 0) parts.push(`+${s.gained} since your first test`);
      }
      if (s.pastPoints !== null) parts.push(`old record ${s.pastPoints}`);
    } else parts.push('from the last 30 days');
    const goal = s.pastPoints ?? top;
    return { id: s.id, name: s.name, points: s.points, gained: s.gained, note: parts.join(' · '), how: s.how, why: s.why,
      percent: goal > 0 ? Math.min(100, s.points / goal * 100) : 0, record: s.pastPoints !== null, measured: s.measured };
  });
}
