// The Health screen: four tabs.
//   Tracker   today's plan, the check list, the week, links to the rest, and today's body numbers
//   Physical  the plan, technique guides, equipment, and the log (charts, workouts, targets)
//   Mental    the plan and technique guides for discipline, calm and sleep
//   Stats     a status window: level, stats, tests, and how each stat is worked out

import { dayText, esc } from '../format.js';
import { HEALTH_TABS, SUB_TABS, checkLine, isHealthTab, isSubTab, lastResults, planLine, sessionName, statRows, streakLine, techniqueGroups, wellbeingNote } from '../viewmodels/health.js';
import { figureView } from '../improver/figure.js';
import { ICON, bar, chip, field, fold, mood, pageHead, periodNav, select } from './parts.js';
import { healthLog, healthNumbers } from './screens.js';

const SHORT = { legs: 'Legs', upper: 'Upper', stamina: 'Stamina', light: 'Light' };
const techniqueOf = (h, id) => h.guide.techniques.find((t) => t.id === id);
const howButton = (id, label = 'How') => (id ? `<button type="button" class="link how" data-action="showTechnique" data-id="${esc(id)}">${esc(label)}</button>` : '');
const table = (label, head, rows) => `
  <div class="health-table" tabindex="0" role="region" aria-label="${esc(label)}">
    <table><thead><tr>${head.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody></table>
  </div>`;

export function healthView(state) {
  const h = state.views.health ?? state.overview.health;
  const isCurrent = !state.views.health;
  const tab = isHealthTab(state.healthTab) ? state.healthTab : 'tracker';
  const line = planLine(h.fitness);
  return `
    ${pageHead('Health', `${line.title}. Level ${h.fitness.level}, ${h.fitness.title.toLowerCase()}.`, mood('t-health', 'No mascot yet', 'not designed'))}
    <div class="seg health-tabs" role="group" aria-label="Health sections">
      ${HEALTH_TABS.map(([id, label]) => `<button type="button" data-action="setHealthTab" data-tab="${id}" aria-pressed="${tab === id}">${label}</button>`).join('')}
    </div>
    ${VIEWS[tab](h, state, isCurrent)}`;
}

function subTabs(tab, state) {
  const sub = isSubTab(tab, state.healthSub?.[tab]) ? state.healthSub[tab] : SUB_TABS[tab][0][0];
  return {
    sub,
    html: `<div class="seg sub-tabs" role="group" aria-label="${tab === 'physical' ? 'Physical' : 'Mental'} sections">
      ${SUB_TABS[tab].map(([id, label]) => `<button type="button" data-action="setHealthTab" data-tab="${tab}" data-sub="${id}" aria-pressed="${sub === id}">${label}</button>`).join('')}
    </div>`
  };
}

// ================= Tracker =================

function checkRow(c) {
  if (c.sets) {
    const pips = Array.from({ length: c.target }, (_, i) => i + 1).map((n) => `
      <button type="button" class="pip" data-action="tickCheck" data-item="${c.id}" data-count="${n <= c.count ? n - 1 : n}" aria-pressed="${n <= c.count}" aria-label="Set ${n}${n <= c.count ? ', done' : ''}">${n}</button>`).join('');
    return `<li class="check-row ${c.done ? 'done' : ''}">
      <span class="check-name">${esc(c.name)} <span class="dim">· ${c.count} of ${c.target}</span></span>
      <span class="pips" role="group" aria-label="Push-up sets done">${pips}</span>${howButton(c.technique)}</li>`;
  }
  return `<li class="check-row ${c.done ? 'done' : ''}">
    <button type="button" class="check" data-action="tickCheck" data-item="${c.id}" data-count="${c.done ? 0 : 1}" aria-pressed="${c.done}">
      <span class="box" aria-hidden="true">${c.done ? ICON.check : ''}</span>
      <span class="check-name">${esc(c.name)}${c.optional ? ' <span class="dim">(optional)</span>' : ''}</span>
    </button>${howButton(c.technique)}</li>`;
}

