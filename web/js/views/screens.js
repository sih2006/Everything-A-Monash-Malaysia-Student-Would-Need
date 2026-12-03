// The View: one function per screen. Each takes the app state and returns HTML.
//
// A screen decides nothing. It shows what the presenters prepared, and marks
// buttons and forms with data-action="..." so app.js can call the right command.

import { dayText, esc, f2, hm, lastDayOf, num, plain, rm } from '../format.js';
import { RESULT_ORDERS, UNIT_ORDERS, presentGrades, presentHome, presentSpending } from '../viewmodels/present.js';
import { presentSpendingMap } from '../viewmodels/spendingMap.js';
import { DEFAULT_SPAN, EXPENSE_SPANS, presentMonthlyTable, spanWords } from '../viewmodels/expenses.js';
import { convertAll, presentRates } from '../viewmodels/currency.js';
import { FOOD_TABS, MEAL_TIMES, groupPresets, mealForHour, presentFoodPeriods, recipesFor } from '../viewmodels/food.js';
import { BASIS_WORDS, HALAL_FILTERS, HALAL_WORDS, PLACE_VIEWS, PRICE_FILTERS, PRICE_WORDS, filterPlaces, googleMapsUrl, presentPlacesMap } from '../viewmodels/places.js';
import { ICON, artSpace, bar, chip, columns, emptyCard, field, fold, mood, pageHead, periodNav, select, trendChart, weightChart } from './parts.js';

const MEALS = [['Breakfast', 'Breakfast'], ['Lunch', 'Lunch'], ['Dinner', 'Dinner'], ['Snack', 'Snack']];
const WORKOUT_KINDS = [['gym', 'Gym'], ['run', 'Run'], ['walk', 'Walk'], ['cycle', 'Cycle'], ['swim', 'Swim'], ['sport', 'Sport'], ['other', 'Other']];
const KIND_NAME = Object.fromEntries(WORKOUT_KINDS);
const litres = (ml) => `${plain(Math.round(ml / 100) / 10)} L`;
const signed = (kg) => `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${plain(Math.abs(kg))} kg`;
const remove = (action, data, label) =>
  `<button type="button" class="link danger" data-action="${action}" ${data} aria-label="${esc(label)}">Remove</button>`;

// ================= home =================

export function homeView(state) {
  const home = presentHome(state.overview, state.hidden);
  const tints = { grades: 't-grades', budget: 't-budget', food: 't-food', health: 't-health' };
  return `
    <section class="hero scallop">
      <div class="hero-copy">
        <h1>${esc(home.headline.before)}${home.headline.strong ? `<em>${esc(home.headline.strong)}</em>` : ''}${esc(home.headline.after)}</h1>
        <p class="lede">${esc(home.lede)}</p>
        <div class="row">
          <a class="btn primary" href="#map">See your map</a>
          <a class="btn quiet" href="#grades">Open grades</a>
        </div>
        <p class="when">${esc(home.when)}</p>
      </div>
      <figure class="hero-art">
        <div class="slot" role="img" aria-label="Space for penguin egg art">Penguin egg art goes here</div>
        <figcaption>Mood: ${esc(home.mood)}</figcaption>
      </figure>
    </section>

    ${home.empty ? emptyCard('Start here', 'The app is empty. Add your own units on the Grades screen, or load example data to look around first. The example data is made up and can be deleted again.',
      '<div class="row"><a class="btn primary" href="#grades">Add my first unit</a><button type="button" class="btn quiet" data-action="loadDemo">Load example data</button></div>') : ''}

    <section class="petals" aria-label="Today at a glance">
      ${home.cards.map((c) => `
        <a class="petal ${tints[c.tab]}" href="#${c.tab}" aria-label="${esc(`${c.title}: ${c.big}, ${c.line}. ${c.chip.text}.`)}">
          <div class="card-head">${artSpace(c.name)}${chip(c.chip)}</div>
          <h2>${esc(c.title)}</h2>
          <div class="big">${esc(c.big)}</div>
          <p class="note">${esc(c.line)}</p>
          <span class="go">Open ${esc(c.title.toLowerCase())} ${ICON.arrow}</span>
        </a>`).join('')}
    </section>

    <section class="card">
      <h2>Needs your attention</h2>
      ${home.attention.length ? `<ul class="list attention">
        ${home.attention.map((a) => `<li><span>${esc(a.text)}</span><a href="#${a.tab}">Open ${a.tab}</a></li>`).join('')}
      </ul>` : `<p class="note">${home.empty ? 'Nothing yet.' : 'Nothing right now. Everything is on target.'}</p>`}
    </section>

    <section class="card">
      <h2>Your data</h2>
      <p class="note">Everything you enter is kept on this computer, in one file. Nothing is sent anywhere unless you use the AI helper.</p>
      ${home.empty ? '' : `
      <div class="row"><button type="button" class="btn quiet" data-action="exportData">Download all my data</button></div>
      <p class="note">Saves one .json file with everything in the app. Keep it somewhere safe as a backup. It holds your marks, money and health numbers, so do not share it.</p>`}
      ${!home.empty ? '' : fold('import', 'Load my data from a file', `
        <form class="form" data-action="importData">
          <div class="field"><label>A file downloaded from this app<input type="file" name="file" accept=".json,application/json" required></label></div>
          <button class="btn primary" type="submit">Load the file</button>
        </form>
        <p class="note">Every row is checked before anything is saved. If one row is wrong, nothing is loaded.</p>`)}
      ${home.empty ? '' : fold('delete-all', 'Delete all my data', `
        <form class="form" data-action="deleteEverything">
          ${field('Type the word delete to confirm', 'confirm', 'required')}
          <button class="btn danger" type="submit">Delete everything</button>
        </form>
        <p class="note">This removes every unit, mark, spending entry, meal and health record. It cannot be undone. Download your data first if you might want it back.</p>`)}
    </section>`;
}

// ================= grades =================

function unitCard(u, state) {
  const ai = state.overview.ai;
  return `
    <article class="card unit">
      <div class="card-head">
        <h2>${esc(u.code)}</h2>
        ${u.passFail ? chip({ text: 'Pass or fail only', tone: '' }) : `<span class="note">Target: <strong>${esc(u.targetText)}</strong></span>`}
      </div>
      ${u.name ? `<p class="note">${esc(u.name)}</p>` : ''}
      ${u.chips.length ? `<div class="row">${u.chips.map(chip).join('')}</div>` : ''}
      <div class="pair">
        <div>
          <div class="label">Earned so far</div>
          <div class="mid">${esc(u.earned)}</div>
          <div class="note">of ${u.doneWeight} marked${u.average ? ` · average ${esc(u.average)}` : ''}</div>
        </div>
        <div>
          <div class="label">Needed for target</div>
          <div class="mid">${u.need ? esc(u.need) : '—'}</div>
          <div class="note">${u.hasTarget ? `across the remaining ${u.leftWeight}%` : 'set a target first'}</div>
        </div>
      </div>
      <p>${esc(u.verdict)}</p>
      ${u.canWhatIf ? `
      <div class="whatif">
        <label>What if you score <span data-whatif-value>${u.whatIfStart}</span>% on what is left?
          <input type="range" min="0" max="100" step="1" value="${u.whatIfStart}" data-whatif="${esc(u.code)}"></label>
        <output data-whatif-out>Move the slider to see your final mark.</output>
      </div>` : ''}

      <h3 class="label">Assessments: ${u.doneCount} of ${u.totalCount} done</h3>
      ${u.assessments.length ? `<ul class="list">
        ${u.assessments.map((a) => `
          <li class="stack">
            <div class="rowline">
              <span>${esc(a.name)} <span class="dim">· ${a.weight}%${a.hurdle === null ? '' : ` · hurdle ${plain(a.hurdle)}%`}</span></span>
              <span class="end ${a.done ? '' : 'dim'}">${esc(a.markText)}${a.needText ? ` <span class="dim">· ${esc(a.needText)}</span>` : ''}</span>
            </div>
            ${a.hurdleFailed ? '<p class="note warn">Below the hurdle.</p>' : ''}
            ${!u.canEdit ? '' : fold(`a-${a.id}`, a.done ? 'Change' : 'Enter mark', `
              <form class="form" data-action="saveMark" data-id="${a.id}">
                ${field('Your mark', 'score', `inputmode="decimal" value="${a.done ? plain(a.score) : ''}"`, 'empty = not done')}
                ${field('Out of', 'max', `inputmode="decimal" value="${plain(a.max)}"`)}
                <button class="btn primary" type="submit">Save mark</button>
              </form>
              <form class="form" data-action="saveHurdle" data-id="${a.id}">
                ${field('Hurdle: lowest % that still passes', 'hurdle', `inputmode="decimal" value="${a.hurdle === null ? '' : plain(a.hurdle)}"`, 'empty = none')}
                <button class="btn quiet" type="submit">Save hurdle</button>
              </form>
              ${remove('deleteAssessment', `data-id="${a.id}" data-confirm="Remove ${esc(a.name)}?"`, `Remove ${a.name}`)}`)}
          </li>`).join('')}
      </ul>` : '<p class="note">No assessments yet. Add the first one below.</p>'}
      ${u.weightMissing ? `<p class="note">The weights add up to ${plain(100 - Number(u.weightMissing))}%. ${u.weightMissing}% is not entered yet, and counts as still to come.</p>` : ''}

      ${fold(`add-a-${u.code}`, 'Add an assessment', `
        <form class="form" data-action="addAssessment" data-code="${esc(u.code)}">
          ${field('Name', 'name', 'required maxlength="80" placeholder="Final exam"')}
          ${field('Weight (%)', 'weight', 'required inputmode="decimal"')}
          ${field('Hurdle (%)', 'hurdle', 'inputmode="decimal"', 'optional')}
          <button class="btn primary" type="submit">Add</button>
        </form>
        ${ai ? `
        <form class="form" data-action="readScreenshot" data-code="${esc(u.code)}">
          <div class="field"><label>Or read them from a screenshot<input type="file" name="picture" accept="image/png,image/jpeg,image/webp" required></label></div>
          <button class="btn quiet" type="submit">Read screenshot</button>
        </form>
        <p class="note">The picture is sent to Google's Gemini to be read. You check everything before it is saved.</p>` : ''}`,
        u.assessments.length === 0)}

      ${!u.canEdit ? '<p class="note">Show grades to change marks and targets.</p>' : fold(`t-${u.code}`, 'Target and unit settings', `
        <form class="form" data-action="setTarget" data-code="${esc(u.code)}">
          ${field('Target mark for the unit', 'target', `inputmode="decimal" value="${u.targetMark === null ? '' : plain(u.targetMark)}"`, 'P 50, C 60, D 70, HD 80. Empty = no target')}
          <button class="btn primary" type="submit">Save target</button>
        </form>
        <form class="form" data-action="saveUnitDetails" data-code="${esc(u.code)}">
          ${field('Name', 'name', `maxlength="80" value="${esc(u.name)}"`)}
          ${field('Credit points', 'credit', `required inputmode="decimal" value="${plain(u.credit)}"`)}
          ${field('Semester', 'term', `maxlength="40" value="${esc(u.term)}"`)}
          <div class="field tick"><label><input type="checkbox" name="passFail" ${u.passFail ? 'checked' : ''}> Pass or fail only (does not count in GPA, CGPA or WAM)</label></div>
          <button class="btn quiet" type="submit">Save details</button>
        </form>
        <p class="note">The unit code cannot be changed. To fix a wrong code, add the unit again and remove this one.</p>
        ${remove('deleteUnit', `data-code="${esc(u.code)}" data-confirm="Remove ${esc(u.code)} and all its assessments?"`, `Remove ${u.code}`)}`)}
    </article>`;
}

