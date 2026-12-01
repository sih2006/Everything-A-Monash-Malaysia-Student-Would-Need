// The rules for budget, food and health.
//
// Every function here is pure: it takes plain data in and gives plain data
// back. It does not read the clock, the database or the network. That is why
// "today" is always passed in, and why these rules can be tested in
// milliseconds.
//
// (The grade rules are not here. They live in the C++ core.)

import { CHECK_EVERY, CHECK_GRACE, CHECKS, HABIT_ANCHORS, HABIT_WINDOW, PLAN_DAYS, PLAN_WEEKS, PUSH, PUSHUP_LADDER, RATING_MAX, RATING_MIN, SESSIONS, SPLIT, STATS, TESTS, TITLES } from './training.js';

export const round2 = (n) => Math.round(n * 100) / 100;

// ---------- dates ----------
// A day is always the text "YYYY-MM-DD". Text days sort and compare correctly.

// Today's date in Malaysia, whatever the computer's own time zone is.
export function todayIn(timeZone = 'Asia/Kuala_Lumpur', now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

const toUtc = (day) => new Date(day + 'T00:00:00Z');
const toDay = (date) => date.toISOString().slice(0, 10);

export function addDays(day, count) {
  const date = toUtc(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toDay(date);
}

// "2026-10" plus -2 months is "2026-08".
export function addMonths(month, count) {
  const date = toUtc(month + '-01');
  date.setUTCMonth(date.getUTCMonth() + count);
  return toDay(date).slice(0, 7);
}

export const isDay = (text) => typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(toUtc(text).getTime()) && toDay(toUtc(text)) === text;
export const isMonth = (text) => typeof text === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(text);

// The first and last day of a month given as "YYYY-MM".
export function monthRange(month) {
  const [year, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(days).padStart(2, '0')}`, days };
}

// The Monday-to-Sunday week that contains `day`.
export function weekRange(day) {
  const weekday = (toUtc(day).getUTCDay() + 6) % 7;   // Monday = 0
  const from = addDays(day, -weekday);
  return { from, to: addDays(from, 6) };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ---------- budget ----------

// Categories kept apart (`leaveOut`, such as tuition paid with money sent only for it) are split off from the
// rest of the spending, so they do not count in the budget numbers. Names match whatever the case.
// `hidden` categories (such as tuition) count nowhere either, and are not listed in `apart`: only their total is
// given, as `hiddenTotal`, so the money that came in for them can be taken off quietly.
// Returns the spending that counts, and what was kept apart by category, biggest first.
const lowerSet = (names) => new Set(names.map((n) => n.toLowerCase()));
export function keepApart(transactions, leaveOut = [], hidden = []) {
  const apartNames = lowerSet(leaveOut), hiddenNames = lowerSet(hidden);
  const name = (t) => (t.category ?? '').toLowerCase();
  const isHidden = (t) => hiddenNames.has(name(t));
  const isApart = (t) => !isHidden(t) && apartNames.has(name(t));
  const byCategory = new Map();
  for (const t of transactions.filter(isApart)) byCategory.set(t.category, round2((byCategory.get(t.category) ?? 0) + t.amount));
  const apart = [...byCategory].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
  return {
    kept: transactions.filter((t) => !isApart(t) && !isHidden(t)), apart,
    apartTotal: round2(apart.reduce((s, c) => s + c.amount, 0)),
    hiddenTotal: round2(transactions.filter(isHidden).reduce((s, t) => s + t.amount, 0))
  };
}

// Money in, by source, with `hidden` taken off the biggest source: the money sent for a hidden category (such as
// tuition) came in with it and went straight out again. A source that comes to nothing is dropped.
function sourcesLess(sources, hidden) {
  const list = [...sources].map(([source, amount]) => ({ source, amount })).sort((a, b) => b.amount - a.amount);
  if (hidden && list.length) list[0].amount = round2(Math.max(0, list[0].amount - hidden));
  return list.filter((s) => s.amount > 0).sort((a, b) => b.amount - a.amount);
}

// `categories` have {id, name, limit}; `transactions` have {id, what, amount, date, categoryId, category}.
// `limit` is the limit for the whole month. When it is not set, the category limits are added up.
// Spending in a category kept apart (`leaveOut`) is not counted against the limit; it is listed in `apart`.
// A `hidden` category is not counted and not shown: it is missing from `categories` and `recent` too.
export function budgetSummary({ month, today, limit, categories: allCategories, transactions, leaveOut = [], hidden = [] }) {
  const { from, to, days } = monthRange(month);
  const hiddenNames = lowerSet(hidden);
  const categories = allCategories.filter((c) => !hiddenNames.has(c.name.toLowerCase()));
  const named = new Map(allCategories.map((c) => [c.id, c.name]));
  const withNames = transactions.filter((t) => t.date >= from && t.date <= to).map((t) => ({ ...t, category: t.category ?? named.get(t.categoryId) }));
  const all = withNames.filter((t) => !hiddenNames.has(t.category.toLowerCase()));
  const { kept: inMonth, apart, apartTotal } = keepApart(all, leaveOut);
  const apartNames = lowerSet(leaveOut);
  const isApart = (c) => apartNames.has(c.name.toLowerCase());

  // How far through the month we are: 0 before it starts, all of it once it has ended.
  const day = today < from ? 0 : today > to ? days : Number(today.slice(8, 10));
  const daysLeft = days - day;

  const perCategory = categories.map((c) => {
    const spent = round2(all.filter((t) => t.categoryId === c.id).reduce((sum, t) => sum + t.amount, 0));
    return { id: c.id, name: c.name, limit: c.limit, essential: c.essential === true, apart: isApart(c), spent, left: round2(c.limit - spent), over: c.limit > 0 && spent > c.limit, percent: c.limit > 0 ? spent / c.limit * 100 : 0 };
  });

  const total = limit ?? round2(categories.filter((c) => !isApart(c)).reduce((sum, c) => sum + c.limit, 0));
  const spent = round2(inMonth.reduce((sum, t) => sum + t.amount, 0));
  const left = round2(total - spent);
  const spentPercent = total > 0 ? spent / total * 100 : 0;
  const monthPercent = day / days * 100;
  const over = total > 0 && spent > total;
  const ahead = !over && total > 0 && spentPercent > monthPercent + 5;   // more than 5 points ahead of the calendar

  // Spending week by week: days 1-7, 8-14, 15-21, 22-28, and whatever is left.
  const weeks = [];
  for (let start = 1; start <= days; start += 7) {
    const end = Math.min(start + 6, days);
    const first = `${month}-${String(start).padStart(2, '0')}`, last = `${month}-${String(end).padStart(2, '0')}`;
    weeks.push({
      name: `Week ${weeks.length + 1}`,
      days: `Days ${start} to ${end}`,
      spent: round2(inMonth.filter((t) => t.date >= first && t.date <= last).reduce((sum, t) => sum + t.amount, 0)),
      state: day >= end ? 'done' : day >= start ? 'now' : 'ahead'
    });
  }

  const [year, m] = month.split('-').map(Number);
  return {
    month, monthName: `${MONTHS[m - 1]} ${year}`, day, days, daysLeft,
    limit: total, hasLimit: total > 0, spent, left, spentPercent, monthPercent, over, ahead,
    perDay: daysLeft > 0 ? round2(Math.max(0, left) / daysLeft) : 0,
    perDaySoFar: day > 0 ? round2(spent / day) : 0,
    verdict: total <= 0 ? 'No limit set' : over ? 'Over your limit' : ahead ? 'Ahead of pace' : 'On pace',
    tone: over || ahead ? 'warn' : 'good',
    mood: total <= 0 ? 'waiting' : over ? 'panicking' : ahead ? 'stressed' : 'relaxed',
    categories: perCategory, weeks, apart, apartTotal,
    hiddenTotal: round2(withNames.filter((t) => hiddenNames.has(t.category.toLowerCase())).reduce((s, t) => s + t.amount, 0)),
    recent: all
  };
}

// ---------- money accounts ----------

export const ACCOUNT_KINDS = ['bank', 'ewallet', 'investment', 'cash'];

// Works out each account's balance from its moves, which must be in the order they were entered.
// A 'set' move is the user typing the real balance: it replaces whatever was worked out before it.
// Then each 'in' adds and each 'out' takes away.
// Spending that could be cut: everything outside the essential categories, over the given months.
// Each place is listed with its total, how often you went, the average, and what it comes to a month.
const PLACES_SHOWN = 6;
export function reducibleSpending({ categories, transactions, months }) {
  const essential = new Set(categories.filter((c) => c.essential).map((c) => c.id));
  const name = new Map(categories.map((c) => [c.id, c.name]));
  const cuttable = transactions.filter((t) => !essential.has(t.categoryId));
  const placesIn = (category) => {
    const places = [...byPlace.values()].filter((p) => p.category === category).sort((a, b) => b.total - a.total);
    const shown = places.slice(0, PLACES_SHOWN), rest = places.slice(PLACES_SHOWN);
    if (rest.length) shown.push({ what: `${rest.length} other ${rest.length === 1 ? 'place' : 'places'}`, total: round2(rest.reduce((s, p) => s + p.total, 0)), count: rest.reduce((s, p) => s + p.count, 0), rest: true });
    return shown.map((p) => ({ what: p.what, total: p.total, count: p.count, perMonth: round2(p.total / months), ...(p.rest ? { rest: true } : {}) }));
  };
  const total = round2(cuttable.reduce((sum, t) => sum + t.amount, 0));
  const byCategory = new Map(), byPlace = new Map();
  for (const t of cuttable) {
    const c = name.get(t.categoryId) ?? 'Other';
    byCategory.set(c, round2((byCategory.get(c) ?? 0) + t.amount));
    const key = `${t.what}\u0000${c}`;
    const p = byPlace.get(key) ?? { what: t.what, category: c, total: 0, count: 0 };
    p.total = round2(p.total + t.amount);
    p.count += 1;
    byPlace.set(key, p);
  }
  return {
    months, total, perMonth: months ? round2(total / months) : total,
    // Each category also lists its places, biggest first. After the first `PLACES_SHOWN`, the rest are added up as one.
    byCategory: [...byCategory].map(([category, amount]) => ({ category, amount, perMonth: round2(amount / months), places: placesIn(category) }))
      .sort((a, b) => b.amount - a.amount),
    top: [...byPlace.values()].sort((a, b) => b.total - a.total).slice(0, 8)
      .map((p) => ({ ...p, average: round2(p.total / p.count), perMonth: round2(p.total / months) })),
    brands: brandSpending(cuttable.map((t) => ({ ...t, category: name.get(t.categoryId) ?? 'Other' }))),
    essential: categories.filter((c) => c.essential).map((c) => c.name)
  };
}

// The bank writes one shop many ways ("Burger King Sunway", "Burger King Wp Mits", "Grab-Ec", "Grab food").
// Big chains are matched by these words; any other name is cut at its first "-", "*" or "(" ("Jaya Grocer-Sunway").
const BRANDS = [
  ['Grab', /^grab\b/i], ['ShopeeFood', /^shopee\s*food/i], ['Shopee', /^shopee/i], ['Burger King', /burger king/i],
  ["McDonald's", /mcdonald/i], ['KK Mart', /^kk (super )?mart/i], ['Jaya Grocer', /jaya grocer/i], ['Village Grocer', /village grocer/i],
  ['FamilyMart', /family\s*mart/i], ['Subway', /subwa/i], ['Anthropic (Claude)', /anthropic/i], ['Guardian', /guardian/i],
  ['Watsons', /watsons/i], ['Starbucks', /starbucks/i], ['7-Eleven', /7-?eleven/i], ['99 Speedmart', /99 ?speed/i], ['MR DIY', /mr\.? ?diy/i]
];
export function brandOf(what) {
  const known = BRANDS.find(([, re]) => re.test(what));
  return known ? known[0] : what.split(/\s*[-*(]/)[0].trim() || what;
}

// Spending added up by shop, whatever the bank called each outlet. Each shop lists the names it was paid under
// when there is more than one, so "Grab" shows its rides and its food apart. Biggest first.
export function brandSpending(transactions, shown = 15) {
  const brands = new Map();
  for (const t of transactions) {
    const brand = brandOf(t.what), key = brand.toLowerCase();
    const b = brands.get(key) ?? { brand, total: 0, count: 0, names: new Map(), categories: new Map() };
    b.total = round2(b.total + t.amount);
    b.count += 1;
    const n = b.names.get(t.what) ?? { what: t.what, total: 0, count: 0 };
    n.total = round2(n.total + t.amount);
    n.count += 1;
    b.names.set(t.what, n);
    b.categories.set(t.category, (b.categories.get(t.category) ?? 0) + t.amount);
    brands.set(key, b);
  }
  return [...brands.values()].sort((a, b) => b.total - a.total).slice(0, shown).map((b) => ({
    brand: b.brand, total: b.total, count: b.count,
    category: [...b.categories].sort((x, y) => y[1] - x[1])[0][0],
    names: b.names.size > 1 ? [...b.names.values()].sort((x, y) => y.total - x.total) : []
  }));
}

// Money in and out over a calendar year, from 1 January to the last day with a record.
// `leaveOut` names categories (such as tuition) that are left out of both sides: what was spent on them is taken
// off the money out, and the same amount off the money in, because the money that came in for them went straight out.
// Money friends paid back (an "in" whose note starts "Paid back") is taken off both sides too: it was your money
// coming back for their share, not money you got or spent. Moves between your own accounts never count.
export const PAID_BACK = /^paid back\b/i;
// What is left over is split into what was moved into investing accounts (`invested`) and what stayed spendable.
// `hidden` categories are left out the same way but never named: their total comes off the biggest source of money in.
export function yearMoney({ year, categories, transactions, moves, accounts = [], leaveOut = [], hidden = [] }) {
  const from = `${year}-01-01`, to = `${year}-12-31`;
  const inYear = (d) => d >= from && d <= to;
  const sum = (list) => round2(list.reduce((s, x) => s + x.amount, 0));
  const ins = moves.filter((m) => m.kind === 'in' && !m.transfer && inYear(m.date));
  const hiddenNames = lowerSet(hidden);
  const isHidden = (t) => hiddenNames.has(t.category.toLowerCase());
  const hiddenTotal = sum(transactions.filter((t) => inYear(t.date) && isHidden(t)));
  const spent = transactions.filter((t) => inYear(t.date) && !isHidden(t));
  const left = lowerSet(leaveOut);
  const isLeft = (t) => left.has(t.category.toLowerCase());
  const essential = new Set(categories.filter((c) => c.essential).map((c) => c.name));
  const byCategory = (list) => {
    const m = new Map();
    for (const t of list) m.set(t.category, round2((m.get(t.category) ?? 0) + t.amount));
    return [...m].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
  };
  const sources = new Map();
  for (const m of ins.filter((x) => !PAID_BACK.test(x.note ?? ''))) {
    const source = m.note || 'Money in';
    sources.set(source, round2((sources.get(source) ?? 0) + m.amount));
  }
  const paidBack = sum(ins.filter((m) => PAID_BACK.test(m.note ?? '')));
  const leftOut = byCategory(spent.filter(isLeft));
  const leftOutTotal = sum(leftOut);
  const fixed = byCategory(spent.filter((t) => !isLeft(t) && essential.has(t.category)));
  const everyday = sum(spent.filter((t) => !isLeft(t) && !essential.has(t.category)));
  const sourceList = sourcesLess(sources, hiddenTotal);
  const moneyIn = round2(sum(sourceList) - leftOutTotal);
  const moneyOut = round2(sum(fixed) + everyday - paidBack);
  const last = [...spent.map((t) => t.date), ...ins.map((m) => m.date)].sort().at(-1) ?? null;
  const investing = new Set(accounts.filter((a) => a.kind === 'investment').map((a) => a.id));
  const invested = round2(moves.filter((m) => m.transfer && investing.has(m.accountId) && inYear(m.date)).reduce((s, m) => s + (m.kind === 'in' ? m.amount : -m.amount), 0));
  return {
    year, from, last,
    in: { total: moneyIn, sources: sourceList },
    out: { total: moneyOut, fixed, everyday, ownEveryday: round2(everyday - paidBack) },
    leaveOut, leftOut, leftOutTotal, paidBack,
    left: round2(moneyIn - moneyOut), invested, spendable: round2(moneyIn - moneyOut - invested)
  };
}

// What was spent each month, on what. Every category counts here, essential ones too.
// `transactions` have {date, category, amount}. Months come out oldest first.
export function monthlySpending(transactions) {
  const months = new Map();
  for (const t of transactions) {
    const month = t.date.slice(0, 7);
    const row = months.get(month) ?? { month, total: 0, byCategory: {} };
    row.total = round2(row.total + t.amount);
    row.byCategory[t.category] = round2((row.byCategory[t.category] ?? 0) + t.amount);
    months.set(month, row);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}

// How many months from `first` to `last`, counting both. "2026-01" to "2026-03" is 3.
export function monthsBetween(first, last) {
  const [y1, m1] = first.split('-').map(Number);
  const [y2, m2] = last.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1) + 1;
}

// The periods the Expenses tab can switch between, each ending with the month shown.
// No period reaches back before the first month with any spending, so a monthly average is never
// spread over months with no records. "all" is exactly that: from the first month with spending.
export const SPENDING_SPANS = { month: 1, '3m': 3, year: 12, all: null };

// For each period: everything spent (essential included), and what could be cut.
// `transactions` must cover everything up to the end of `month`. Categories kept apart (`leaveOut`) count in
// neither; each period says how much was kept apart in `apart`.
export function spendingSpans({ categories, transactions: all, month, leaveOut = [], hidden = [] }) {
  const { kept: transactions } = keepApart(all, leaveOut, hidden);
  const notCounted = lowerSet([...leaveOut, ...hidden]);
  const counted = categories.filter((c) => !notCounted.has(c.name.toLowerCase()));
  const first = transactions.reduce((oldest, t) => (t.date.slice(0, 7) < oldest ? t.date.slice(0, 7) : oldest), month);
  const spans = {};
  for (const [name, length] of Object.entries(SPENDING_SPANS)) {
    const recorded = Math.max(1, monthsBetween(first, month));
    const months = length === null ? recorded : Math.min(length, recorded);
    const from = `${addMonths(month, -(months - 1))}-01`;
    const inside = transactions.filter((t) => t.date >= from);
    spans[name] = {
      ...reducibleSpending({ categories: counted, transactions: inside, months }),
      from,
      spent: round2(inside.reduce((sum, t) => sum + t.amount, 0)),
      apart: keepApart(all.filter((t) => t.date >= from), leaveOut, hidden).apartTotal
    };
  }
  return spans;
}

// Regular expenses to suggest for one-press adding: the same place at the same amount at least twice in the
// spending given (the caller passes the last 90 days). Ones already saved are left out, also when the saved
// name only contains the bank's name ("Burger King: Chick'n Crisp meal" saved, "Burger King" spent). Most frequent first.
export function suggestRegulars(transactions, saved = []) {
  const isSaved = (g) => saved.some((r) => r.amount === g.amount && (r.name.toLowerCase().includes(g.name.toLowerCase()) || g.name.toLowerCase().includes(r.name.toLowerCase())));
  const groups = new Map();
  for (const t of transactions) {
    const key = `${t.what.toLowerCase()}|${t.amount}`;
    const g = groups.get(key) ?? { name: t.what, amount: t.amount, category: t.category, account: t.account ?? null, count: 0, last: t.date };
    g.count += 1;
    if (t.date >= g.last) { g.last = t.date; g.category = t.category; g.account = t.account ?? null; }
    groups.set(key, g);
  }
  return [...groups.values()].filter((g) => g.count >= 2 && !isSaved(g))
    .sort((a, b) => b.count - a.count || b.amount - a.amount).slice(0, 8);
}

// Money that came in during a month: every "in" move except moves between your own accounts.
// Grouped by where it came from (the note), biggest first. Net is what is left after the month's spending.
// `apart` is what the month spent on categories kept apart (such as rent): it comes off the total, as it does in
// the year so far, and the sources stay as they came. `hidden` is what a hidden category (such as tuition) took:
// the money sent for it went straight out again, so it comes off the biggest source, with no line of its own.
export function incomeSummary(moves, month, spent, apart = 0, hidden = 0) {
  const { from, to } = monthRange(month);
  const inMonth = moves.filter((m) => m.kind === 'in' && !m.transfer && m.date >= from && m.date <= to);
  const bySource = new Map();
  for (const m of inMonth) {
    const source = m.note || 'Money in';
    bySource.set(source, round2((bySource.get(source) ?? 0) + m.amount));
  }
  const sources = sourcesLess(bySource, hidden);
  const total = round2(sources.reduce((sum, s) => sum + s.amount, 0) - apart);
  return { total, net: round2(total - spent), apart, sources };
}

export function accountSummary(accounts, moves) {
  const byAccount = new Map(accounts.map((a) => [a.id, { ...a, balance: 0, lastSet: null, recent: [] }]));
  for (const m of moves) {
    const a = byAccount.get(m.accountId);
    if (!a) continue;
    if (m.kind === 'set') {
      a.balance = m.amount;
      a.lastSet = m.date;
    } else {
      a.balance += m.kind === 'in' ? m.amount : -m.amount;
    }
    a.recent.unshift({ id: m.id, kind: m.kind, amount: m.amount, date: m.date, note: m.note, fromSpending: m.transactionId !== null && m.transactionId !== undefined });
  }
  const list = [...byAccount.values()].map((a) => ({ ...a, balance: round2(a.balance), recent: a.recent.slice(0, 6) }));
  const sum = (items) => round2(items.reduce((total, a) => total + a.balance, 0));
  return {
    accounts: list,
    total: sum(list),
    // Money you can spend today, apart from what is invested.
    spendable: sum(list.filter((a) => a.kind !== 'investment')),
    invested: sum(list.filter((a) => a.kind === 'investment'))
  };
}

// ---------- food ----------

// `log` entries have {id, meal, food, kcal, protein}. `targets` has {kcal, protein}; either may be 0 for "not set".
export function foodSummary({ date, targets, log, foods }) {
  const kcal = Math.round(log.reduce((sum, e) => sum + e.kcal, 0));
  const protein = Math.round(log.reduce((sum, e) => sum + e.protein, 0));
  const over = targets.kcal > 0 && kcal > targets.kcal;
  const proteinLeft = Math.max(0, targets.protein - protein);

  // Group the log into meals, in the order each meal first appears.
  const meals = [];
  for (const entry of log) {
    let meal = meals.find((x) => x.meal === entry.meal);
    if (!meal) meals.push(meal = { meal: entry.meal, kcal: 0, protein: 0, foods: [] });
    meal.kcal += entry.kcal;
    meal.protein += entry.protein;
    meal.foods.push(entry.food);
  }

  return {
    date, targetKcal: targets.kcal, targetProtein: targets.protein, hasTargets: targets.kcal > 0,
    kcal, protein, over,
    left: targets.kcal - kcal, proteinLeft,
    percent: targets.kcal > 0 ? kcal / targets.kcal * 100 : 0,
    proteinPercent: targets.protein > 0 ? protein / targets.protein * 100 : 0,
    verdict: targets.kcal <= 0 ? 'No target set' : over ? 'Over target' : 'On target',
    tone: over ? 'warn' : 'good',
    mood: targets.kcal <= 0 ? 'waiting' : over ? 'concerned' : targets.protein > 0 && proteinLeft === 0 ? 'proud' : targets.protein > 0 ? 'wants more protein' : 'pleased',
    log, meals, foods
  };
}

// How the eating is going over a day, the week (Monday to Sunday) and the month that hold `day`.
// Only days with something logged count, so a forgotten day does not look like a day of fasting.
// "On target" means at or under the calorie target; protein is met when it reaches its target.
export function foodPeriods({ day, targets, log }) {
  const days = new Map();
  for (const e of log) {
    const d = days.get(e.date) ?? { kcal: 0, protein: 0 };
    d.kcal += e.kcal;
    d.protein += e.protein;
    days.set(e.date, d);
  }
  const week = weekRange(day);
  const month = monthRange(day.slice(0, 7));
  const sum = (from, to, length) => {
    const inside = [...days].filter(([d]) => d >= from && d <= to && d <= day).map(([, v]) => v);
    const logged = inside.length;
    const kcal = Math.round(inside.reduce((s, v) => s + v.kcal, 0));
    const protein = Math.round(inside.reduce((s, v) => s + v.protein, 0));
    return {
      from, to, length, logged, kcal, protein,
      averageKcal: logged ? Math.round(kcal / logged) : 0,
      averageProtein: logged ? Math.round(protein / logged) : 0,
      daysOnTarget: targets.kcal > 0 ? inside.filter((v) => v.kcal <= targets.kcal).length : null,
      daysProteinMet: targets.protein > 0 ? inside.filter((v) => v.protein >= targets.protein).length : null
    };
  };
  return { day: sum(day, day, 1), week: sum(week.from, week.to, 7), month: sum(month.from, month.to, month.days) };
}

// What to eat today. Recipes are ranked by how well they fit what is left of the day's targets, with protein
// counting more after a workout or when protein is still short, and fewer things to buy counting a little.
// A recipe that needs equipment the user does not have is moved to `needsEquipment`, unless the kitchen
// has not been filled in yet (then nothing is moved, and each recipe says what it needs).
// Only home cooking is suggested, never takeout: the owner's choice.
// `preferences.avoid` lists foods the user does not eat (words such as "cucumber"). A recipe where one is only
// an optional side is kept without it; a recipe that needs one is left out. `preferences.priority` decides what
// counts most after fitting the day: "protein" (the default), "cost" or "time".
export const FOOD_PRIORITIES = ['protein', 'cost', 'time'];
const avoids = (text, avoid) => avoid.some((word) => text.toLowerCase().includes(word.toLowerCase()));
export function suggestMeals({ recipes, kitchen, left, targets, workedOut = false, preferences = { avoid: [], priority: 'protein' } }) {
  const avoid = preferences.avoid ?? [];
  let skipped = 0;
  recipes = recipes.flatMap((r) => {
    if (avoids(r.name, avoid) || r.ingredients.some((x) => !x.optional && avoids(x.item, avoid))) { skipped += 1; return []; }
    const without = r.ingredients.filter((x) => x.optional && avoids(x.item, avoid));
    return [{ ...r, ingredients: r.ingredients.filter((x) => !without.includes(x)), without: without.map((x) => x.item.toLowerCase()) }];
  });
  const kitchenKnown = kitchen.equipment.length > 0 || kitchen.pantry.length > 0;
  const has = new Set(kitchen.pantry.map((x) => x.toLowerCase()));
  const tools = new Set(kitchen.equipment);
  const hasTargets = targets.kcal > 0;
  const proteinShort = targets.protein > 0 && left.protein > 0;
  const proteinWeight = workedOut || proteinShort ? 2 : 1;
  const fits = (kcal) => !hasTargets || kcal <= Math.max(0, left.kcal);
  const ranked = recipes.map((r) => {
    const missing = r.ingredients.filter((x) => !has.has(x.item.toLowerCase()));
    const cost = round2(r.ingredients.reduce((sum, x) => sum + x.cost, 0));
    const toBuy = round2(missing.reduce((sum, x) => sum + x.cost, 0));
    const lacks = r.equipment.filter((e) => !tools.has(e));
    // Things to buy count only a little: the owner is happy to shop, so the best meal should win, not the cheapest.
    // The chosen priority adds its own pull: protein per calorie, a low cost, or a short time.
    const priority = preferences.priority ?? 'protein';
    const score = (r.protein / r.kcal) * 100 * proteinWeight * (priority === 'protein' ? 1.5 : 1) + (fits(r.kcal) ? 10 : -20) - toBuy * 0.3
      - (priority === 'cost' ? cost * 2 : 0) - (priority === 'time' ? r.minutes * 0.8 : 0);
    const why = [];
    if (hasTargets) why.push(fits(r.kcal) ? `fits the ${Math.max(0, Math.round(left.kcal))} kcal left` : `more than the ${Math.max(0, Math.round(left.kcal))} kcal left`);
    if (workedOut && r.protein >= 30) why.push('high protein after your workout');
    else if (proteinShort && r.protein >= 30) why.push(`helps with the ${Math.round(left.protein)} g protein still to go`);
    why.push(missing.length === 0 ? 'you have everything' : `about RM ${toBuy.toFixed(2)} to buy`);
    if (r.without.length) why.push(`without ${r.without.join(' or ')}`);
    return { ...r, fits: fits(r.kcal), cost, toBuy, missing, lacks, why, score: round2(score) };
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return {
    kitchenKnown, workedOut, left, hasTargets,
    recipes: kitchenKnown ? ranked.filter((r) => r.lacks.length === 0) : ranked,
    needsEquipment: kitchenKnown ? ranked.filter((r) => r.lacks.length > 0) : [],
    skipped                                     // recipes left out because they need a food the user does not eat
  };
}

// Daily calories and protein worked out from the user's own weight goal. It only suggests: the user decides
// whether to use them. Energy use is the Mifflin-St Jeor estimate times an activity factor; a kilogram of fat
// is taken as about 7,700 kcal. The pace is judged against a common guide of up to about 1% of body weight a
// week. Calories never go below a floor (1,500 for men, 1,200 for women); when the goal would need less, the
// floor is used and the answer says the goal date is out of reach at a safe intake.
export const ACTIVITY = { low: 1.2, light: 1.375, moderate: 1.55, high: 1.725 };
export function targetsFromGoal({ weightKg, heightCm, goalKg, age, sex, activity, weeks }) {
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'female' ? -161 : 5);
  const maintenance = Math.round(bmr * ACTIVITY[activity]);
  const toLose = round2(weightKg - goalKg);
  const weekly = round2(toLose / weeks);
  const deficit = Math.round((weekly * 7700) / 7);
  const floor = sex === 'female' ? 1200 : 1500;
  const wanted = Math.round((maintenance - deficit) / 10) * 10;
  const calories = Math.max(floor, wanted);
  const percent = round2((weekly / weightKg) * 100);
  return {
    maintenance, toLose, weekly, deficit, calories, floorUsed: wanted < floor,
    protein: Math.round(weightKg * 1.8 / 5) * 5,        // a common guide for keeping muscle while losing fat: 1.6 to 2.2 g per kg
    percentPerWeek: percent,
    pace: toLose <= 0 ? 'none' : percent <= 1 ? 'realistic' : percent <= 1.5 ? 'aggressive' : 'too fast',
    // How many weeks the same loss takes at a steady 0.75% of body weight a week.
    steadyWeeks: toLose > 0 ? Math.ceil(toLose / (weightKg * 0.0075)) : 0
  };
}

// ---------- health ----------

// `days` have {day, steps, sleepMinutes, restingHr}; `workouts` have {id, date, name}.
// `targets` has {steps, sleepMinutes, workouts}.
// `date` is the day being looked at. `today` is the real today: days after it have not happened yet.
export const WORKOUT_KINDS = ['gym', 'run', 'walk', 'cycle', 'swim', 'sport', 'other'];

const average = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

// Body weight over time. `weights` is every day with a weight, oldest first, up to the day looked at.
// The change is from the first weight in the 30 days before the latest one. The goal is the user's own.
export function weightTrend(weights, goalKg = null, heightCm = null) {
  const latest = weights.at(-1) ?? null;
  if (!latest) return { latest: null, change30: null, goalKg, toGoal: null, points: [], heightCm, bmi: null };
  const start = weights.find((w) => w.day >= addDays(latest.day, -30));
  const round1 = (x) => Math.round(x * 10) / 10;
  return {
    latest: { date: latest.day, kg: latest.weightKg },
    change30: start && start.day !== latest.day ? round1(latest.weightKg - start.weightKg) : null,
    goalKg,
    toGoal: goalKg === null ? null : round1(latest.weightKg - goalKg),   // above the goal when positive
    heightCm,
    bmi: heightCm ? round1(latest.weightKg / (heightCm / 100) ** 2) : null,
    points: weights.slice(-30).map((w) => ({ date: w.day, kg: w.weightKg }))
  };
}

export function healthSummary({ date, today = date, targets, days, workouts, weights = [], bests = [] }) {
  const { from } = weekRange(date);
  const byDay = new Map(days.map((d) => [d.day, d]));

  const week = WEEKDAYS.map((name, index) => {
    const day = addDays(from, index);
    const stored = byDay.get(day) ?? {};
    return {
      name, date: day, today: day === date, future: day > today,
      steps: stored.steps ?? null, sleepMinutes: stored.sleepMinutes ?? null, restingHr: stored.restingHr ?? null,
      weightKg: stored.weightKg ?? null, waterMl: stored.waterMl ?? null
    };
  });

  const chosen = week.find((d) => d.today);   // the day being looked at
  const heartRates = week.filter((d) => d.restingHr !== null).map((d) => d.restingHr);
  const weekWorkouts = workouts.filter((w) => w.date >= from && w.date <= addDays(from, 6));
  const stepDays = week.filter((d) => !d.future && d.steps !== null);
  const sleeps = week.filter((d) => !d.future && d.sleepMinutes !== null).map((d) => d.sleepMinutes);
  const waterTarget = targets.waterMl ?? 0;
  const kinds = WORKOUT_KINDS.map((kind) => {
    const list = weekWorkouts.filter((w) => (w.kind ?? 'other') === kind);
    return { kind, count: list.length, minutes: list.reduce((n, w) => n + (w.minutes ?? 0), 0) };
  }).filter((k) => k.count > 0);

  return {
    date, stepTarget: targets.steps, sleepTargetMinutes: targets.sleepMinutes, workoutTarget: targets.workouts,
    week,
    steps: chosen.steps, sleepMinutes: chosen.sleepMinutes, restingHr: chosen.restingHr,
    stepsOk: chosen.steps !== null && targets.steps > 0 && chosen.steps >= targets.steps,
    stepsLeft: chosen.steps === null ? null : Math.max(0, targets.steps - chosen.steps),
    sleepShort: chosen.sleepMinutes === null ? null : Math.max(0, targets.sleepMinutes - chosen.sleepMinutes),
    restingHrWeek: heartRates.length ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length) : null,
    daysOnTarget: stepDays.filter((d) => targets.steps > 0 && d.steps >= targets.steps).length,
    daysLogged: stepDays.length,
    workouts: {
      done: weekWorkouts.length, target: targets.workouts, list: weekWorkouts,
      minutes: weekWorkouts.reduce((n, w) => n + (w.minutes ?? 0), 0), kinds
    },
    stepsAverage: stepDays.length ? Math.round(average(stepDays.map((d) => d.steps))) : null,
    sleepAverage: sleeps.length ? Math.round(average(sleeps)) : null,
    waterMl: chosen.waterMl, waterTarget,
    waterLeft: chosen.waterMl === null || !waterTarget ? null : Math.max(0, waterTarget - chosen.waterMl),
    weightKg: chosen.weightKg,
    weight: weightTrend(weights, targets.weightGoalKg ?? null, targets.heightCm ?? null),
    bests
  };
}

// ---------- stat ratings (1 to 99) ----------

// The result a rating stands for, on the straight line between the two nearest anchors.
export function resultAt(test, rating) {
  const a = test.anchors;
  const r = Math.max(a[0][0], Math.min(a.at(-1)[0], rating));
  const i = Math.max(1, a.findIndex(([at]) => at >= r));
  const [r0, v0] = a[i - 1], [r1, v1] = a[i];
  return v0 + (v1 - v0) * (r - r0) / (r1 - r0);
}

// The highest rating whose result you have reached (1 at least).
export function ratingFor(test, value) {
  let best = RATING_MIN;
  for (let r = RATING_MIN; r <= RATING_MAX; r += 1) {
    const need = resultAt(test, r);
    if (test.lower ? value <= need : value >= need) best = r;
  }
  return best;
}

// A habit's rating from the days done, on the same kind of line.
export function habitRating(days) {
  let best = RATING_MIN;
  for (let r = RATING_MIN; r <= RATING_MAX; r += 1) if (days >= resultAt({ anchors: HABIT_ANCHORS.map(([rt, d]) => [rt, d]) }, r)) best = r;
  return best;
}

// Results as people say them: whole reps, seconds to the next 5, kg to the next 0.5, times rounded down.
export function roundResult(test, value) {
  if (test.lower) return Math.floor(value);
  if (test.unit === 'seconds') return Math.ceil(value / 5) * 5;
  if (test.unit === 'kg') return Math.ceil(value * 2) / 2;
  return Math.ceil(value);
}

export const secondsText = (s) => (s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
export const canText = (test, value) => test.can.replace('{v}', test.unit === 'seconds' ? secondsText(value) : test.unit === 'kg' ? `${value} kg` : String(value));

// ---------- the training plan, the daily check list and the stats ----------

const daysFrom = (a, b) => Math.round((toUtc(b) - toUtc(a)) / 864e5);   // b minus a, in days
const weekdayOf = (day) => (toUtc(day).getUTCDay() + 6) % 7;           // Monday 0 ... Sunday 6

// Where a day sits in the plan. `start` is the day the user chose as Day 1 (Monday of Week 1 or any day).
// Before the start, or with no start, the plan still says what the weekday's session is.
export function planDay(start, day) {
  const session = SPLIT[weekdayOf(day)];
  if (!start) return { state: 'not set', session, week: 1, dayNumber: null, ladder: PUSHUP_LADDER[0] };
  const n = daysFrom(start, day);
  const state = n < 0 ? 'before' : n >= PLAN_DAYS ? 'after' : 'during';
  const week = Math.min(PLAN_WEEKS, Math.max(1, Math.floor(n / 7) + 1));
  return { state, session, week, dayNumber: state === 'during' ? n + 1 : null, daysToStart: n < 0 ? -n : 0, ladder: PUSHUP_LADDER[week - 1] };
}

// The check list for one day: what the plan asks for, and how much of it is done.
// `ticks` maps an item to a count. Push-up sets count up to the week's number of sets; the rest are done or not.
export function checklistFor(day, start, ticks = {}) {
  const plan = planDay(start, day);
  return CHECKS.filter((c) => !(c.notOn ?? []).includes(plan.session)).map((c) => {
    const target = c.sets ? plan.ladder.sets : 1;
    const count = Math.min(ticks[c.id] ?? 0, target);
    const name = c.id === 'main' ? `${SESSIONS[plan.session].name}${plan.session === 'light' ? '' : ' session'}`
      : c.sets ? `${plan.ladder.sets} push-up sets of ${plan.ladder.reps} (with rows)` : c.name;
    return { id: c.id, area: c.area, name, technique: c.technique, optional: c.optional === true, sets: c.sets === true, target, count, done: count >= target };
  });
}

// Everything the Health screen shows about the plan: the day, the check list, the streak, the stats and the level.
// `checks` are {day, item, count} rows (at least the last 30 days up to `day`); `tests` are {id, date, test, value};
// `pastBest` is the user's old best for some tests ({pushups: 40}), shown next to the stats.
export function fitnessStatus({ day, start = null, checks = [], tests = [], pastBest = {} }) {
  const byDay = new Map();
  for (const c of checks) {
    if (c.day > day) continue;
    const ticks = byDay.get(c.day) ?? {};
    ticks[c.item] = c.count;
    byDay.set(c.day, ticks);
  }
  const ticksOn = (d) => byDay.get(d) ?? {};
  const mainDone = (d) => (ticksOn(d).main ?? 0) > 0;
  const plan = planDay(start, day);
  const checklist = checklistFor(day, start, ticksOn(day));

  // The streak: days in a row with the main session done. Today not done yet does not break it.
  let streak = 0;
  for (let d = mainDone(day) ? day : addDays(day, -1); mainDone(d); d = addDays(d, -1)) streak += 1;
  const yesterday = addDays(day, -1);
  const missedYesterday = !mainDone(yesterday) && !mainDone(day) && (!start || yesterday >= start) && byDay.size > 0;

  // The stats: a rating from 1 to 99. They are set at a stat check (Day 1, then every CHECK_EVERY days) and
  // stay until the next one. With no check yet, today's rating is shown as provisional.
  const checkDays = [];
  if (start) for (let d = start; d <= day; d = addDays(d, CHECK_EVERY)) checkDays.push(d);
  const lastCheck = checkDays.at(-1) ?? null;
  const prevCheck = checkDays.at(-2) ?? null;
  const nextCheck = !start ? null : lastCheck ? addDays(lastCheck, CHECK_EVERY) : start;

  const mental = CHECKS.filter((c) => c.area === 'mental').map((c) => c.id);
  const didHabit = (s, d) => (s.from === 'mental'
    ? mental.filter((id) => (ticksOn(d)[id] ?? 0) > 0).length >= 2
    : (ticksOn(d)[s.check] ?? 0) > 0);
  const sorted = tests.filter((t) => t.date <= day).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const better = (test, a, b) => (test.lower ? Math.min(a, b) : Math.max(a, b));

  // The ratings at day `at`. A test counts with its best result in the CHECK_EVERY days up to `at` (plus the
  // grace days, never past today); with none, its last result before that. A habit counts the days before `at`.
  function rateAt(at) {
    const until = [addDays(at, CHECK_GRACE), day].sort()[0];
    const from = addDays(at, -CHECK_EVERY + 1);
    return STATS.map((s) => {
      if (s.from === 'test') {
        const sources = TESTS.filter((t) => t.stat === s.id).map((test) => {
          const mine = sorted.filter((t) => t.test === test.id && t.date <= until);
          const recent = mine.filter((t) => t.date >= from);
          const value = recent.length ? recent.map((t) => t.value).reduce((a, b) => better(test, a, b))
            : mine.length ? mine.at(-1).value : null;
          return { id: test.id, name: test.name, unit: test.unit, value, rating: value === null ? null : ratingFor(test, value) };
        }).filter((x) => x.rating !== null);
        const rating = sources.length ? Math.round(sources.reduce((sum, x) => sum + x.rating, 0) / sources.length) : null;
        return { id: s.id, rating, sources };
      }
      const count = Array.from({ length: HABIT_WINDOW }, (_, i) => addDays(at, -HABIT_WINDOW + i)).filter((d) => didHabit(s, d)).length;
      return { id: s.id, rating: habitRating(count), count, sources: [] };
    });
  }

  const shown = rateAt(lastCheck ?? day);
  const before = prevCheck ? rateAt(prevCheck) : null;
  const live = lastCheck && lastCheck !== day ? rateAt(day) : null;
  const measuredTests = shown.filter((r, i) => STATS[i].from === 'test' && r.rating !== null);
  const typical = measuredTests.length ? Math.round(measuredTests.reduce((sum, r) => sum + r.rating, 0) / measuredTests.length) : RATING_MIN;
  const stats = STATS.map((s, i) => {
    const r = shown[i];
    const testsFor = TESTS.filter((t) => t.stat === s.id);
    // What you should manage at your best: the result of a rating PUSH above yours, and always more than you did.
    // A stat with no test yet uses your other stats, so the first test has a target too.
    const aims = s.from !== 'test' ? [] : (r.sources.length ? r.sources : testsFor.filter((t) => !t.needs).map((t) => ({ id: t.id, value: null })))
      .map((x) => {
        const test = TESTS.find((t) => t.id === x.id);
        let value = roundResult(test, resultAt(test, Math.min(RATING_MAX, (r.rating ?? typical) + PUSH)));
        if (x.value !== null && !test.lower && value <= x.value) value = x.value + 1;
        if (x.value !== null && test.lower && value >= x.value) value = x.value - 1;
        return { id: test.id, value, unit: test.unit, text: canText(test, value) };
      });
    const next = r.count === undefined ? null : HABIT_ANCHORS.find(([, days]) => days > r.count) ?? null;
    return {
      ...s, rating: r.rating, measured: r.rating !== null, sources: r.sources, count: r.count ?? null, window: HABIT_WINDOW,
      change: before && before[i].rating !== null && r.rating !== null ? r.rating - before[i].rating : null,
      now: live ? live[i].rating : null,
      aims,
      nextDays: next ? { rating: next[0], days: next[1] - r.count } : null,
      tests: testsFor.map((t) => ({ id: t.id, name: t.name, unit: t.unit, needs: t.needs ?? [],
        pastBest: pastBest[t.id] ?? null, pastRating: pastBest[t.id] === undefined ? null : ratingFor(t, pastBest[t.id]) })),
      how: s.from === 'test'
        ? `Rated from ${testsFor.filter((t) => !t.needs).map((t) => t.name.toLowerCase()).join(', ')}${testsFor.some((t) => t.needs) ? `, and with a gym: ${testsFor.filter((t) => t.needs).map((t) => t.name.toLowerCase()).join(', ')}` : ''}. The rounded average of every test you have done.`
        : `Days you ${s.did} in the ${HABIT_WINDOW} days before the check. ${HABIT_ANCHORS[2][1]} days is ${HABIT_ANCHORS[2][0]}; every day for a year is ${RATING_MAX}.`
    };
  });
  const total = stats.reduce((sum, s) => sum + (s.rating ?? 0), 0);
  const level = total;
  const titleIndex = TITLES.findLastIndex(([from]) => level >= from);
  const title = TITLES[titleIndex][1];
  const nextTitle = TITLES[titleIndex + 1] ?? null;
  const check = {
    last: lastCheck, next: nextCheck, every: CHECK_EVERY, grace: CHECK_GRACE,
    today: lastCheck === day || nextCheck === day,
    inDays: nextCheck ? daysFrom(day, nextCheck) : null,
    provisional: lastCheck === null,
    number: checkDays.length
  };

  // The week of `day`, Monday to Sunday: was the main session done?
  const monday = addDays(day, -weekdayOf(day));
  const week = WEEKDAYS.map((name, i) => {
    const d = addDays(monday, i);
    return { name, date: d, session: SPLIT[i], done: mainDone(d), today: d === day, future: d > day, check: !!start && d >= start && daysFrom(start, d) % CHECK_EVERY === 0 };
  });

  // How far through the four weeks: days with the main session done since the start.
  const planDone = start ? [...byDay.keys()].filter((d) => d >= start && d < addDays(start, PLAN_DAYS) && mainDone(d)).length : 0;

  return {
    day, start, plan, checklist, streak, missedYesterday, week,
    progress: { done: planDone, of: PLAN_DAYS, percent: start ? Math.round(planDone / PLAN_DAYS * 100) : 0 },
    required: { done: checklist.filter((c) => !c.optional && c.done).length, of: checklist.filter((c) => !c.optional).length },
    stats, total, level, title, check,
    nextTitle: nextTitle && { level: nextTitle[0], title: nextTitle[1], away: nextTitle[0] - level },
    levelPercent: nextTitle ? (level - TITLES[titleIndex][0]) / (nextTitle[0] - TITLES[titleIndex][0]) * 100 : 100,
    tests: [...sorted].reverse()
  };
}

// ---------------- food places ----------------

// The distance between two points on the Earth, in km (the haversine formula).
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Food places on a square map. The centre is home (or the first area while no home is set); the square reaches the
// edge point (SS15) in each direction. Each place gets the payments that name it: visits, money spent, the average
// and the last visit. Places visited most come first.
export function foodPlaces({ places, transactions, home = null, area, edge }) {
  const centre = home ?? { lat: area.lat, lng: area.lng };
  const halfKm = distanceKm(centre, edge);
  const kmPerDegree = (6371 * Math.PI) / 180;            // the same Earth as distanceKm
  const dLat = halfKm / kmPerDegree, dLng = halfKm / (kmPerDegree * Math.cos((centre.lat * Math.PI) / 180));
  const bounds = { south: centre.lat - dLat, north: centre.lat + dLat, west: centre.lng - dLng, east: centre.lng + dLng };
  const inside = (pt) => pt.lat >= bounds.south && pt.lat <= bounds.north && pt.lng >= bounds.west && pt.lng <= bounds.east;
  const list = places.map(({ match, ...place }) => {
    const keys = (match ?? [place.name]).map((k) => k.toLowerCase());
    const paid = transactions.filter((t) => keys.some((k) => t.what.toLowerCase().includes(k)));
    const spent = round2(paid.reduce((s, t) => s + t.amount, 0));
    return {
      ...place, visits: paid.length, spent, average: paid.length ? round2(spent / paid.length) : null,
      last: paid.reduce((last, t) => (last && last > t.date ? last : t.date), null),
      km: round2(distanceKm(centre, place)), inside: inside(place)
    };
  }).sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name));
  // A closed place keeps its visits (they are history) but is not counted among the places you can go to.
  const open = list.filter((p) => !p.closed);
  const counts = Object.fromEntries(['certified', 'muslimFriendly', 'porkFree', 'unknown', 'notHalal'].map((h) => [h, open.filter((p) => p.halal === h).length]));
  const visited = list.filter((p) => p.visits > 0);
  return {
    centre: { ...centre, isHome: Boolean(home) }, area: { name: area.name, lat: area.lat, lng: area.lng }, edge,
    halfKm: round2(halfKm), bounds, places: list, open: open.length, counts,
    visited: { places: visited.length, visits: visited.reduce((s, p) => s + p.visits, 0), spent: round2(visited.reduce((s, p) => s + p.spent, 0)) }
  };
}