function weekStrip(f) {
  return `<ol class="week-strip" aria-label="This week's main sessions">
    ${f.week.map((d) => {
      const counts = f.start && d.date >= f.start;
      const word = d.done ? 'Done' : d.today ? 'Today' : d.future ? '' : counts ? 'Missed' : '';
      return `<li class="${d.done ? 'done' : ''} ${d.today ? 'today' : ''} ${word === 'Missed' ? 'missed' : ''}">
        <span class="wd">${d.name}</span><b>${SHORT[d.session]}</b><span class="wn">${d.done ? ICON.check : ''}${word}</span>${d.check ? '<span class="wc">Stat check</span>' : ''}</li>`;
    }).join('')}
  </ol>`;
}

// The stat check: when it is, with a way to the tests.
function checkBanner(f) {
  const c = checkLine(f);
  return `<section class="banner check-banner ${c.tone}">
    <div><p class="label">Stat check</p><h2>${esc(c.title)}</h2><p>${esc(c.text)}</p></div>
    ${c.tone === 'warn' ? '<button type="button" class="btn primary" data-action="setHealthTab" data-tab="stats">Do the tests</button>' : ''}
  </section>`;
}

function tracker(h, state, isCurrent) {
  const f = h.fitness, line = planLine(f), streak = streakLine(f);
  const side = (area) => f.checklist.filter((c) => c.area === area);
  const tally = (list) => {
    const need = list.filter((c) => !c.optional);
    const done = need.filter((c) => c.done).length;
    return chip({ text: `${done} of ${need.length} done`, tone: done === need.length ? 'good' : '' });
  };
  const go = (tab, sub, label, title, note) => `
    <button type="button" class="card go" data-action="setHealthTab" data-tab="${tab}" ${sub ? `data-sub="${sub}"` : ''}>
      <span class="label">${esc(label)}</span><strong>${esc(title)}</strong><span class="note">${esc(note)}</span><span class="go-arrow" aria-hidden="true">${ICON.arrow}</span>
    </button>`;
  return `
    ${periodNav('health', isCurrent ? `Today, ${dayText(h.date)}` : dayText(h.date), isCurrent, 'day')}
    <section class="banner scallop plan-banner ${line.tone}">
      <p class="label">Training plan</p>
      <h2>${esc(line.title)}</h2>
      <p>${esc(line.text)}</p>
      ${f.start ? bar(f.progress.percent) : ''}
    </section>
    ${f.check.today ? checkBanner(f) : ''}

    <section class="grid wide check-lists">
      <div class="card checklist">
        <div class="card-head"><h2>Physical</h2>${tally(side('physical'))}</div>
        <ul class="checks">${side('physical').map(checkRow).join('')}</ul>
      </div>
      <div class="card checklist">
        <div class="card-head"><h2>Mental</h2>${tally(side('mental'))}</div>
        <ul class="checks">${side('mental').map(checkRow).join('')}</ul>
        <p class="streak ${streak.tone}">${streak.tone === 'warn' ? '<span class="tri" aria-hidden="true"></span>' : ''}${esc(streak.text)}</p>
      </div>
    </section>

    <section class="card">
      <div class="card-head"><h2>This week</h2>${chip({ text: `Streak: ${f.streak}`, tone: f.streak ? 'good' : '' })}</div>
      ${weekStrip(f)}
    </section>

    <section class="grid go-grid" aria-label="Go to">
      ${go('physical', 'plan', 'Physical', 'The plan', `Today: ${sessionName(f.plan.session).toLowerCase()}`)}
      ${go('physical', 'techniques', 'Physical', 'Techniques', 'Form and posture for every exercise')}
      ${go('mental', 'plan', 'Mental', 'Discipline, calm, sleep', 'The daily habits and the rules for hard days')}
      ${go('stats', null, 'Stats', `Level ${f.level} · ${f.title}`, checkLine(f).title)}
    </section>

    <h2 class="section-title">Body numbers</h2>
    ${healthNumbers(h, isCurrent)}`;
}