// The list read from a screenshot, shown for the user to correct before anything is saved.
function importReview(imported) {
  return `
    <section class="card" id="import-review">
      <h2>Check what was read for ${esc(imported.code)}</h2>
      <p class="note">Nothing is saved yet. Correct anything that is wrong, untick rows you do not want, then save.</p>
      ${imported.items.length === 0 ? '<p>Nothing could be read from that picture.</p>' : `
      <form data-action="confirmImport" class="import">
        ${imported.items.map((item, i) => `
          <fieldset class="form">
            <div class="field tick"><label><input type="checkbox" name="keep-${i}" checked> Keep</label></div>
            ${field('Name', `name-${i}`, `value="${esc(item.name)}" maxlength="80"`)}
            ${field('Weight (%)', `weight-${i}`, `inputmode="decimal" value="${item.weight ?? ''}"`)}
            ${field('Mark', `score-${i}`, `inputmode="decimal" value="${item.score ?? ''}"`, 'empty = not done')}
            ${field('Out of', `max-${i}`, `inputmode="decimal" value="${item.max ?? ''}"`)}
          </fieldset>`).join('')}
        <div class="row"><button class="btn primary" type="submit">Save the ticked rows</button>
        <button class="btn quiet" type="button" data-action="cancelImport">Cancel</button></div>
      </form>`}
      ${imported.items.length === 0 ? '<button class="btn quiet" type="button" data-action="cancelImport">Close</button>' : ''}
    </section>`;
}

export function gradesView(state) {
  const report = state.overview.academics;
  if (!report) {
    return pageHead('Grades', 'Units, marks, targets and your results.') +
      emptyCard('Grades cannot load', state.overview.academicsError ?? 'The grade engine is not ready.');
  }
  const g = presentGrades(report, state.hidden, state.unitOrder, state.resultOrder, state.predicted, state.predictions);
  const predicting = Boolean(state.predicted);
  const goal = g.goalValues;
  const addUnit = `
    <form class="form" data-action="addUnit">
      ${field('Unit code', 'code', 'required maxlength="12" placeholder="FIT2004"')}
      ${field('Name', 'name', 'maxlength="80"', 'optional')}
      ${field('Credit points', 'credit', 'inputmode="decimal" value="6"')}
      ${field('Semester', 'term', `maxlength="40" value="${esc(g.term)}" placeholder="S1 2027"`)}
      <button class="btn primary" type="submit">Add unit</button>
    </form>`;

  return `
    ${pageHead('Grades', `${g.term ? g.term + '. ' : ''}You set the targets. The app gives the verdict.`, mood('t-grades', 'Penguin egg', g.mood))}
    ${state.imported ? importReview(state.imported) : ''}

    <section class="grid stats" aria-label="Overall results">
      ${g.stats.map((s) => `
        <div class="card"><div class="label">${esc(s.label)}</div><div class="big">${esc(s.value)}</div><p class="note" data-stat="${s.key}">${esc(s.note)}</p></div>`).join('')}
    </section>
    <p class="note" data-predict-bar ${predicting ? '' : 'hidden'}>Using the marks you predicted with the sliders. Nothing is saved.
      <button type="button" class="link" data-action="clearPredictions">Clear predictions</button></p>
    <p class="note">CGPA and GPA use different scales, so they give different numbers for the same grades. In Malaysia a Distinction counts 3.67; on the standard scale it counts 3.</p>

    ${g.goal ? `<section class="banner scallop ${g.goal.tone}"><h2>${esc(g.goal.title)}</h2><p>${esc(g.goal.text)}</p></section>` : ''}
    ${!g.canEdit ? '' : `<section class="card">
      ${fold('goal', g.goal ? 'Change your final goal' : 'Set a final goal', `
        <form class="form" data-action="saveGoal">
          ${select('Measure', 'measure', [['cgpa', 'CGPA (Malaysia scale)'], ['gpa', 'GPA (standard scale)'], ['wam', 'WAM']], goal?.measure ?? 'cgpa')}
          ${field('Value you want at graduation', 'value', `required inputmode="decimal" value="${goal ? plain(goal.value) : ''}"`)}
          ${field('Credit points in your whole course', 'totalCredits', `required inputmode="decimal" value="${goal ? plain(goal.totalCredits) : '144'}"`)}
          <button class="btn primary" type="submit">Save goal</button>
        </form>
        ${goal ? '<button type="button" class="link danger" data-action="clearGoal">Remove the goal</button>' : ''}
        <p class="note">The app works out what you need each semester from this goal, and offers it as the default target.</p>`, !g.goal && !g.empty)}
      ${fold('term-dates', g.termDates ? `Semester dates: ${dayText(g.termDates.start)} to ${dayText(g.termDates.end)}` : 'Set the semester dates', `
        <form class="form" data-action="saveTermDates">
          ${field('First day', 'start', `type="date" required value="${g.termDates?.start ?? ''}"`)}
          ${field('Last day, exams included', 'end', `type="date" required value="${g.termDates?.end ?? ''}"`)}
          <button class="btn primary" type="submit">Save dates</button>
        </form>
        <p class="note">With these, the map shows how much of the semester has gone next to how much of each unit is marked.</p>`)}
    </section>`}

    ${g.trend.length >= 2 ? `<section class="card"><h2>CGPA by semester</h2>${trendChart(g.trend, g.trendGoal, f2)}</section>` : ''}

    ${g.units.length > 1 ? `<div class="row sorter"><label>Order the units
      <select data-choose="unitOrder">${UNIT_ORDERS.map(([value, text]) => `<option value="${value}" ${value === state.unitOrder ? 'selected' : ''}>${text}</option>`).join('')}</select></label></div>` : ''}
    <section class="grid wide" aria-label="Units this semester">
      ${g.units.map((u) => unitCard(u, state)).join('')}
    </section>
    <section class="card">
      ${g.units.length === 0 ? '<h2>Add your first unit</h2>' + addUnit : fold('add-unit', 'Add a unit', addUnit)}
    </section>

    <section class="card">
      <h2>Study plan from the AI helper</h2>
      ${state.overview.ai ? `
        <p class="note">Sends a short summary (unit codes, targets and verdicts) to Google's Gemini and shows the plan it writes. Your unit names and marks are not sent.</p>
        <button type="button" class="btn quiet" data-action="askPlan" ${g.units.length ? '' : 'disabled'}>Write me a plan</button>
        ${state.plan ? `<div class="plan">${esc(state.plan)}</div>` : ''}`
      : '<p class="note">The AI helper is off. To turn it on, add a Gemini API key: the steps are in docs/handoff/gemini-setup.md. Everything else works without it.</p>'}
    </section>

    <section class="card">
      <h2>Finished units</h2>
      ${g.terms.length && !state.hidden ? `<div class="row sorter"><label>Order the finished units
        <select data-choose="resultOrder">${RESULT_ORDERS.map(([value, text]) => `<option value="${value}" ${value === g.resultOrder ? 'selected' : ''}>${text}</option>`).join('')}</select></label></div>` : ''}
      ${g.flatResults ? `<ul class="list">
        ${g.flatResults.map((u) => `<li><span>${esc(u.code)} <span class="dim">· ${esc(u.name)} · ${esc(u.term)}</span></span>
          <span class="end">${esc(u.result)} ${remove('deleteResult', `data-id="${u.id}" data-confirm="Remove ${esc(u.code)} from your finished units?"`, `Remove ${u.code}`)}</span></li>`).join('')}
      </ul>` : g.terms.length === 0 ? '<p class="note">None yet. Add your past results so your CGPA, GPA and WAM include them.</p>' : g.terms.map((t) => `
        <h3 class="label">${esc(t.term)} · ${esc(t.summary)}</h3>
        <ul class="list">
          ${t.units.map((u) => `<li><span>${esc(u.code)} <span class="dim">· ${esc(u.name)}</span></span>
            <span class="end">${esc(u.result)} ${remove('deleteResult', `data-id="${u.id}" data-confirm="Remove ${esc(u.code)} from your finished units?"`, `Remove ${u.code}`)}</span></li>`).join('')}
        </ul>`).join('')}
      ${fold('add-result', 'Add a finished unit', `
        <form class="form" data-action="addResult">
          ${field('Unit code', 'code', 'required maxlength="12"')}
          ${field('Name', 'name', 'maxlength="80"', 'optional')}
          ${field('Credit points', 'credit', 'inputmode="decimal" value="6"')}
          ${field('Final mark', 'mark', 'required inputmode="decimal"')}
          ${select('Grade', 'grade', [['', 'Work it out from the mark'], ['NP', 'NP (near pass)'], ['NH', 'NH (hurdle fail)'], ['WN', 'WN (withdrawn fail)']])}
          ${field('Semester', 'term', 'maxlength="40" placeholder="S1 2026"')}
          <div class="field tick"><label><input type="checkbox" name="passFail"> Pass or fail only (earns credit points, does not count in GPA, CGPA or WAM)</label></div>
          <button class="btn primary" type="submit">Add</button>
        </form>`)}
    </section>`;
}

// ================= money accounts =================

const KIND_NAMES = { bank: 'Bank', ewallet: 'E-wallet', investment: 'Investment', cash: 'Cash' };
const MOVE_WORDS = { set: 'Set to', in: 'In', out: 'Out' };

function accountCard(a) {
  return `
    <article class="card account">
      <div class="card-head"><h2>${esc(a.name)}</h2>${chip({ text: KIND_NAMES[a.kind] ?? a.kind, tone: '' })}</div>
      <div class="big">${rm(a.balance)}</div>
      <p class="note">${a.lastSet ? `Last set by hand on ${esc(dayText(a.lastSet))}` : 'Never set by hand'}</p>
      ${a.recent.length ? `<ul class="list">
        ${a.recent.map((m) => `<li><span>${esc(m.note || MOVE_WORDS[m.kind])} <span class="dim">· ${esc(dayText(m.date))}</span></span>
          <span class="end">${m.kind === 'set' ? `= ${rm(m.amount)}` : `${m.kind === 'in' ? '+' : '−'} ${rm(m.amount)}`}
          ${m.fromSpending ? '' : `<button type="button" class="link danger" data-action="deleteAccountMove" data-id="${m.id}" aria-label="Remove this entry">Remove</button>`}</span></li>`).join('')}
      </ul>` : ''}
      ${fold(`acc-set-${a.id}`, 'Set the balance by hand', `
        <form class="form" data-action="setBalance" data-id="${a.id}">
          ${field('What it holds now (RM)', 'balance', `required inputmode="decimal" value="${a.balance}"`)}
          <button class="btn primary" type="submit">Save balance</button>
        </form>
        <p class="note">Use this when the app and your real account do not match. It replaces the worked-out balance from now on.</p>`)}
      ${fold(`acc-in-${a.id}`, 'Add money in', `
        <form class="form" data-action="addIncome" data-id="${a.id}">
          ${field('Amount (RM)', 'amount', 'required inputmode="decimal"')}
          ${field('From', 'note', 'maxlength="60" placeholder="Allowance, part-time job"', 'optional')}
          <button class="btn primary" type="submit">Add</button>
        </form>`)}
      <button type="button" class="link danger" data-action="deleteAccount" data-id="${a.id}" data-confirm="Remove ${esc(a.name)} and its history? Spending paid from it stays.">Remove account</button>
    </article>`;
}

// The accounts split into the two money tabs. Cash and e-wallets sit with the banks: money you can spend.
const GROUPS = { banking: ['bank', 'ewallet', 'cash'], investing: ['investment'] };
const groupOf = (a) => (GROUPS.investing.includes(a.kind) ? 'investing' : 'banking');
const TABS = [['all', 'Overview'], ['banking', 'Banking'], ['investing', 'Investing'], ['expenses', 'Expenses']];

function budgetTabs(active) {
  return `<div class="seg budget-tabs" role="group" aria-label="Budget sections">
    ${TABS.map(([id, label]) => `<button type="button" data-action="setBudgetTab" data-tab="${id}" aria-pressed="${active === id}">${label}</button>`).join('')}
  </div>`;
}