// ================= Physical =================

function physical(h, state, isCurrent) {
  const { sub, html } = subTabs('physical', state);
  const body = sub === 'techniques' ? techniquesView(h, 'physical')
    : sub === 'gear' ? gearView(h)
    : sub === 'log' ? `${periodNav('health', isCurrent ? `Today, ${dayText(h.date)}` : dayText(h.date), isCurrent, 'day')}${healthLog(h, isCurrent)}`
    : physicalPlan(h);
  return html + body;
}

function sessionCard(h, s, today = false) {
  const gear = h.fitnessSetup.gear;
  return `
    <article class="card session ${today ? 'today' : ''}">
      <div class="card-head"><h3>${esc(s.name)} <span class="dim">· ${s.minutes} min</span></h3>${today ? chip({ text: 'Today', tone: 'good' }) : ''}</div>
      <p class="note">${esc(s.rounds)}</p>
      <ul class="moves">
        ${s.items.map((item) => {
          const t = techniqueOf(h, item.technique);
          const missing = (t?.needs ?? []).filter((n) => !gear.includes(n));
          return `<li>
            <span class="move">${howButton(item.technique, t?.name ?? item.technique)}${item.note ? ` <span class="dim">· ${esc(item.note)}</span>` : ''}
              ${missing.length && gear.length ? chip({ text: `Needs ${missing.join(', ')}`, tone: 'warn' }) : ''}</span>
            <span class="amount">${esc(item.amount)}</span></li>`;
        }).join('')}
      </ul>
    </article>`;
}

function physicalPlan(h) {
  const f = h.fitness, g = h.guide, line = planLine(f);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return `
    <section class="card">
      <div class="card-head"><h2>Your month</h2>${chip({ text: f.start ? `Day 1: ${dayText(f.start)}` : 'No start day', tone: '' })}</div>
      <p>${esc(line.title)}. ${esc(line.text)}</p>
      ${fold('plan-start', f.start ? 'Change the start day' : 'Set your start day', `
        <form class="form" data-action="saveFitnessPlan">
          ${field('Day 1 of the plan', 'start', `type="date" value="${esc(f.start ?? '')}"`, 'empty means no plan for now')}
          <button class="btn primary" type="submit">Save start day</button>
        </form>
        <p class="note">Four weeks from that day. Start once soreness from your first sessions is about 3 out of 10 or less.</p>`, !f.start)}
    </section>

    <section class="card">
      <h2>Your day</h2>
      ${table('Your day', ['When', 'What', 'How long'], g.dayShape.map((r) => `<tr><th scope="row">${esc(r.when)}</th><td>${esc(r.what)}</td><td>${esc(r.length)}</td></tr>`))}
    </section>

    <section class="card">
      <h2>Your week</h2>
      <ol class="week-strip plan-week">
        ${g.split.map((s, i) => `<li class="${f.week[i]?.today ? 'today' : ''}"><span class="wd">${days[i]}</span><b>${SHORT[s]}</b><span class="wn">${s === 'light' ? 'Easy' : '+ Abs'}</span></li>`).join('')}
      </ol>
      <p class="note">Legs and abs are the weak areas, so legs get three days and abs six. Upper body gets two full sessions and push-up sets every day. Sunday is light, so the other six days can be hard.</p>
    </section>

    <h2 class="section-title">The sessions</h2>
    <section class="sessions">
      ${['legs', 'upper', 'stamina', 'light'].map((id) => sessionCard(h, g.sessions[id], f.plan.session === id)).join('')}
      ${sessionCard(h, g.abs, f.plan.session !== 'light')}
      ${sessionCard(h, g.flexibility, true)}
    </section>

    <section class="grid wide">
      <div class="card">
        <h2>Push-up sets through the day</h2>
        <p class="note">Each set is push-ups, then 8 to 10 rows. Keep them easy: stop about 5 reps before failure.</p>
        ${table('Push-up sets by week', ['Week', 'Sets a day', 'Push-ups a set'], g.ladder.map((r) => `<tr class="${r.week === f.plan.week && f.start ? 'now' : ''}"><th scope="row">Week ${r.week}${r.week === f.plan.week && f.start ? ' <span class="dim">(now)</span>' : ''}</th><td>${r.sets}</td><td>${esc(r.reps)}</td></tr>`))}
      </div>
      <div class="card">
        <h2>Week by week</h2>
        <ol class="focus">${g.weekFocus.map((w) => `<li class="${w.week === f.plan.week && f.start ? 'now' : ''}"><strong>Week ${w.week}.</strong> ${esc(w.focus)}</li>`).join('')}</ol>
      </div>
    </section>

    <section class="card">
      <h2>Making it harder</h2>
      <p class="note">Aim for 8 to 15 reps to failure on the last round. When you can do more than 15, move to the harder version.</p>
      ${table('Easier and harder versions', ['Now', 'Harder'], g.progressions.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`))}
    </section>

    <section class="card">
      ${fold('recovery-start', 'Before Week 1: training while still sore', `
        <p class="note">For the first 3 to 5 days back. Train what is not sore; move the sore parts gently. No failure on a sore muscle.</p>
        ${table('Training while sore', ['Body part', 'While sore', 'Avoid while sore'], g.recoveryStart.map((r) => `<tr><th scope="row">${esc(r.part)}</th><td>${esc(r.doThis)}</td><td>${esc(r.avoid)}</td></tr>`))}
        ${howButton('soreness', 'Normal soreness or a problem?')}`, f.plan.state === 'before' || f.plan.state === 'not set')}
    </section>

    <section class="grid wide">
      <div class="card"><h2>Rules</h2><ol class="rules">${g.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ol></div>
      <div class="card"><h2>After one month</h2><ul class="rules">${g.expect.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>
    </section>`;
}

function gearView(h) {
  const have = h.fitnessSetup.gear;
  const lacking = h.guide.techniques.filter((t) => t.needs.some((n) => !have.includes(n)));
  return `
    <section class="card kitchen">
      <h2>Your equipment</h2>
      <p class="note">Tick what you have. The plan and the techniques then mark the exercises that need something you do not have yet.</p>
      <form class="form" data-action="saveGear">
        <div class="ticks">${h.guide.gear.map((g) => `<label class="tick"><input type="checkbox" name="gear:${esc(g)}" ${have.includes(g) ? 'checked' : ''}> ${esc(g)}</label>`).join('')}</div>
        <button class="btn primary" type="submit">Save equipment</button>
      </form>
    </section>
    ${have.length && lacking.length ? `<section class="card">
      <h2>Needs something you do not have</h2>
      <ul class="list">${lacking.map((t) => `<li><span>${howButton(t.id, t.name)}</span><span class="end">${chip({ text: t.needs.filter((n) => !have.includes(n)).join(', '), tone: 'warn' })}</span></li>`).join('')}</ul>
      <p class="note">No table? Use towel door rows. No bar yet? Rows do the pulling for now.</p>
    </section>` : ''}`;
}

// ================= techniques (Physical and Mental) =================

function techniqueCard(t, gearKnown, learned = []) {
  const isLearned = learned.includes(t.id);
  return `
    <details class="card technique" id="tech-${esc(t.id)}" data-key="tech-${esc(t.id)}">
      <summary>
        <span class="t-name">${esc(t.name)}${isLearned ? ' <span class="dim">· learned</span>' : ''}</span>
        <span class="t-meta">${t.usedIn.slice(0, 2).map((u) => chip({ text: u, tone: '' })).join('')}${gearKnown && t.missing.length ? chip({ text: `Needs ${t.missing.join(', ')}`, tone: 'warn' }) : ''}</span>
      </summary>
      <div class="t-body">
        <p class="t-works"><strong>What it works:</strong> ${esc(t.works)}</p>
        <div class="t-cols">
          <div>
            <h3>How to do it</h3>
            <ol class="t-steps">${t.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
          </div>
          <div>
            <h3>Keep in mind</h3>
            <ul class="t-cues">${t.cues.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
            ${t.mistakes.length ? `<h3>Common mistakes</h3><ul class="t-mistakes">${t.mistakes.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
          </div>
        </div>
        ${t.safety ? `<p class="t-safety"><span class="tri" aria-hidden="true"></span><strong>Safety:</strong> ${esc(t.safety)}</p>` : ''}
        ${t.needs.length ? `<p class="note">You need: ${esc(t.needs.join(', '))}.</p>` : ''}
        ${t.usedIn.length ? `<p class="note">In your plan: ${esc(t.usedIn.join(', '))}.</p>` : ''}
        <p><button type="button" class="btn ${isLearned ? 'primary' : 'quiet'}" data-action="toggleLearned" data-id="${esc(t.id)}" aria-pressed="${isLearned}">${isLearned ? 'Learned' : 'Mark as learned'}</button> <span class="note">Learned means you can do it and explain it. It counts towards Skills.</span></p>
        ${t.links.length ? `<div class="t-links">
          ${t.links.map((l) => `<a class="btn quiet" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${l.kind === 'video' ? 'Watch' : 'Read'}: ${esc(l.label)}</a>`).join('')}
        </div><p class="note">These open another site, for more detail. Everything you need is above.</p>` : ''}
      </div>
    </details>`;
}

function techniquesView(h, area) {
  const gear = h.fitnessSetup.gear;
  const groups = techniqueGroups(h.guide, area, gear);
  return `
    <section class="card intro">
      <h2>${area === 'physical' ? 'Form and posture' : 'Mental techniques'}</h2>
      <p>${area === 'physical'
        ? 'How to do every exercise in the plan well: the steps, what to keep in mind, the usual mistakes, and when to be careful. Open one to read it.'
        : 'Simple, proven ways to stay calm, keep the habit and recover well. Open one to read it.'}</p>
      <p class="note">${groups.map((g) => esc(g.group)).join(' · ')}</p>
    </section>
    ${groups.map((g) => `
      <h2 class="section-title">${esc(g.group)}</h2>
      <section class="techniques">${g.techniques.map((t) => techniqueCard(t, gear.length > 0, h.fitnessSetup.learned ?? [])).join('')}</section>`).join('')}`;
}

// ================= Mental =================

function mental(h, state) {
  const { sub, html } = subTabs('mental', state);
  return html + (sub === 'techniques' ? techniquesView(h, 'mental') : mentalPlan(h));
}

function mentalPlan(h) {
  const g = h.guide, f = h.fitness;
  const habits = g.checks.filter((c) => c.area === 'mental');
  const mind = f.stats.filter((s) => s.area === 'mind' && s.rating !== null);
  return `
    <section class="banner scallop">
      <p class="label">This month</p>
      <h2>${esc(g.mentalFocus)}</h2>
    </section>

    <section class="grid wide">
      <div class="card">
        <div class="card-head"><h2>Every day</h2>${chip({ text: `Mind stats rated: ${mind.length} of 8`, tone: '' })}</div>
        <ul class="list">${habits.map((c) => `<li><span>${esc(c.name)}</span><span class="end">${howButton(c.technique)}</span></li>`).join('')}</ul>
        <p class="note">Tick them on the Tracker. Each one feeds a mind stat: Discipline, Willpower, Focus, Knowledge or Wellbeing. The mind tests are on Stats.</p>
      </div>
      <div class="card">
        <h2>On a hard day</h2>
        <ol class="rules">
          <li><strong>Never miss twice.</strong> Missing one day is normal. The next day, do something. ${howButton('never-miss-twice')}</li>
          <li><strong>The minimum counts.</strong> Warm-up and one round only is still a training day.</li>
          <li><strong>Rest on purpose.</strong> Reps falling 2 or 3 days in a row, joint pain, or tired all day: take an extra light day. That is part of the plan, not a failure.</li>
          <li><strong>Breathe first.</strong> Two minutes of box breathing before a hard set or before bed. ${howButton('box-breathing')}</li>
        </ol>
      </div>
    </section>

    <section class="card">
      <h2>Why this matters</h2>
      <p>Strength and stamina come back fast, because muscle you had before returns quicker than the first time. What decides the month is showing up on the days you do not feel like it. Discipline is a stat here for that reason: it only goes up by doing the main session.</p>
      <p class="note">Draft: the Mental side was put together from your plan's rules. Change anything that does not fit you.</p>
    </section>`;
}

// ================= Stats: the status window =================

const statRow = (r) => `
  <li class="sw-row ${r.measured ? '' : 'unmeasured'}">
    <span class="sw-abbr">${esc(r.id)}</span>
    <span class="sw-name">${esc(r.name)}</span>
    <span class="sw-value">${r.rating ?? '?'}${r.change ? ` <small class="sw-gain">${r.change > 0 ? '+' : ''}${r.change}</small>` : ''}</span>
    <span class="sw-bar">${bar(r.percent)}</span>
    <span class="sw-note">${esc(r.note)}</span>
    ${r.aim ? `<span class="sw-aim">${esc(r.aim)}</span>` : ''}
  </li>`;

function stats(h, state) {
  const f = h.fitness, g = h.guide;
  const rows = statRows(f);
  const scene = state.statScene === 'mind' ? 'mind' : 'body';
  const gear = h.fitnessSetup.gear ?? [];
  const usable = (t) => !t.needs || t.needs.some((n) => gear.includes(n));
  const last = lastResults(f);
  const care = wellbeingNote(f);
  const sceneButton = (id, label) => `<button type="button" class="sw-scene" data-action="setStatScene" data-scene="${id}" aria-pressed="${scene === id}">${label}</button>`;
  const testRow = (t) => {
    const l = last[t.id];
    return `<li class="check-test">
      <span class="ct-name"><b>${esc(t.stat)}</b> ${esc(t.name)}</span>
      <span class="ct-last">${l ? `${l.value} ${esc(t.unit)} · ${esc(dayText(l.date))}` : 'Not done yet'}</span>
      ${t.kind === 'number'
        ? `<form class="ct-form" data-action="logTest"><input type="hidden" name="test" value="${esc(t.id)}">
            <input name="value" inputmode="decimal" required aria-label="${esc(`${t.name}, in ${t.unit}`)}" placeholder="${esc(t.unit)}">
            <button class="btn primary" type="submit">Save</button></form>`
        : `<button type="button" class="btn primary" data-action="startTest" data-test="${esc(t.id)}">Start${t.minutes ? ` · ${t.minutes} min` : ''}</button>`}
      ${t.about && t.kind === 'number' ? `<span class="ct-about note">${esc(t.about)}</span>` : ''}
    </li>`;
  };
  const group = (area) => g.tests.filter((t) => usable(t) && g.stats.find((s) => s.id === t.stat)?.area === area);
  const later = g.tests.filter((t) => !usable(t));
  return `
    ${checkBanner(f)}
    <section class="status-window ${scene === 'mind' ? 'mind' : ''}" aria-labelledby="sw-title">
      <header class="sw-head">
        <p class="sw-tag">Status</p>
        <h2 id="sw-title"><span class="sw-level">Lv. ${f.level}</span> <span class="sw-title">${esc(f.title)}</span></h2>
        <p class="sw-sub">${f.check.provisional ? 'Provisional' : `Check ${f.check.number}`} · ${f.rated} of ${f.stats.length} stats rated${f.nextTitle ? ` · ${f.nextTitle.away} levels to ${esc(f.nextTitle.title)}` : ''}</p>
        ${bar(f.levelPercent)}
      </header>
      <div class="sw-scenes" role="group" aria-label="Show the stats of">${sceneButton('body', 'Body')}${sceneButton('mind', 'Mind')}</div>
      ${figureView(f.stats)}
      <ul class="sw-stats" data-area="body">${rows.filter((r) => r.area === 'body').map(statRow).join('')}</ul>
      <ul class="sw-stats" data-area="mind">${rows.filter((r) => r.area === 'mind').map(statRow).join('')}</ul>
      <footer class="sw-foot">
        <span>Streak <b>${f.streak}</b></span>
        <span>Plan <b>${f.progress.done}/${f.progress.of}</b></span>
        <span>Next check <b>${f.check.next ? esc(dayText(f.check.next)) : 'not set'}</b></span>
      </footer>
    </section>
    ${care ? `<section class="banner care"><p>${esc(care)}</p></section>` : ''}

    <section class="card">
      <h2>The tests</h2>
      <p class="note">Do them on a stat check day (Day 1, then every ${g.checkEvery} days). Your best result in the ${g.checkEvery} days up to the check sets the rating; a test you skip keeps its last result. Mind tests run here, in a few minutes each.</p>
      <h3>Body</h3><ul class="check-tests">${group('body').map(testRow).join('')}</ul>
      <h3>Mind</h3><ul class="check-tests">${group('mind').map(testRow).join('')}</ul>
      ${later.length ? `<p class="note">With a gym or a pull-up bar (tick it on Physical, Equipment): ${later.map((t) => esc(t.name.toLowerCase())).join('; ')}. Each joins its stat when you record it.</p>` : ''}
    </section>

    <section class="card">
      <h2>Test history</h2>
      ${f.tests.length === 0 ? '<p class="note">No tests yet.</p>' : `<ul class="list">${f.tests.map((t) => {
        const test = g.tests.find((x) => x.id === t.test);
        return `<li><span>${esc(test?.name ?? t.test)} <span class="dim">· ${esc(dayText(t.date))}</span></span>
          <span class="end">${t.value} ${esc(test?.unit ?? '')} <button type="button" class="link danger" data-action="deleteTest" data-id="${t.id}" aria-label="Remove this test">Remove</button></span></li>`;
      }).join('')}</ul>`}
    </section>

    <section class="card">
      <h2>How the stats work</h2>
      <p class="note">Each stat is a rating from 1 to ${g.ratingMax}: 1 is the very start, ${g.ratingMax} is the best in the world. A stat is rated once you do one of its tests. Then the rest of the app moves it: food, sleep, training, study, spending and grades each count as one part, and a test counts ${3} parts. It changes only at a stat check, so it can go down too. Your level is the average of your rated stats. Titles: ${g.titles.map(([lv, name]) => `${esc(name)} (${lv})`).join(', ')}.</p>
      ${table('What each stat is made of', ['Stat', 'Made of', 'What it means'], rows.map((r) => `<tr><th scope="row">${esc(r.id)} · ${esc(r.name)}</th><td>${esc(r.how)}</td><td>${esc(r.why)}</td></tr>`))}
      ${table('What a body rating can do', ['Test', ...g.scale.ratings.map(String)], g.scale.rows.map((t) => `<tr><th scope="row">${esc(t.name)} (${esc(t.unit)})${t.gym ? ' <span class="dim">· gym</span>' : ''}</th>${t.values.map((v) => `<td>${v}</td>`).join('')}</tr>`))}
      ${fold('past-best', 'Your old records', `
        <p class="note">Your best from before, if you remember it. It shows next to each stat as the rating it would give, so you can see what you are working back to.</p>
        <form class="form" data-action="saveFitnessPlan">
          ${g.tests.filter((t) => t.kind === 'number' && t.can).map((t) => field(`${t.name} (${t.unit})`, `past:${t.id}`, `inputmode="decimal" value="${h.fitnessSetup.pastBest[t.id] ?? ''}"`)).join('')}
          <button class="btn primary" type="submit">Save old records</button>
        </form>`)}
    </section>`;
}

const VIEWS = { tracker, physical, mental, stats };