// Your total, always as it is now, whichever month the tabs below show.
function moneyBanner(money) {
  const accounts = money.accounts;
  return `
    <section class="banner money ${money.total < 0 ? 'warn' : 'good'}">
      <h2>Your money: ${rm(money.total)}</h2>
      <p>${accounts.length === 0 ? 'Add your accounts, such as a bank, an e-wallet and an investing account, to see your total here.'
        : `${rm(money.spendable)} to spend${money.invested ? ` and ${rm(money.invested)} invested` : ''}, across ${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'}.`}</p>
    </section>`;
}

// Other currencies: a converter, and the rates with where each came from (ADR-0008).
const CURRENCY_CHOICES = [['MYR', 'RM'], ['USD', 'USD'], ['OMR', 'OMR'], ['CZK', 'CZK'], ['CAD', 'CAD'], ['IDR', 'IDR']];
function currencyCards(state) {
  const c = state.currency;
  if (!c) return `<section class="card"><h2>Other currencies</h2><p class="note">Exchange rates have not loaded. Check the internet connection, then reload.</p></section>`;
  const q = state.conversion;
  const results = q ? convertAll(q.amount, q.from, c) : [];
  return `
    <section class="grid wide">
      <div class="card converter">
        <h2>Convert</h2>
        <form class="form" data-action="convertAmount">
          ${field('Amount', 'amount', `required inputmode="decimal" value="${q ? q.amount : ''}"`)}
          ${select('In', 'from', CURRENCY_CHOICES, q?.from ?? 'MYR')}
          <button class="btn primary" type="submit">Convert</button>
        </form>
        ${results.length ? `<ul class="list">${results.map((r) => `<li><span>${esc(r.name)}</span><span class="end"><strong>${esc(r.text)}</strong></span></li>`).join('')}</ul>` : ''}
        <p class="note">To see every amount in the app in another currency, pick it in the menu next to Hide numbers.</p>
      </div>
      <div class="card rates">
        <div class="card-head"><h2>Exchange rates</h2>${chip({ text: c.updated ? `as of ${dayText(c.updated)}` : 'none yet', tone: '' })}</div>
        ${c.error ? `<p class="note warn">${esc(c.error)}</p>` : ''}
        <ul class="list">${presentRates(c).map((r) => `<li><span>${esc(r.name)} <span class="dim">· ${esc(r.from)}</span></span><span class="end">${esc(r.rate)}</span></li>`).join('')}</ul>
        ${fold('rates-by-hand', 'Set a rate by hand', `
          <p class="note">A rate you type is used instead of the live one. Leave the box empty to go back to the live rate.</p>
          ${presentRates(c).map((r) => `
          <form class="form inline-rate" data-action="setManualRate">
            <input type="hidden" name="code" value="${r.code}">
            ${field(`1 ${r.code} = how many RM?`, 'value', `inputmode="decimal" value="${r.byHand ?? ''}" placeholder="${esc(r.liveHint)}"`, 'optional')}
            <button class="btn" type="submit">Save</button>
          </form>`).join('')}`)}
        <p class="note"><button type="button" class="link" data-action="refreshRates">Get today's rates again</button> · <a href="${esc(c.source.url)}" target="_blank" rel="noopener">Rates by ${esc(c.source.name)}</a>. Only the currency code is sent; none of your data.</p>
      </div>
    </section>`;
}

// A short note for a total that leaves out the categories kept apart, such as "Not counting Tuition (RM 800)."
// Empty when nothing was kept apart in that total.
function apartNote(b, amount) {
  const names = (b.year?.leaveOut ?? []).map(esc).join(' and ');
  return amount ? `<p class="note">Not counting ${names} (${rm(amount)}).</p>` : '';
}

// One switch per essential category (such as rent): pressed means it counts in the budget numbers.
// Hidden categories never show here.
function countSwitches(b) {
  const fixed = (b.categories ?? []).filter((c) => c.essential);
  if (fixed.length === 0) return '';
  return `
    <div class="row count-switch">
      <span class="note">Count in the numbers:</span>
      <div class="seg" role="group" aria-label="Count fixed costs in the numbers">
        ${fixed.map((c) => `<button type="button" data-action="setLeaveOut" data-category="${esc(c.name)}" data-leave="${!c.apart}" aria-pressed="${!c.apart}">${esc(c.name)}</button>`).join('')}
      </div>
    </div>`;
}

// The year so far: money in and out, without the categories left out (such as tuition) and without what friends paid back.
function yearCard(b) {
  const y = b.year;
  if (!y || !y.last) return '';
  const row = (text, amount, cls = '') => `<li class="${cls}"><span>${text}</span><span class="end">${amount}</span></li>`;
  const leftOutWords = y.leftOut.map((c) => esc(c.category)).join(' and ');
  return `
    <section class="card year-money">
      <div class="card-head"><h2>${esc(y.year)} so far</h2>${chip({ text: `1 Jan to ${dayText(y.last)}`, tone: '' })}</div>
      <div class="grid stats">
        <div><div class="label">Money in</div><div class="big">${rm(y.in.total)}</div></div>
        <div><div class="label">Money out</div><div class="big">${rm(y.out.total)}</div></div>
        <div><div class="label">${y.left < 0 ? 'Short by' : 'Left over'}</div><div class="big">${rm(Math.abs(y.left))}</div>
          ${y.invested ? `<p class="note">${rm(y.invested)} moved into investing, ${rm(y.spendable)} ${y.spendable < 0 ? 'less in your bank and wallets' : 'more in your bank and wallets'}</p>` : ''}</div>
      </div>
      <div class="grid wide">
        <div>
          <h3>In</h3>
          <ul class="list">
            ${y.in.sources.map((s) => row(esc(s.source), rm(s.amount))).join('')}
            ${y.leftOutTotal ? row(`Minus the part that paid ${leftOutWords}`, `−${rm(y.leftOutTotal)}`, 'dim') : ''}
            ${row('<strong>Money in</strong>', `<strong>${rm(y.in.total)}</strong>`)}
          </ul>
        </div>
        <div>
          <h3>Out</h3>
          <ul class="list">
            ${y.out.fixed.map((c) => row(`${esc(c.category)} <span class="dim">(essential)</span>`, rm(c.amount))).join('')}
            ${row('Day-to-day spending', rm(y.out.everyday))}
            ${y.paidBack ? row('Minus what friends paid back', `−${rm(y.paidBack)}`, 'dim') : ''}
            ${row('<strong>Money out</strong>', `<strong>${rm(y.out.total)}</strong>`)}
          </ul>
          ${y.paidBack ? `<p class="note">Your own day-to-day spending: <strong>${rm(y.out.ownEveryday)}</strong>.</p>` : ''}
        </div>
      </div>
      <p class="note">Moves between your own accounts are not counted. ${y.leftOutTotal ? `${leftOutWords} (${rm(y.leftOutTotal)}) is kept apart, so it is taken off both sides. ` : ''}Money in noted "Paid back" is taken off both sides: it was your money coming back.</p>
      ${fold('leave-out', 'Keep apart or hide a category', `
        <p class="note"><strong>Keep apart</strong> (such as rent): left out of every budget number and shown on its own. Turn it back on with one press. <strong>Hide</strong> (such as tuition paid with money sent only for it): left out and not shown at all; the money sent for it comes off what came in. Your account balances never change.</p>
        <ul class="list">${b.categories.map((c) => { const out = y.leaveOut.includes(c.name); return `<li><span>${esc(c.name)}</span><span class="end"><button type="button" class="link" data-action="setLeaveOut" data-category="${esc(c.name)}" data-leave="${!out}" aria-pressed="${out}">${out ? 'Kept apart' : 'Keep apart'}</button>
          <button type="button" class="link" data-action="setHidden" data-category="${esc(c.name)}" data-hide="true">Hide</button></span></li>`; }).join('')}
          ${(b.hidden ?? []).map((name) => `<li class="dim"><span>${esc(name)} · hidden</span><span class="end"><button type="button" class="link" data-action="setHidden" data-category="${esc(name)}" data-hide="false">Show again</button></span></li>`).join('')}</ul>`)}
    </section>`;
}

// Overview: one short row per account. Picking a row opens that account on its own tab.
function overviewTab(b, state) {
  const accounts = b.money.accounts;
  const options = accounts.map((a) => [String(a.id), a.name]);
  return `
    ${accounts.length ? `<section class="card">
      <h2>Accounts</h2>
      <ul class="list account-rows">
        ${accounts.map((a) => `<li><button type="button" class="link account-row" data-action="showAccount" data-group="${groupOf(a)}" data-id="${a.id}">
          <span>${esc(a.name)} <span class="dim">· ${esc(KIND_NAMES[a.kind] ?? a.kind)}</span></span><span class="end">${rm(a.balance)}</span></button></li>`).join('')}
      </ul>
      <p class="note">Pick an account to see its history and change it.</p>
    </section>` : ''}
    ${countSwitches(b)}
    ${yearCard(b)}
    <section class="grid stats" aria-label="This month">
      <div class="card"><div class="label">Money in, ${esc(b.monthName)}</div><div class="big">${rm(b.income?.total ?? 0)}</div>${apartNote(b, b.income?.apart)}</div>
      <div class="card"><div class="label">Spent</div><div class="big">${rm(b.spent)}</div>${b.hasLimit ? `<p class="note">${Math.round(b.spentPercent)}% of your limit</p>` : ''}${apartNote(b, b.apartTotal)}</div>
      <div class="card"><div class="label">Could cut</div><div class="big">${rm(b.reducible?.perMonth ?? 0)}</div><p class="note">a month, from the last 3 months</p></div>
    </section>
    <section class="card">
      ${fold('add-account', 'Add an account', `
        <form class="form" data-action="addAccount">
          ${field('Name', 'name', 'required maxlength="30" placeholder="Maybank"')}
          ${select('Kind', 'kind', Object.entries(KIND_NAMES))}
          ${field('What it holds now (RM)', 'balance', 'inputmode="decimal"', 'optional')}
          <button class="btn primary" type="submit">Add</button>
        </form>`, accounts.length === 0)}
      ${accounts.length > 1 ? fold('transfer', 'Move money between accounts', `
        <form class="form" data-action="transfer">
          ${select('From', 'from', options, options[0][0])}
          ${select('To', 'to', options, options[1][0])}
          ${field('Amount (RM)', 'amount', 'required inputmode="decimal"')}
          <button class="btn primary" type="submit">Move</button>
        </form>
        <p class="note">For example topping up Touch 'n Go from your bank. It is not spending, so the budget does not change.</p>`) : ''}
    </section>
    ${currencyCards(state)}`;
}

// Banking or Investing: pills to pick one account, then only that account.
function accountTab(b, state, group) {
  const accounts = b.money.accounts.filter((a) => groupOf(a) === group);
  const word = group === 'investing' ? 'investing' : 'bank, e-wallet or cash';
  if (accounts.length === 0) return emptyCard(`No ${word} accounts yet`, 'Add one on the Overview tab.');
  const chosen = accounts.find((a) => a.id === state.budgetAccount?.[group]) ?? accounts[0];
  const total = accounts.reduce((sum, a) => sum + a.balance, 0);
  return `
    <div class="row account-pick">
      ${accounts.length > 1 ? `<div class="seg" role="group" aria-label="Pick an account">
        ${accounts.map((a) => `<button type="button" data-action="showAccount" data-group="${group}" data-id="${a.id}" aria-pressed="${a.id === chosen.id}">${esc(a.name)}</button>`).join('')}
      </div>` : ''}
      <span class="note">${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'} · ${rm(total)} in all</span>
    </div>
    ${accountCard(chosen)}`;
}

// ================= budget =================

// Money in during the month shown, where it came from, and what is left after spending.
function incomeSection(b, day) {
  const income = b.income ?? { total: 0, net: 0, sources: [] };
  const accounts = b.money?.accounts ?? [];
  return `
    <section class="card">
      <div class="card-head"><h2>Money in: ${rm(income.total)}</h2>${income.total ? chip(income.net >= 0 ? { text: `${rm(income.net)} left after spending`, tone: 'good' } : { text: `${rm(-income.net)} more out than in`, tone: 'warn' }) : ''}</div>
      ${income.sources.length ? `<ul class="list">${income.sources.map((s) => `<li><span>${esc(s.source)}</span><span class="end">${rm(s.amount)}</span></li>`).join('')}${income.apart ? `<li class="dim"><span>Minus the part that paid ${(b.year?.leaveOut ?? []).map(esc).join(' and ')}</span><span class="end">−${rm(income.apart)}</span></li>` : ''}</ul>`
        : '<p class="note">Nothing came in this month yet. Moving money between your own accounts does not count.</p>'}
      ${accounts.length ? fold('money-in', 'Add money in', `
        <form class="form" data-action="addMoneyIn">
          ${field('Amount (RM)', 'amount', 'required inputmode="decimal"')}
          ${field('From', 'note', 'maxlength="60" placeholder="Money from home, part-time job"', 'optional')}
          ${select('Into', 'account', accounts.map((a) => [String(a.id), a.name]))}
          ${field('Date', 'date', `type="date" value="${day}"`)}
          <button class="btn primary" type="submit">Add</button>
        </form>`) : '<p class="note">Add an account first, so the money has somewhere to go.</p>'}
    </section>`;
}

// The spending map: one block per category, sized by what it cost over the period chosen, with its places inside.
// Two layouts are drawn, a wide one for a laptop and a tall one for a phone; CSS shows the one that fits.
function mapLayout(map, kind) {
  const pc = (n, of) => `${((n / of) * 100).toFixed(3)}%`;
  const box = (r) => `left:${pc(r.x, map.width)};top:${pc(r.y, map.height)};width:${pc(r.w, map.width)};height:${pc(r.h, map.height)}`;
  return `<div class="spend-map ${kind}" style="aspect-ratio:${map.width} / ${map.height}" role="img" aria-label="Spending map. The same numbers are in the table below.">
    ${map.blocks.map((b) => `
      <div class="sm-cat c${b.colour}" style="${box(b)}" data-tip="${esc(b.category)}: ${rm(b.total)}${map.months > 1 ? `, about ${rm(b.perMonth)} a month` : ''}">
        ${b.labelled ? `<div class="sm-head"><strong>${esc(b.category)}</strong> <span>${rm(b.total)}</span></div>` : ''}
      </div>
      ${b.places.map((p) => `<div class="sm-place c${b.colour}" style="${box(p)}" data-tip="${esc(p.what)} · ${esc(b.category)}: ${rm(p.total)}, ${p.count}×">
        ${p.labelled ? `<span class="sm-name">${esc(p.what)}</span><span class="sm-value">${rm(p.total)}</span>` : ''}</div>`).join('')}`).join('')}
  </div>`;
}

function spendingMapCard(reducible, words) {
  const wide = presentSpendingMap(reducible, 1000, 520);
  if (!wide) return '';
  const tall = presentSpendingMap(reducible, 400, 640);
  return `
    <section class="card spend-map-card">
      <div class="card-head"><h2>Where your money goes</h2>${chip({ text: rm(wide.total), tone: '' })}</div>
      <p class="note">Covers ${esc(words)}, without ${wide.essential.length ? esc(wide.essential.join(' and ')) : 'essential categories'}.${wide.months > 1 ? ` About ${rm(wide.perMonth)} a month.` : ''} Bigger block, more money. Point at a block for its numbers.</p>
      <ul class="sm-legend" aria-label="Categories">
        ${wide.legend.map((l) => `<li><span class="sm-swatch c${l.colour}" aria-hidden="true"></span>${esc(l.category)} <span class="dim">${rm(l.total)}</span></li>`).join('')}
      </ul>
      ${mapLayout(wide, 'wide')}${mapLayout(tall, 'tall')}
      <details class="sm-table">
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th scope="col">Category</th><th scope="col">Place</th><th scope="col">Times</th><th scope="col">Total</th>${wide.months > 1 ? '<th scope="col">A month</th>' : ''}</tr></thead>
          <tbody>${wide.blocks.map((b) => b.places.map((p, i) => `<tr>${i === 0 ? `<th scope="rowgroup" rowspan="${b.places.length}">${esc(b.category)}<br><span class="dim">${rm(b.total)}</span></th>` : ''}
            <td>${esc(p.what)}</td><td>${p.count}</td><td>${rm(p.total)}</td>${wide.months > 1 ? `<td>${rm(p.perMonth)}</td>` : ''}</tr>`).join('')).join('')}</tbody>
        </table>
      </details>
    </section>`;
}

// What could be cut: spending outside the essential categories, over the period chosen.
function couldCut(r, words) {
  if (!r || r.total <= 0) return `<section class="card"><h2>Could cut</h2><p class="note">No spending outside your essential categories in ${esc(words)}.</p></section>`;
  const most = r.byCategory[0]?.amount || 1;
  return `
    <section class="card could-cut">
      <div class="card-head"><h2>Could cut: ${rm(r.total)}</h2>${chip({ text: words, tone: '' })}</div>
      <p class="note">Everything except ${r.essential.length ? esc(r.essential.join(' and ')) : 'the categories you mark as essential'}. Covers ${esc(words)}.${r.months > 1 ? ` About ${rm(r.perMonth)} a month.` : ''}</p>
      ${r.byCategory.slice(0, 6).map((c) => `
        <div class="bar-row">
          <div class="top"><strong>${esc(c.category)}</strong><span>${rm(c.amount)}${r.months > 1 ? ` <span class="note">· ${rm(c.perMonth)} a month</span>` : ''}</span></div>
          ${bar((c.amount / most) * 100, '')}
        </div>`).join('')}
      <h3>The places you pay most</h3>
      <ol class="list ranked">
        ${r.top.map((p) => `<li><span>${esc(p.what)} <span class="dim">· ${esc(p.category)} · ${p.count}× at about ${rm(p.average)}</span></span><span class="end">${rm(p.total)}</span></li>`).join('')}
      </ol>
    </section>`;
}

// Where the money adds up: each shop with every outlet and name the bank used put together, biggest first.
function brandCard(r, words) {
  if (!r?.brands?.length) return '';
  return `
    <section class="card brands month-table">
      <div class="card-head"><h2>Where it adds up</h2>${chip({ text: words, tone: '' })}</div>
      <p class="note">Every payment outside your essential categories in ${esc(words)}, put together by shop: each outlet and each way the bank writes the name counts as one shop. Exact totals.</p>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Spending by shop">
        <table>
          <thead><tr><th scope="col">Shop</th><th scope="col">Payments</th><th scope="col">Spent</th></tr></thead>
          <tbody>${r.brands.map((s) => `
            <tr><th scope="row"><strong>${esc(s.brand)}</strong> <span class="dim">· ${esc(s.category)}</span></th><td>${num(s.count)}</td><td><strong>${rm(s.total)}</strong></td></tr>
            ${s.names.slice(0, 4).map((n) => `<tr class="sub"><th scope="row"><span class="dim">↳ ${esc(n.what)}</span></th><td>${num(n.count)}</td><td>${rm(n.total)}</td></tr>`).join('')}`).join('')}
          </tbody>
        </table>
      </div>
    </section>`;
}

function adviceCard(advice, { save = 'saveAdvice', clear = 'clearAdvice', id = 'advice-edit', later = 'Later the AI helper will write this from your own numbers.' } = {}) {
  return `
    <section class="card advice">
      <div class="card-head"><h2>Advice</h2>${advice ? chip({ text: advice.by, tone: '' }) : ''}</div>
      ${advice ? `${advice.text.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => line.startsWith('- ')
          ? `<p class="advice-tip">${esc(line.slice(2))}</p>` : `<p>${esc(line)}</p>`).join('')}
        <p class="note">Written on ${esc(dayText(advice.on))}. ${later}</p>`
        : `<p class="note">No advice yet. ${later} You can write your own below.</p>`}
      ${fold(id, advice ? 'Change the advice' : 'Write advice', `
        <form class="form" data-action="${save}">
          <label class="field"><span>Advice (start a line with "- " for a tip)</span><textarea name="text" rows="8" maxlength="6000">${esc(advice?.text ?? '')}</textarea></label>
          <button class="btn primary" type="submit">Save advice</button>
          ${advice ? `<button type="button" class="link danger" data-action="${clear}">Remove the advice</button>` : ''}
        </form>`)}
    </section>`;
}

// Regular expenses: one press each. Suggestions come from the same place at the same amount at least twice.
function regularsCard(b) {
  const regulars = b.regulars ?? [];
  const suggested = b.suggestedRegulars ?? [];
  const rm2 = (n) => rm(n);
  return `
    <section class="card regulars">
      <h2>Quick add</h2>
      ${regulars.length ? `<div class="quick">
        ${regulars.map((r) => `
          <button type="button" data-action="spendRegular" data-id="${r.id}">
            <strong>${esc(r.name)}</strong><span>${rm2(r.amount)} · ${esc(r.category)}${r.account ? ` · ${esc(r.account)}` : ''}</span>
          </button>`).join('')}
      </div>` : '<p class="note">Save the things you pay for again and again, such as rent or your usual meal, and each is one press here.</p>'}
      ${suggested.length ? `
      <h3 class="label">Suggested from your spending</h3>
      <ul class="list">
        ${suggested.map((s, n) => `<li><span>${esc(s.name)} <span class="dim">· ${rm2(s.amount)} · ${s.count} times in 90 days · ${esc(s.category)}</span></span>
          <span class="end"><button type="button" class="link" data-action="saveSuggestedRegular" data-index="${n}">Save</button></span></li>`).join('')}
      </ul>` : ''}
      ${fold('add-regular', 'Add a regular expense', `
        <form class="form" data-action="addRegular">
          ${field('Name', 'name', 'required maxlength="60" placeholder="Rent"')}
          ${field('Amount (RM)', 'amount', 'required inputmode="decimal"')}
          ${select('Category', 'category', b.categories.map((c) => [c.name, c.name]))}
          ${b.money.accounts.length ? select('Paid from', 'accountId', [['', 'Not from an account'], ...b.money.accounts.map((a) => [String(a.id), a.name])]) : ''}
          <button class="btn primary" type="submit">Save</button>
        </form>`)}
      ${regulars.length ? fold('manage-regulars', 'Change your regular expenses', `
        <ul class="list">${regulars.map((r) => `<li><span>${esc(r.name)} <span class="dim">· ${rm2(r.amount)}</span></span><span class="end">${remove('removeRegular', `data-id="${r.id}"`, `Remove ${r.name}`)}</span></li>`).join('')}</ul>
        <p class="note">To change one, remove it and save it again. Removing it does not change any spending already added.</p>`) : ''}
    </section>`;
}

// Looking back over a period that ends with the month shown: totals, the map, what could be cut,
// advice, and what was spent each month on what.
function lookingBack(b, state) {
  const spans = b.spans ?? { '3m': b.reducible };
  const span = spans[state.expenseSpan] ? state.expenseSpan : DEFAULT_SPAN;
  const r = spans[span];
  if (!r) return '';
  const words = spanWords(span, r, b.monthName);
  const table = presentMonthlyTable(b.byMonth, r.from.slice(0, 7), b.month, r.essential);
  return `
    <section class="card looking-back">
      <div class="card-head"><h2>Looking back</h2>
        <div class="seg span-switch" role="group" aria-label="Period">
          ${EXPENSE_SPANS.map(([id, label]) => `<button type="button" data-action="setExpenseSpan" data-span="${id}" aria-pressed="${id === span}">${label}</button>`).join('')}
        </div></div>
      <div class="grid stats">
        <div><div class="label">Spent in ${esc(words)}</div><div class="big">${rm(r.spent)}</div>${span === 'month' ? '' : `<p class="note">About ${rm(r.spent / r.months)} a month</p>`}${apartNote(b, r.apart)}</div>
        <div><div class="label">Essential</div><div class="big">${rm(r.spent - r.total)}</div><p class="note">${r.essential.length ? esc(r.essential.join(', ')) : 'Nothing marked essential yet'}</p></div>
        <div><div class="label">Could cut</div><div class="big">${rm(r.total)}</div>${span === 'month' ? '' : `<p class="note">About ${rm(r.perMonth)} a month</p>`}</div>
      </div>
    </section>

    ${spendingMapCard(r, words)}

    ${brandCard(r, words)}

    <section class="grid wide">
      ${couldCut(r, words)}
      ${adviceCard(b.advice)}
    </section>

    ${monthTable(table, words, apartNote(b, r.apart))}`;
}

// What was spent each month, on what. Wide tables scroll sideways inside their card on a phone.
function monthTable(t, words, apart = '') {
  if (t.months.length === 0) return '';
  return `
    <section class="card month-table">
      <h2>Month by month</h2>
      <p class="note">Everything spent in ${esc(words)}, essential included, by category.</p>${apart}
      <div class="table-scroll" tabindex="0" role="region" aria-label="Spending month by month">
        <table>
          <thead><tr><th scope="col">Category</th>${t.months.map((m) => `<th scope="col">${esc(m.label)}</th>`).join('')}${t.months.length > 1 ? '<th scope="col">Total</th>' : ''}</tr></thead>
          <tbody>${t.rows.map((row) => `<tr><th scope="row">${esc(row.category)}${row.essential ? ' <span class="dim">(essential)</span>' : ''}</th>${row.cells.map((c) => `<td>${c ? rm(c) : '<span class="dim">-</span>'}</td>`).join('')}${t.months.length > 1 ? `<td><strong>${rm(row.total)}</strong></td>` : ''}</tr>`).join('')}</tbody>
          <tfoot><tr><th scope="row">Total</th>${t.months.map((m) => `<td><strong>${rm(m.total)}</strong></td>`).join('')}${t.months.length > 1 ? `<td><strong>${rm(t.total)}</strong></td>` : ''}</tr></tfoot>
        </table>
      </div>
    </section>`;
}

function expensesTab(b, state, isCurrent, spendDay) {
  return `
    ${periodNav('budget', b.monthName, isCurrent, 'month')}
    ${countSwitches(b)}
    <section class="grid stats" aria-label="Spending this month">
      <div class="card"><div class="label">Spent in ${esc(b.monthName)}</div><div class="big">${rm(b.spent)}</div>
        <p class="note">${b.hasLimit ? `${Math.round(b.spentPercent)}% of your ${rm(b.limit)} limit` : 'No monthly limit set'}</p>${apartNote(b, b.apartTotal)}</div>
      ${b.hasLimit ? `
      <div class="card"><div class="label">${b.over ? 'Over by' : 'Left'}</div><div class="big">${rm(Math.abs(b.left))}</div><p class="note">with ${b.daysLeft} ${b.daysLeft === 1 ? 'day' : 'days'} to go</p></div>
      <div class="card"><div class="label">Per day to stay inside</div><div class="big">${rm(b.perDay)}</div><p class="note">You have averaged ${rm(b.perDaySoFar)}</p></div>` : ''}
    </section>
    ${b.hasLimit ? `
    <section class="banner scallop ${b.tone}">
      <h2>${esc(b.verdict)}</h2>
      <p>${Math.round(b.monthPercent)}% of the month has passed and ${Math.round(b.spentPercent)}% of your limit is spent.</p>
      ${bar(b.spentPercent, b.tone, b.monthPercent)}
      <p>The triangle points at today.</p>
    </section>` : ''}

    ${regularsCard(b)}

    ${lookingBack(b, state)}

    <section class="grid wide">
      <div class="card">
        <h2>Categories</h2>
        ${b.categories.length === 0 ? '<p class="note">No categories yet. Add one, such as Food or Transport, to start recording spending.</p>' : b.categories.map((c) => `
          <div class="bar-row" data-tip="${esc(c.name)}: ${Math.round(c.percent)}% of its limit">
            <div class="top"><strong>${esc(c.name)}</strong><span>${rm(c.spent)}${c.limit > 0 ? ` <span class="note">of ${rm(c.limit)}</span>` : ''}</span></div>
            ${c.limit > 0 ? bar(c.percent, c.over ? 'warn' : '') : ''}
            <div class="rowline"><span class="note ${c.over ? 'warn' : ''}">${c.apart ? 'Kept apart: not in the totals' : c.limit <= 0 ? 'No limit' : c.over ? 'Over by ' + rm(c.spent - c.limit) : rm(c.left) + ' left'}</span>
              <span><button type="button" class="link essential" data-action="setEssential" data-id="${c.id}" data-essential="${!c.essential}" aria-pressed="${c.essential}">${c.essential ? 'Essential' : 'Mark essential'}</button>
              ${remove('deleteCategory', `data-id="${c.id}" data-confirm="Remove ${esc(c.name)} and all spending in it?"`, `Remove ${c.name}`)}</span></div>
          </div>`).join('')}
        <p class="note">Essential spending, such as rent and fees, is never listed under Could cut.</p>
        ${fold('limit', b.hasLimit ? 'Change the monthly limit' : 'Set the monthly limit', `
          <form class="form" data-action="saveBudgetLimit">
            ${field('Monthly limit (RM)', 'limit', `inputmode="decimal" value="${b.hasLimit ? plain(b.limit) : ''}"`, 'empty = add up the category limits')}
            <button class="btn primary" type="submit">Save limit</button>
          </form>`)}
        ${fold('add-category', 'Add a category', `
          <form class="form" data-action="addCategory">
            ${field('Name', 'name', 'required maxlength="30" placeholder="Food"')}
            ${field('Monthly limit (RM)', 'limit', 'inputmode="decimal"', 'optional')}
            <button class="btn primary" type="submit">Add</button>
          </form>`, b.categories.length === 0)}
      </div>

      <div class="card">
        <h2>Add spending</h2>
        ${b.categories.length === 0 ? '<p class="note">Add a category first.</p>' : `
        <form class="form" data-action="addSpending">
          ${field('What was it?', 'what', 'required maxlength="60"')}
          ${field('Amount (RM)', 'amount', 'required inputmode="decimal"')}
          ${select('Category', 'category', b.categories.map((c) => [c.name, c.name]))}
          ${b.money.accounts.length ? select('Paid from', 'accountId', [['', 'Not from an account'], ...b.money.accounts.map((a) => [String(a.id), a.name])]) : ''}
          ${field('Day', 'date', `type="date" required value="${spendDay}" min="${b.month}-01" max="${spendDay}"`)}
          <button class="btn primary" type="submit">Add</button>
        </form>`}
        <h2>Spending in ${esc(b.monthName.split(' ')[0])}</h2>
        ${spendingList(b, state)}
      </div>
    </section>`;
}

export function budgetView(state) {
  const b = state.views.budget ?? state.overview.budget;
  const isCurrent = !state.views.budget;
  const today = state.overview.today;
  // New spending goes on today, or on the last day of a past month being looked at. The user can change it.
  const spendDay = isCurrent ? today : lastDayOf(b.month);
  const tab = state.budgetTab ?? 'all';
  const head = pageHead('Budget', isCurrent ? `Day ${b.day} of ${b.days}.${b.hasLimit ? ` Your monthly limit is ${rm(b.limit)}.` : ''}` : `A past month.${b.hasLimit ? ` The limit is ${rm(b.limit)}.` : ''}`, mood('t-budget', 'Crab', b.mood));
  const body = tab === 'banking' ? `${accountTab(b, state, 'banking')}${periodNav('budget', b.monthName, isCurrent, 'month')}${incomeSection(b, spendDay)}`
    : tab === 'investing' ? accountTab(b, state, 'investing')
    : tab === 'expenses' ? expensesTab(b, state, isCurrent, spendDay)
    : overviewTab(b, state);
  return `
    ${head}
    ${moneyBanner(b.money)}
    ${budgetTabs(tab)}
    ${body}`;
}

// The spending list with its category filter. Kept apart so the budget screen above stays readable.
function spendingList(b, state) {
  if (b.recent.length === 0) return `<p class="note">Nothing recorded in ${esc(b.monthName)}.</p>`;
  const chosen = b.categories.some((c) => c.name === state.spendingCategory) ? state.spendingCategory : 'all';
  const s = presentSpending(b.recent, chosen, state.showAllSpending);
  return `
    <div class="row sorter"><label>Show
      <select data-choose="spendingCategory">
        <option value="all" ${chosen === 'all' ? 'selected' : ''}>All categories</option>
        ${b.categories.map((c) => `<option value="${esc(c.name)}" ${c.name === chosen ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
      </select></label>
      <span class="note">${s.count} ${s.count === 1 ? 'entry' : 'entries'} · ${rm(s.total)}</span></div>
    ${s.count === 0 ? '<p class="note">Nothing in this category this month.</p>' : `<ul class="list">
          ${s.rows.map((x) => `
            <li><span>${esc(x.what)} <span class="dim">· ${esc(x.category)} · ${esc(dayText(x.date))}${x.account ? ` · ${esc(x.account)}` : ''}</span></span>
            <span class="end">${rm(x.amount)} ${remove('deleteSpending', `data-id="${x.id}"`, `Remove ${x.what}`)}</span></li>`).join('')}
        </ul>`}
    ${s.hidden > 0 ? `<button type="button" class="link" data-action="toggleAllSpending">Show all ${s.count}</button>`
      : state.showAllSpending && s.count > 10 ? '<button type="button" class="link" data-action="toggleAllSpending">Show the newest 10</button>' : ''}`;
}

// ================= food =================

export function foodView(state) {
  const f = state.views.food ?? state.overview.food;
  const isCurrent = !state.views.food;
  const when = isCurrent ? 'today' : `on ${dayText(f.date)}`;
  const tab = FOOD_TABS.some(([id]) => id === state.foodTab) ? state.foodTab : 'today';
  const tabs = FOOD_TABS.filter(([id]) => FOOD_TAB_VIEWS[id]);
  return `
    ${pageHead('Food', f.hasTargets ? `Your daily targets are ${num(f.targetKcal)} kcal${f.targetProtein ? ` and ${num(f.targetProtein)} g of protein` : ''}.` : 'Set your own daily targets to get a verdict.', mood('t-food', 'Joel', f.mood))}
    <div class="seg food-tabs" role="group" aria-label="Food sections">
      ${tabs.map(([id, label]) => `<button type="button" data-action="setFoodTab" data-tab="${id}" aria-pressed="${tab === id}">${label}</button>`).join('')}
    </div>
    ${(FOOD_TAB_VIEWS[tab] ?? foodToday)(f, state, isCurrent, when)}`;
}

// Today: the day's numbers, logging, quick add, reading a picture, and what was logged.
function foodToday(f, state, isCurrent, when) {
  const groups = groupPresets(f.presets);
  return `
    ${periodNav('food', isCurrent ? `Today, ${dayText(f.date)}` : dayText(f.date), isCurrent, 'day')}
    ${f.hasTargets ? `
    <section class="grid wide" aria-label="Today so far">
      <div class="card">
        <div class="card-head"><h2>Calories</h2>${chip({ text: f.verdict, tone: f.tone })}</div>
        <div class="big">${num(f.kcal)} kcal</div>
        ${bar(f.percent, f.over ? 'warn' : '')}
        <p class="note ${f.over ? 'warn' : ''}">${f.over ? `Over your ${num(f.targetKcal)} kcal target by ${num(-f.left)}` : `${num(f.left)} kcal left of ${num(f.targetKcal)}`}</p>
      </div>
      ${f.targetProtein > 0 ? `
      <div class="card">
        <div class="card-head"><h2>Protein</h2>${chip(f.proteinLeft > 0 ? { text: 'Short so far', tone: 'warn' } : { text: 'Target reached', tone: 'good' })}</div>
        <div class="big">${num(f.protein)} g</div>
        ${bar(f.proteinPercent, f.proteinLeft > 0 ? 'warn' : '')}
        <p class="note ${f.proteinLeft > 0 ? 'warn' : ''}">${f.proteinLeft > 0 ? `${num(f.proteinLeft)} g short of ${num(f.targetProtein)} g` : `${num(f.targetProtein)} g target reached`}</p>
      </div>` : ''}
    </section>` : ''}

    <section class="card">
      <h2>Quick add</h2>
      <div class="row">${select('Add to', 'quickMeal', MEALS, 'Snack')}</div>
      ${f.foods.length ? `
      <h3 class="label">Your meals</h3>
      <div class="quick">
        ${f.foods.map((q) => `
          <button type="button" data-action="quickAddFood" data-id="${q.id}">
            <strong>${esc(q.name)}</strong><span>${num(q.kcal)} kcal · ${num(q.protein)} g protein</span>
          </button>`).join('')}
      </div>` : '<p class="note">Every meal you log is saved here, so the next time it is one press.</p>'}
      ${groups.map((g) => fold(`presets-${g.name.toLowerCase().replace(/[^a-z]+/g, '-')}`, `Common meals: ${g.name}`, `
        <div class="quick">
          ${g.meals.map((q) => `
            <button type="button" data-action="quickAddPreset" data-name="${esc(q.name)}">
              <strong>${esc(q.name)}</strong><span>about ${num(q.kcal)} kcal · ${num(q.protein)} g protein</span>
            </button>`).join('')}
        </div>
        <p class="note">Rough numbers for a usual portion, not official ones. A meal you log is saved as yours, and you can log it again with your own numbers to correct it.</p>`)).join('')}
      ${f.foods.length ? fold('manage-foods', 'Change your meals', `
        <ul class="list">
          ${f.foods.map((q) => `<li><span>${esc(q.name)} <span class="dim">· ${num(q.kcal)} kcal</span></span>
            <span class="end">${remove('forgetFood', `data-id="${q.id}"`, `Remove ${q.name} from your meals`)}</span></li>`).join('')}
        </ul>
        <p class="note">To change a meal's numbers, log it again with the new numbers. Removing a meal here does not change anything you already logged.</p>`) : ''}
    </section>

    <section class="grid wide">
      <div class="card">
        <h2>Log food</h2>
        <form class="form" data-action="logFood">
          ${field('Food', 'food', 'required maxlength="60" placeholder="Nasi lemak"')}
          ${field('Calories (kcal)', 'kcal', 'required inputmode="decimal"')}
          ${field('Protein (g)', 'protein', 'inputmode="decimal"', 'optional')}
          ${select('Meal', 'meal', MEALS, 'Snack')}
          <div class="field tick"><label><input type="checkbox" name="remember" checked> Save to my meals</label></div>
          <button class="btn primary" type="submit">Log</button>
        </form>
      </div>
      ${foodPictureCard(f, state)}
    </section>

    <section class="card">
      <h2>Logged ${when}</h2>
      ${f.log.length === 0 ? `<p class="note">Nothing logged ${when}.</p>` : `<ul class="list">
        ${f.log.map((e) => `
          <li><span><strong>${esc(e.food)}</strong> <span class="dim">· ${esc(e.meal)}</span></span>
          <span class="end">${num(e.kcal)} kcal <span class="dim">· ${num(e.protein)} g</span> ${remove('deleteFood', `data-id="${e.id}"`, `Remove ${e.food}`)}</span></li>`).join('')}
      </ul>`}
    </section>

    <section class="card">
      ${fold('food-targets', f.hasTargets ? 'Change your daily targets' : 'Set your daily targets', `
        <form class="form" data-action="saveFoodTargets">
          ${field('Calories (kcal)', 'kcal', `required inputmode="decimal" value="${f.targetKcal || ''}"`)}
          ${field('Protein (g)', 'protein', `inputmode="decimal" value="${f.targetProtein || ''}"`, 'optional')}
          <button class="btn primary" type="submit">Save targets</button>
        </form>`, !f.hasTargets)}
    </section>`;
}

// Read a meal from a photo or a nutrition label. The AI reads; the user checks every row before it is saved.
function foodPictureCard(f, state) {
  const items = state.foodImport;
  if (items) {
    return `
      <div class="card">
        <h2>Check what was read</h2>
        ${items.length === 0 ? '<p class="note">No food could be read from that picture. Try a clearer photo, or the label.</p>' : `
        <form class="form" data-action="confirmFoodImport">
          ${items.map((it, i) => `
            <fieldset class="import-row">
              <label class="tick"><input type="checkbox" name="keep-${i}" checked> Keep</label>
              ${field('Food', `food-${i}`, `required maxlength="60" value="${esc(it.food)}"`)}
              ${field('kcal', `kcal-${i}`, `required inputmode="decimal" value="${it.kcal}"`)}
              ${field('Protein (g)', `protein-${i}`, `inputmode="decimal" value="${it.protein}"`)}
            </fieldset>`).join('')}
          ${select('Meal', 'meal', MEALS, 'Snack')}
          <button class="btn primary" type="submit">Log the kept rows</button>
        </form>`}
        <button type="button" class="link" data-action="cancelFoodImport">Cancel</button>
      </div>`;
  }
  return `
    <div class="card">
      <h2>From a photo or label</h2>
      ${f.ai ? `
      <form class="form" data-action="readFoodPicture">
        <label class="field"><span>A photo of the meal, or its nutrition label</span><input type="file" name="picture" accept="image/png,image/jpeg,image/webp" required></label>
        <button class="btn primary" type="submit">Read it</button>
      </form>
      <p class="note">The AI helper reads the picture and suggests the calories and protein. Nothing is saved until you have checked them.</p>`
      : '<p class="note">This needs the AI helper, which is off: there is no Gemini key yet. It comes with v0.6 (see docs/handoff/gemini-setup.md). Everything else on this screen works without it.</p>'}
    </div>`;
}

// Targets worked out from the weight goal. They are only suggested: "Use these" saves them as the targets.
const ACTIVITY_CHOICES = [['low', 'Low: mostly sitting, under 5,000 steps'], ['light', 'Light: some walking, 2 to 3 workouts a week'], ['moderate', 'Moderate: active most days'], ['high', 'High: hard training most days']];
const PACE_WORDS = { realistic: ['Realistic pace', 'good'], aggressive: ['Aggressive pace', 'warn'], 'too fast': ['Too fast to be safe', 'warn'], none: ['Nothing to lose', ''] };
function goalTargetsCard(f, state) {
  const g = state.goalPlan;
  const p = f.profile ?? {};
  return `
    <section class="card goal-targets">
      <h2>Targets from your goal</h2>
      <p class="note">Worked out from your weight, your height and your goal weight on Health. The app only suggests: nothing changes until you press "Use these".</p>
      <form class="form" data-action="goalTargets">
        ${field('Age', 'age', `required inputmode="numeric" value="${p.age ?? ''}"`)}
        ${select('Sex (the formula differs)', 'sex', [['male', 'Male'], ['female', 'Female']], p.sex ?? 'male')}
        ${select('How active you are', 'activity', ACTIVITY_CHOICES, p.activity ?? 'light')}
        ${field('Weeks to reach your goal', 'weeks', `required inputmode="numeric" value="${p.weeks ?? ''}"`)}
        <button class="btn primary" type="submit">Work it out</button>
      </form>
      ${g ? `
      <div class="goal-result">
        <div class="card-head"><h3>${num(g.toLose)} kg in ${g.profile.weeks} weeks: ${num(g.weekly * 1000) / 1000} kg a week</h3>${chip({ text: PACE_WORDS[g.pace][0], tone: PACE_WORDS[g.pace][1] })}</div>
        <p>About <strong>${num(g.calories)} kcal</strong> and <strong>${num(g.protein)} g of protein</strong> a day. You burn about ${num(g.maintenance)} kcal a day now.</p>
        ${g.floorUsed ? `<p class="note warn">Reaching it by then would need fewer calories than is safe, so this uses a floor of ${num(g.calories)} kcal. At that, expect to get there later.</p>` : ''}
        ${g.pace !== 'realistic' && g.pace !== 'none' ? `<p class="note">A steady 0.75% of your weight a week would take about ${g.steadyWeeks} weeks for the same ${num(g.toLose)} kg, and keeps more muscle.</p>` : ''}
        <button type="button" class="btn primary" data-action="useGoalTargets">Use these as my targets</button>
        <p class="note">Estimates from a standard formula, not medical advice.</p>
      </div>` : ''}
    </section>`;
}

// Progress: today, this week and this month, and advice.
function foodProgress(f, state) {
  const cards = presentFoodPeriods(f.periods, { kcal: f.targetKcal, protein: f.targetProtein });
  return `
    <section class="grid stats" aria-label="How it is going">
      ${cards.map((c) => `<div class="card ${c.tone}"><div class="label">${esc(c.title)}</div><div class="big">${esc(c.big)}</div><p class="note">${esc(c.note)}</p></div>`).join('')}
    </section>
    ${f.hasTargets ? '' : emptyCard('Set your daily targets', 'With a calorie target, and a protein target if you want one, each day, week and month says whether you are on track. Work them out from your goal below, or set them on the Today tab.')}
    ${goalTargetsCard(f, state)}
    ${adviceCard(f.advice, { save: 'saveFoodAdvice', clear: 'clearFoodAdvice', id: 'food-advice-edit', later: 'Later the AI helper will write this from your food, workouts and health.' })}`;
}

// What to eat today: what is left of the day, and quick home-cooked recipes for the kitchen you have.
function foodEat(f, state) {
  const p = f.plan;
  const meal = state.eatMeal ?? mealForHour(new Date().getHours());
  const rm2 = (n) => `RM ${Number(n).toFixed(2)}`;
  const recipeCard = (r) => `
    <article class="card recipe">
      <div class="card-head"><h3>${esc(r.name)}</h3>${chip({ text: `${num(r.kcal)} kcal · ${num(r.protein)} g`, tone: r.fits ? 'good' : 'warn' })}</div>
      <p class="note">${esc(r.why.join(' · '))}. ${r.minutes} min${r.equipment.length ? ` · ${esc(r.equipment.join(', '))}` : ' · no cooking'}${r.lacks.length && !p.kitchenKnown ? '' : ''}</p>
      <p class="note">About ${rm2(r.cost)} a serving${r.missing.length ? `. To buy: ${esc(r.missing.map((x) => `${x.item} (${rm2(x.cost)})`).join(', '))}` : ''}.</p>
      ${fold(`recipe-${r.id}`, 'Ingredients and steps', `
        <ul class="list">${r.ingredients.map((x) => `<li><span>${esc(x.item)} <span class="dim">· ${esc(x.amount)}</span></span><span class="end">${rm2(x.cost)}</span></li>`).join('')}</ul>
        <ol class="steps">${r.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>`)}
      <button type="button" class="btn" data-action="logRecipe" data-id="${esc(r.id)}" data-meal="${meal}">I made this: log it as ${meal.toLowerCase()}</button>
    </article>`;
  const left = p.hasTargets
    ? `${num(Math.max(0, p.left.kcal))} kcal${p.left.protein > 0 ? ` and ${num(p.left.protein)} g of protein` : ''} left today`
    : 'No daily target set, so every recipe is shown';
  return `
    <section class="banner ${p.hasTargets && p.left.kcal <= 0 ? 'warn' : 'good'}">
      <h2>${esc(left)}</h2>
      <p>${p.workedOut ? 'You worked out today, so protein-rich meals come first. ' : ''}${p.kitchenKnown ? 'Only recipes your kitchen can make are shown first.' : 'Tick your equipment and ingredients on the Kitchen tab, and these suggestions follow what you have.'}</p>
    </section>
    <div class="seg meal-switch" role="group" aria-label="Which meal">
      ${MEAL_TIMES.map((m) => `<button type="button" data-action="setEatMeal" data-meal="${m}" aria-pressed="${m === meal}">${m}</button>`).join('')}
    </div>
    <h2 class="section-title">${meal} ideas</h2>
    ${p.skipped ? `<p class="note">${p.skipped} ${p.skipped === 1 ? 'recipe is' : 'recipes are'} hidden because ${p.skipped === 1 ? 'it needs' : 'they need'} a food you do not eat.</p>` : ''}
    <p class="note">Home cooking only, 20 minutes or less. All halal: buy meat, cheese and sauces with a halal logo.</p>
    <section class="grid wide recipes">${recipesFor(p.recipes, meal).map(recipeCard).join('') || '<p class="note">Nothing for this meal with your kitchen yet.</p>'}</section>
    ${recipesFor(p.needsEquipment, meal).length ? fold('recipes-more', `With more equipment (${recipesFor(p.needsEquipment, meal).length})`, `
      <section class="grid wide recipes">${recipesFor(p.needsEquipment, meal).map((r) => recipeCard({ ...r, why: [`needs ${r.lacks.join(' and ')}`, ...r.why] })).join('')}</section>`) : ''}
    <p class="note">Calories, protein and prices are estimates for the amounts listed. Prices are usual Malaysian supermarket prices and change by shop and week.</p>`;
}

// The kitchen: the equipment and ingredients you have. "What to eat" follows it.
function foodKitchen(f) {
  const k = f.plan.kitchen;
  const box = (prefix, name, on) => `<label class="tick"><input type="checkbox" name="${prefix}:${esc(name)}" ${on ? 'checked' : ''}> ${esc(name)}</label>`;
  return `
    <section class="card kitchen">
      <h2>Your kitchen</h2>
      <p class="note">Tick what you have. "What to eat" then shows the recipes you can make first, and what you would need to buy for the others.</p>
      <form class="form" data-action="saveKitchen">
        <h3 class="label">Equipment</h3>
        <div class="ticks">${f.plan.equipment.map((e) => box('equipment', e, k.equipment.includes(e))).join('')}</div>
        <h3 class="label">Ingredients you usually have</h3>
        <div class="ticks">${f.plan.ingredients.map((x) => box('pantry', x, k.pantry.includes(x))).join('')}</div>
        <button class="btn primary" type="submit">Save kitchen</button>
      </form>
    </section>
    <section class="card">
      <h2>Your preferences</h2>
      <form class="form" data-action="savePreferences">
        ${field('Foods I do not eat (separate with commas)', 'avoid', `maxlength="300" value="${esc((f.plan.preferences.avoid ?? []).join(', '))}" placeholder="cucumber, pickles, noodles"`)}
        ${select('What matters most', 'priority', [['protein', 'High protein'], ['cost', 'Cheapest'], ['time', 'Quickest']], f.plan.preferences.priority ?? 'protein')}
        <button class="btn primary" type="submit">Save preferences</button>
      </form>
      <p class="note">A food you do not eat is left out where it is only a side, and recipes that need it are not suggested. Quick add hides common meals named after it.</p>
    </section>`;
}

// Which tabs exist, and what each one shows.
// Places: food places on a map around home, split by halal status and price, with the visits found in your payments.
// Pressing a pin or a name opens the place: its Google Maps page, its source, and moving or hiding it on the map.
function foodPlaces(f, state) {
  const d = f.places;
  if (!d) return emptyCard('Places', 'The places list did not load. Reload the page.');
  const filters = state.places;
  const map = presentPlacesMap(d, filters);
  const shown = filterPlaces(d.places, filters);
  const hidden = d.places.filter((p) => p.hidden);
  const selected = d.places.find((p) => p.name === filters.selected) ?? null;
  const moving = d.places.find((p) => p.name === filters.moving) ?? null;
  const pressed = (key, id) => (key === 'halal' ? (id === 'all' ? filters.halal.length === 0 : filters.halal.includes(id)) : filters[key] === id);
  const seg = (key, list, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([id, text]) =>
    `<button type="button" data-action="setPlaceFilter" data-key="${key}" data-value="${esc(id)}" aria-pressed="${pressed(key, id)}">${esc(text)}</button>`).join('')}</div>`;
  const halalChip = (p) => chip({ text: HALAL_WORDS[p.halal].text, tone: HALAL_WORDS[p.halal].tone });
  const open = (p, text = esc(p.name)) => `<button type="button" class="link" data-action="selectPlace" data-name="${esc(p.name)}">${text}</button>`;
  const pos = (pt) => `left:${pt.x.toFixed(3)}%;top:${pt.y.toFixed(3)}%`;
  const visited = d.places.filter((p) => p.visits > 0);
  const w = map.window;
  return `
    <section class="card places-card">
      <div class="card-head"><h2>Food places</h2>${chip({ text: `${map.count} shown`, tone: '' })}</div>
      <p class="note">${d.centre.isHome ? 'The square is centred on your home' : `No home set yet, so the square is centred on ${esc(d.area.name)}`}. It reaches ${esc(d.edge.name)} in each direction, about ${(Math.round(d.halfKm * 10) / 10).toFixed(1)} km. For now only ${esc(d.area.name)} is filled in. The list was last checked on ${dayText(d.checked)}.</p>
      ${seg('view', PLACE_VIEWS, 'Map view')}
      ${seg('halal', HALAL_FILTERS, 'Halal status')}
      <p class="note">Pick more than one halal status to see them together. All clears them.</p>
      ${seg('price', PRICE_FILTERS, 'Price')}
      ${moving ? `<p class="note warn place-moving">Press the map where <strong>${esc(moving.name)}</strong> is. <button type="button" class="link" data-action="setPlaceFilter" data-key="moving" data-value="">Cancel</button></p>` : ''}
      <div class="place-map${moving ? ' moving' : ''}" style="aspect-ratio:${map.aspect}" role="img" aria-label="Map of food places. The same places are in the lists below."
        ${moving ? `data-place-move="${esc(moving.name)}" data-z="${map.z}" data-left="${w.left}" data-top="${w.top}" data-width="${w.width}" data-height="${w.height}"` : ''}>
        ${map.tiles.map((t) => `<img class="pm-tile" src="${t.url}" alt="" loading="lazy" referrerpolicy="origin" style="left:${t.x.toFixed(3)}%;top:${t.y.toFixed(3)}%;width:${t.w.toFixed(3)}%;height:${t.h.toFixed(3)}%">`).join('')}
        ${map.square ? `<div class="pm-square" style="left:${map.square.x.toFixed(3)}%;top:${map.square.y.toFixed(3)}%;width:${map.square.w.toFixed(3)}%;height:${map.square.h.toFixed(3)}%"></div>` : ''}
        ${map.mall ? `<div class="pm-mall" style="${pos(map.mall)}" data-tip="${esc(d.area.name)}"></div>` : ''}
        ${map.home ? `<div class="pm-home" style="${pos(map.home)}" data-tip="Home">Home</div>` : ''}
        ${map.pins.map((p) => p.place
          ? `<button type="button" class="pm-pin c${p.colour}${p.estimated ? ' estimated' : ''}${p.place.name === filters.selected ? ' selected' : ''}" style="${pos(p)}" data-action="selectPlace" data-name="${esc(p.place.name)}"
              aria-label="${esc(p.place.name)}" data-tip="${esc(p.place.name)} · ${p.text}${p.place.price ? ` · ${p.place.price}` : ''}${p.estimated ? ' · spot estimated' : ''}">${p.mark}</button>`
          : `<button type="button" class="pm-area" style="${pos(p)}" data-action="setPlaceFilter" data-key="view" data-value="close" data-tip="${esc(p.label)}: ${p.count} places. Press to see them.">${p.count}</button>`).join('')}
        <p class="pm-credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors</p>
      </div>
      ${map.view === 'close' ? `<p class="note">A solid pin is at the place's own spot. A faded pin is an estimate: it sits around ${esc(d.area.name)}, the places you visit most nearest the middle. Press a pin to open the place, and move it if you know where it is.</p>` : ''}
      ${selected ? placeCard(selected) : ''}
      <ul class="sm-legend" aria-label="Halal status">
        ${Object.entries(HALAL_WORDS).map(([key, hw]) => `<li><span class="pm-key c${hw.colour}" aria-hidden="true">${hw.mark}</span>${hw.text} <span class="dim">${d.counts[key] ?? 0}</span></li>`).join('')}
      </ul>
      <p class="note">Price: $ ${PRICE_WORDS.$}, $$ ${PRICE_WORDS.$$}, $$$ ${PRICE_WORDS.$$$}. Estimates.</p>
    </section>

    <section class="grid stats" aria-label="Your food places">
      <div class="card"><div class="label">Places you have paid at</div><div class="big">${num(d.visited.places)}</div><p class="note">of ${num(d.open)} here</p></div>
      <div class="card"><div class="label">Visits</div><div class="big">${num(d.visited.visits)}</div><p class="note">from your payments</p></div>
      <div class="card"><div class="label">Spent there</div><div class="big">${rm(d.visited.spent)}</div></div>
      <div class="card"><div class="label">Halal certified</div><div class="big">${num(d.counts.certified)}</div><p class="note">${num(d.counts.muslimFriendly)} more Muslim-friendly</p></div>
    </section>

    <section class="card">
      <h2>Where you go</h2>
      ${visited.length ? `<ol class="list ranked">
        ${visited.map((p) => `<li><span>${open(p)} ${p.closed ? chip({ text: 'Closed', tone: 'warn' }) : halalChip(p)} <span class="dim">· ${p.visits}× · about ${rm(p.average)} each · last ${dayText(p.last)}</span></span><span class="end">${rm(p.spent)}</span></li>`).join('')}
      </ol>` : '<p class="note">None of your payments name a place on this list yet.</p>'}
      <p class="note">Found by the name on each bank or e-wallet payment. Food delivery and payments with no shop name are not counted. A place that has closed stays here, but leaves the map.</p>
    </section>

    <section class="card">
      <h2>Your home</h2>
      <p class="note">The map is centred on it. It is kept only in this app's database on your laptop, never in the code.</p>
      <form class="form" data-action="saveHome">
        ${field('Home (latitude, longitude)', 'home', `required inputmode="decimal" placeholder="3.0647, 101.6088"${d.centre.isHome ? ` value="${d.centre.lat}, ${d.centre.lng}"` : ''}`)}
        <button class="btn primary" type="submit">Save home</button>
        <button class="btn" type="button" data-action="useMyLocation">Use my location</button>
        ${d.centre.isHome ? '<button class="btn" type="button" data-action="clearHome">Remove home</button>' : ''}
      </form>
      <p class="note">In Google Maps, press and hold on your home and copy the two numbers it shows.</p>
    </section>

    <section class="card">
      <h2>All places ${chip({ text: `${shown.length}`, tone: '' })}</h2>
      ${shown.length ? `<ul class="list">
        ${shown.map((p) => `<li><span>${open(p, `<strong>${esc(p.name)}</strong>`)} ${halalChip(p)}<br><span class="dim">${esc(p.kind)}${p.price ? ` · ${p.price}` : ' · price not known yet'}${p.basis ? ` · ${BASIS_WORDS[p.basis]}` : ''}</span></span><span class="end">${p.visits ? `${p.visits}×` : ''}</span></li>`).join('')}
      </ul>` : '<p class="note">No place matches these filters.</p>'}
      ${hidden.length ? fold('hidden-places', `Hidden from the map (${hidden.length})`, `<ul class="list">${hidden.map((p) => `<li><span>${esc(p.name)}</span><span class="end"><button type="button" class="link" data-action="editPlace" data-name="${esc(p.name)}" data-change="reset">Show again</button></span></li>`).join('')}</ul>`) : ''}
      <p class="note">A halal certificate belongs to one outlet, not the brand. Check the certificate on the wall or in the Verify Halal app before you rely on it.</p>
    </section>`;
}

// One place, opened from its pin or its name.
function placeCard(p) {
  return `
      <article class="place-detail" aria-label="${esc(p.name)}">
        <div class="card-head"><h3>${esc(p.name)}</h3><button type="button" class="link" data-action="selectPlace" data-name="">Close</button></div>
        <p>${chip({ text: HALAL_WORDS[p.halal].text, tone: HALAL_WORDS[p.halal].tone })} <span class="dim">${esc(p.kind)}${p.price ? ` · ${p.price} (${PRICE_WORDS[p.price]})` : ' · price not known yet'}</span></p>
        <p class="note">${p.basis ? BASIS_WORDS[p.basis] : 'Halal status not checked yet'}.${p.note ? ` ${esc(p.note)}` : ''}${p.where ? ` ${esc(p.where)}.` : ''}</p>
        <p class="note">${p.moved ? 'You put it on the map.' : p.exact ? 'Its spot is from OpenStreetMap.' : 'Its spot on the map is an estimate.'}${p.visits ? ` You have paid here ${p.visits} times, ${rm(p.spent)} in all.` : ''}</p>
        <div class="place-actions">
          <a class="btn primary" href="${googleMapsUrl(p)}" target="_blank" rel="noopener">Open in Google Maps</a>
          ${p.source ? `<a class="btn" href="${esc(p.source)}" target="_blank" rel="noopener">Halal source</a>` : `<span class="note">Added from what you told us on ${dayText(p.reported)}.</span>`}
          <button type="button" class="btn" data-action="setPlaceFilter" data-key="moving" data-value="${esc(p.name)}">Move on the map</button>
          ${p.moved ? `<button type="button" class="btn" data-action="editPlace" data-name="${esc(p.name)}" data-change="reset">Use the first spot again</button>` : ''}
          <button type="button" class="btn" data-action="editPlace" data-name="${esc(p.name)}" data-change="hide">Hide from the map</button>
        </div>
      </article>`;
}

const FOOD_TAB_VIEWS = { today: foodToday, progress: foodProgress, eat: foodEat, kitchen: foodKitchen, places: foodPlaces };

// ================= health =================

// The Health screen itself is in healthView.js. These two parts are used there:
// today's numbers (on the Tracker) and the log of charts, workouts and targets (on Physical, Log).
export function healthNumbers(h, isCurrent) {
  const when = isCurrent ? 'today' : `on ${dayText(h.date)}`;
  return `
    <section class="grid stats" aria-label="Today">
      <div class="card">
        <div class="card-head"><div class="label">Steps ${when}</div>${h.steps === null || !h.stepTarget ? '' : chip(h.stepsOk ? { text: 'Target reached', tone: 'good' } : { text: 'Behind', tone: 'warn' })}</div>
        <div class="big">${h.steps === null ? '—' : num(h.steps)}</div>
        ${h.steps !== null && h.stepTarget ? bar(h.steps / h.stepTarget * 100) : ''}
        <p class="note">${h.steps === null ? (isCurrent ? 'Not logged yet' : 'Not logged') : !h.stepTarget ? 'No target set' : h.stepsOk ? 'Target reached' : `${num(h.stepsLeft)} short of your ${num(h.stepTarget)} target`}</p>
      </div>
      <div class="card">
        <div class="card-head"><div class="label">${isCurrent ? 'Sleep last night' : `Sleep before ${dayText(h.date)}`}</div>${h.sleepMinutes === null || !h.sleepTargetMinutes ? '' : chip(h.sleepShort > 0 ? { text: 'Under target', tone: 'warn' } : { text: 'Target reached', tone: 'good' })}</div>
        <div class="big">${h.sleepMinutes === null ? '—' : hm(h.sleepMinutes)}</div>
        <p class="note ${h.sleepShort > 0 ? 'warn' : ''}">${h.sleepMinutes === null ? (isCurrent ? 'Not logged yet' : 'Not logged') : !h.sleepTargetMinutes ? 'No target set' : h.sleepShort > 0 ? `${hm(h.sleepShort)} under your ${hm(h.sleepTargetMinutes)} target` : 'Target reached'}</p>
      </div>
      <div class="card">
        <div class="label">Resting heart rate</div>
        <div class="big">${h.restingHr === null ? '—' : `${h.restingHr} bpm`}</div>
        <p class="note">${h.restingHrWeek === null ? 'Not logged this week' : `This week's average is ${h.restingHrWeek} bpm`}</p>
      </div>
      <div class="card">
        <div class="card-head"><div class="label">Water ${when}</div>${h.waterMl === null || !h.waterTarget ? '' : chip(h.waterLeft === 0 ? { text: 'Target reached', tone: 'good' } : { text: `${litres(h.waterLeft)} to go`, tone: '' })}</div>
        <div class="big">${h.waterMl === null ? '—' : litres(h.waterMl)}</div>
        ${h.waterMl !== null && h.waterTarget ? bar(h.waterMl / h.waterTarget * 100) : ''}
        <div class="row">
          <button type="button" class="btn quiet" data-action="addWater" data-ml="250">+ 250 ml</button>
          <button type="button" class="btn quiet" data-action="addWater" data-ml="500">+ 500 ml</button>
        </div>
      </div>
      <div class="card">
        <div class="label">Body weight</div>
        <div class="big">${h.weight.latest === null ? '—' : `${plain(h.weight.latest.kg)} kg`}</div>
        ${h.weight.bmi === null ? '' : `<p class="note">BMI ${plain(h.weight.bmi)} at ${h.weight.heightCm} cm</p>`}
        <p class="note">${h.weight.latest === null ? 'Not logged yet'
          : [h.weight.latest.date === h.date ? 'Weighed this day' : `Last weighed ${dayText(h.weight.latest.date)}`,
             h.weight.change30 === null ? '' : `${signed(h.weight.change30)} in 30 days`,
             h.weight.toGoal === null ? '' : h.weight.toGoal === 0 ? 'At your goal' : `${plain(Math.abs(h.weight.toGoal))} kg ${h.weight.toGoal > 0 ? 'above' : 'below'} your goal`].filter(Boolean).join(' · ')}</p>
      </div>
    </section>

    <section class="card">
      <h2>Numbers for ${isCurrent ? 'today' : dayText(h.date)}</h2>
      <form class="form" data-action="saveToday">
        ${field('Steps', 'steps', `inputmode="numeric" value="${h.steps ?? ''}"`)}
        ${field('Sleep: hours', 'sleepHours', `inputmode="numeric" value="${h.sleepMinutes === null ? '' : Math.floor(h.sleepMinutes / 60)}"`)}
        ${field('Sleep: minutes', 'sleepMinutes', `inputmode="numeric" value="${h.sleepMinutes === null ? '' : h.sleepMinutes % 60}"`)}
        ${field('Resting heart rate (bpm)', 'restingHr', `inputmode="numeric" value="${h.restingHr ?? ''}"`)}
        ${field('Body weight (kg)', 'weightKg', `inputmode="decimal" value="${h.weightKg ?? ''}"`)}
        ${field('Water (ml)', 'waterMl', `inputmode="numeric" value="${h.waterMl ?? ''}"`)}
        <button class="btn primary" type="submit">Save</button>
      </form>
    </section>`;
}

export function healthLog(h, isCurrent) {
  const clock = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
  const stepsMax = Math.max(10000, h.stepTarget, ...h.week.map((d) => d.steps ?? 0));
  const sleepMax = Math.max(540, h.sleepTargetMinutes, ...h.week.map((d) => d.sleepMinutes ?? 0));
  return `
    <section class="grid wide">
      <div class="card">
        <h2>Steps this week</h2>
        ${h.stepsAverage === null ? '' : `<p class="note">Average ${num(h.stepsAverage)} a day on the days logged</p>`}
        ${columns(h.week.map((d) => ({ name: d.name, value: d.steps, today: d.today })), stepsMax, h.stepTarget, num, 'steps')}
        <div class="legend"><span><i></i>Earlier days</span><span><i class="today"></i>Today</span>${h.stepTarget ? `<span><i class="dash"></i>Your target: ${num(h.stepTarget)}</span>` : ''}</div>
      </div>
      <div class="card">
        <h2>Sleep this week</h2>
        ${h.sleepAverage === null ? '' : `<p class="note">Average ${hm(h.sleepAverage)} a night</p>`}
        ${columns(h.week.map((d) => ({ name: d.name, value: d.sleepMinutes, today: d.today })), sleepMax, h.sleepTargetMinutes, clock, 'hours')}
        <div class="legend"><span><i></i>Earlier nights</span><span><i class="today"></i>Last night</span>${h.sleepTargetMinutes ? `<span><i class="dash"></i>Your target: ${clock(h.sleepTargetMinutes)}</span>` : ''}</div>
      </div>
    </section>

    ${h.weight.points.length >= 2 ? `<section class="card"><h2>Body weight</h2>${weightChart(h.weight.points, h.weight.goalKg)}</section>` : ''}

    <section class="card">
      <div class="card-head">
        <h2>Workouts: ${h.workouts.done}${h.workoutTarget ? ` of ${h.workoutTarget}` : ''} this week</h2>
        ${h.workoutTarget ? chip(h.workouts.done >= h.workoutTarget ? { text: 'Target reached', tone: 'good' } : { text: `${h.workoutTarget - h.workouts.done} to go`, tone: '' }) : ''}
      </div>
      ${h.workouts.done ? `<p class="note">${hm(h.workouts.minutes)} in all${h.workouts.kinds.length ? ': ' + h.workouts.kinds.map((k) => `${k.count} ${KIND_NAME[k.kind].toLowerCase()}`).join(', ') : ''}</p>` : ''}
      ${h.workouts.list.length === 0 ? '<p class="note">No workouts logged this week.</p>' : `<div class="workouts">
        ${h.workouts.list.map((w) => `<article class="workout">
          <div class="card-head"><h3>${esc(w.name)} <span class="dim">· ${esc(dayText(w.date))}${w.minutes ? ` · ${w.minutes} min` : ''}</span></h3>
            <span class="end">${chip({ text: KIND_NAME[w.kind] ?? 'Other', tone: '' })} ${remove('deleteWorkout', `data-id="${w.id}" data-confirm="Remove ${esc(w.name)} and its exercises?"`, `Remove ${w.name}`)}</span></div>
          ${w.exercises.length ? `<ul class="list">
            ${w.exercises.map((x) => `<li><span>${esc(x.name)}</span>
              <span class="end">${x.sets} × ${x.reps}${x.weightKg === null ? '' : ` at ${plain(x.weightKg)} kg`} ${remove('deleteExercise', `data-id="${x.id}"`, `Remove ${x.name}`)}</span></li>`).join('')}
          </ul>` : ''}
          ${fold(`exercise-${w.id}`, 'Add an exercise', `
            <form class="form" data-action="addExercise" data-id="${w.id}">
              ${field('Exercise', 'name', 'required maxlength="60" placeholder="Bench press"')}
              ${field('Sets', 'sets', 'required inputmode="numeric"')}
              ${field('Reps', 'reps', 'required inputmode="numeric"')}
              ${field('Weight (kg)', 'weightKg', 'inputmode="decimal"', 'empty for body weight')}
              <button class="btn primary" type="submit">Add exercise</button>
            </form>`)}
        </article>`).join('')}
      </div>`}
      <form class="form" data-action="addWorkout">
        ${field('Workout', 'name', 'required maxlength="60" placeholder="Push day"')}
        ${select('Kind', 'kind', WORKOUT_KINDS, 'gym')}
        ${field('Length (minutes)', 'minutes', 'inputmode="numeric"')}
        <button class="btn primary" type="submit">Add ${isCurrent ? 'today' : `on ${dayText(h.date)}`}</button>
      </form>
    </section>

    ${h.bests.length ? `<section class="card">
      <h2>Best lifts</h2>
      <p class="note">The heaviest weight for each exercise, up to ${isCurrent ? 'today' : dayText(h.date)}.</p>
      <ul class="list">${h.bests.map((b) => `<li><span>${esc(b.name)} <span class="dim">· done ${b.times} ${b.times === 1 ? 'time' : 'times'}</span></span><span class="end">${plain(b.weightKg)} kg</span></li>`).join('')}</ul>
    </section>` : ''}

    <section class="card">
      ${fold('health-targets', h.stepTarget || h.sleepTargetMinutes || h.workoutTarget ? 'Change your targets' : 'Set your targets', `
        <form class="form" data-action="saveHealthTargets">
          ${field('Steps a day', 'steps', `inputmode="numeric" value="${h.stepTarget || ''}"`)}
          ${field('Sleep a night (hours)', 'sleepHours', `inputmode="decimal" value="${h.sleepTargetMinutes ? plain(h.sleepTargetMinutes / 60) : ''}"`)}
          ${field('Workouts a week', 'workouts', `inputmode="numeric" value="${h.workoutTarget || ''}"`)}
          ${field('Water a day (litres)', 'waterLitres', `inputmode="decimal" value="${h.waterTarget ? plain(h.waterTarget / 1000) : ''}"`)}
          ${field('Goal weight (kg)', 'weightGoal', `inputmode="decimal" value="${h.weight.goalKg ?? ''}"`, 'optional, your own choice')}
          ${field('Height (cm)', 'heightCm', `inputmode="numeric" value="${h.weight.heightCm ?? ''}"`, 'for BMI')}
          <button class="btn primary" type="submit">Save targets</button>
        </form>`, !(h.stepTarget || h.sleepTargetMinutes || h.workoutTarget))}
    </section>`;
}
