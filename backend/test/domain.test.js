// Tests for the budget, food and health rules. These are pure functions, so
// the tests need no server and no database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EQUIPMENT, MAX_MINUTES, MEAL_TIMES, RECIPES } from '../src/recipes.js';

import { AREAS, BASES, CHECKED, HALAL_STATUS, PLACES, PRICES } from '../src/places.js';
import { habitRating, ratingFor, resultAt, statSheet } from '../src/improver/stats.js';
import { TESTS } from '../src/improver/statsData.js';
import { brandOf, brandSpending, distanceKm, foodPlaces, yearMoney } from '../src/domain.js';
import { accountSummary, addDays, budgetSummary, checklistFor, fitnessStatus, planDay, foodPeriods, suggestRegulars, suggestMeals, targetsFromGoal, incomeSummary, monthlySpending, monthsBetween, reducibleSpending, spendingSpans, foodSummary, healthSummary, isDay, isMonth, monthRange, todayIn, weekRange, weightTrend } from '../src/domain.js';

// ---------- shops and the year ----------

test('one shop written many ways by the bank is one shop', () => {
  assert.equal(brandOf('Burger King Sunway'), 'Burger King');
  assert.equal(brandOf('Burger King Wp Mits'), 'Burger King');
  assert.equal(brandOf('Grab-Ec'), 'Grab');
  assert.equal(brandOf('Grab food'), 'Grab');
  assert.equal(brandOf('ShopeeFood MY'), 'ShopeeFood');                 // food delivery is not the shop
  assert.equal(brandOf('Shopee MY Marketpla'), 'Shopee');
  assert.equal(brandOf('Kk Super Mart - Geo'), 'KK Mart');
  assert.equal(brandOf('Corner Cafe-Town'), 'Corner Cafe');             // any other name: cut at "-"
  assert.equal(brandOf('Corner Cafe'), 'Corner Cafe');
});

test('spending by shop adds up exactly, and lists the names when there are several', () => {
  const t = (what, amount, category = 'Eating out') => ({ what, amount, category });
  const shops = brandSpending([t('Burger King Town', 9.9), t('Burger King', 15.1), t('Burger King Town', 10), t('Grab-Ec', 20), t('Grab ride', 7, 'Transport'), t('Grab ride', 8, 'Transport'), t('Corner Cafe', 3)]);
  assert.deepEqual(shops.map((s) => [s.brand, s.count, s.total]), [['Burger King', 3, 35], ['Grab', 3, 35], ['Corner Cafe', 1, 3]]);
  assert.deepEqual(shops[0].names.map((n) => [n.what, n.count, n.total]), [['Burger King Town', 2, 19.9], ['Burger King', 1, 15.1]]);
  assert.equal(shops[1].category, 'Eating out');                       // the category with the most money
  assert.deepEqual(shops[2].names, []);                                // one name: nothing to split
  assert.equal(brandSpending(Array.from({ length: 20 }, (_, i) => t(`Shop ${i}`, i + 1)), 15).length, 15);
});

test('the year: left-out categories and money paid back come off both sides', () => {
  const categories = [{ id: 1, name: 'Fees', essential: true }, { id: 2, name: 'Rent', essential: true }, { id: 3, name: 'Food', essential: false }];
  const t = (category, amount, date = '2026-03-01') => ({ category, amount, date, what: 'x' });
  const m = (amount, note, date = '2026-02-01', more = {}) => ({ kind: 'in', amount, note, date, transfer: false, ...more });
  const y = yearMoney({
    year: '2026', categories, leaveOut: ['fees'], accounts: [{ id: 9, kind: 'investment' }, { id: 1, kind: 'bank' }],
    transactions: [t('Fees', 1000), t('Rent', 300), t('Rent', 300), t('Food', 120), t('Food', 50, '2025-12-31')],
    moves: [m(1500, 'Money from home'), m(200, 'Money from home'), m(40, 'Paid back: A friend'), m(10, 'Refund'),
      m(99, 'From Bank', '2026-02-02', { transfer: true, accountId: 9 }), { kind: 'out', amount: 9, date: '2026-04-01', transfer: true, accountId: 9 }, m(7, 'Money from home', '2025-12-30'), { kind: 'out', amount: 5, note: '', date: '2026-02-01' }]
  });
  assert.deepEqual(y.in.sources, [{ source: 'Money from home', amount: 1700 }, { source: 'Refund', amount: 10 }]);
  assert.equal(y.leftOutTotal, 1000);
  assert.equal(y.in.total, 710);                                       // 1710 in, minus the 1000 that paid the fees
  assert.deepEqual(y.out.fixed, [{ category: 'Rent', amount: 600 }]);
  assert.equal(y.out.everyday, 120);
  assert.equal(y.paidBack, 40);
  assert.equal(y.out.ownEveryday, 80);
  assert.equal(y.out.total, 680);
  assert.equal(y.left, 30);
  assert.deepEqual([y.invested, y.spendable], [90, -60]);   // 99 moved into investing, 9 taken back out
  assert.equal(y.last, '2026-03-01');
  assert.equal(yearMoney({ year: '2026', categories, transactions: [], moves: [] }).last, null);
});

// ---------- dates ----------

test('a month knows its first day, last day and length, leap years included', () => {
  assert.deepEqual(monthRange('2026-11'), { from: '2026-11-01', to: '2026-11-30', days: 30 });
  assert.equal(monthRange('2026-02').days, 28);
  assert.equal(monthRange('2028-02').days, 29);
});

test('a week runs from Monday to Sunday', () => {
  assert.deepEqual(weekRange('2026-11-21'), { from: '2026-11-16', to: '2026-11-22' });   // a Saturday
  assert.deepEqual(weekRange('2026-11-16'), { from: '2026-11-16', to: '2026-11-22' });   // the Monday itself
  assert.deepEqual(weekRange('2026-11-22'), { from: '2026-11-16', to: '2026-11-22' });   // the Sunday
});

test('adding days crosses months and years', () => {
  assert.equal(addDays('2026-11-30', 1), '2026-12-01');
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
});

test('only real dates and months are accepted', () => {
  assert.ok(isDay('2026-11-21'));
  for (const bad of ['2026-02-30', '2026-13-01', '21-11-2026', '2026-11-1', '', null, 20261121]) assert.ok(!isDay(bad), String(bad));
  assert.ok(isMonth('2026-11'));
  for (const bad of ['2026-13', '2026-00', '2026-1', 'November']) assert.ok(!isMonth(bad), bad);
});

test('today is worked out in Malaysian time', () => {
  // 20:30 UTC on the 15th is already 04:30 on the 16th in Kuala Lumpur.
  assert.equal(todayIn('Asia/Kuala_Lumpur', new Date('2026-11-15T20:30:00Z')), '2026-11-16');
});

// ---------- budget ----------

const categories = [{ id: 1, name: 'Food', limit: 600 }, { id: 2, name: 'Fun', limit: 150 }];
const spend = (amount, date, categoryId = 1) => ({ id: 1, what: 'x', amount, date, categoryId, category: 'x' });
const budget = (overrides) => budgetSummary({ month: '2026-11', today: '2026-11-21', limit: 1000, categories, transactions: [], ...overrides });

test('budget: totals, what is left and the daily amount', () => {
  const s = budget({ transactions: [spend(300, '2026-11-05'), spend(120.5, '2026-11-20', 2), spend(999, '2026-10-31')] });
  assert.equal(s.spent, 420.5);              // the October spending is not counted
  assert.equal(s.left, 579.5);
  assert.equal(s.day, 21);
  assert.equal(s.daysLeft, 9);
  assert.equal(s.perDay, 64.39);             // 579.5 / 9
  assert.equal(s.perDaySoFar, 20.02);        // 420.5 / 21
  assert.equal(s.categories[1].spent, 120.5);
  assert.equal(s.categories[1].left, 29.5);
});

test('budget: "ahead of pace" starts just past 5 points above the calendar', () => {
  // Day 21 of 30 is 70% of the month, so the edge is 75% of the limit: RM 750.
  assert.equal(budget({ transactions: [spend(750, '2026-11-10')] }).verdict, 'On pace');
  assert.equal(budget({ transactions: [spend(750.01, '2026-11-10')] }).verdict, 'Ahead of pace');
});

test('budget: spending exactly the limit is not over; one sen more is', () => {
  assert.equal(budget({ transactions: [spend(1000, '2026-11-10')] }).over, false);
  const over = budget({ transactions: [spend(1000.01, '2026-11-10')] });
  assert.equal(over.over, true);
  assert.equal(over.verdict, 'Over your limit');
  assert.equal(over.perDay, 0);              // nothing left to spend per day
});

test('budget: a category over its own limit is flagged', () => {
  const s = budget({ transactions: [spend(150, '2026-11-03', 2)] });
  assert.equal(s.categories[1].over, false);
  assert.equal(budget({ transactions: [spend(150.01, '2026-11-03', 2)] }).categories[1].over, true);
});

test('budget: with no overall limit the category limits are added up', () => {
  assert.equal(budget({ limit: null }).limit, 750);
  const none = budgetSummary({ month: '2026-11', today: '2026-11-21', limit: null, categories: [], transactions: [] });
  assert.equal(none.hasLimit, false);
  assert.equal(none.verdict, 'No limit set');
});

test('budget: weeks split the month and know if they are done, now or ahead', () => {
  const s = budget({ transactions: [spend(10, '2026-11-07'), spend(20, '2026-11-08'), spend(5, '2026-11-29')] });
  assert.deepEqual(s.weeks.map((w) => [w.days, w.spent, w.state]), [
    ['Days 1 to 7', 10, 'done'], ['Days 8 to 14', 20, 'done'], ['Days 15 to 21', 0, 'done'], ['Days 22 to 28', 0, 'ahead'], ['Days 29 to 30', 5, 'ahead']
  ]);
  assert.equal(budget({ today: '2026-11-20' }).weeks[2].state, 'now');
});

test('budget: a past month is complete and a future month has not started', () => {
  assert.equal(budget({ today: '2026-12-03' }).day, 30);
  assert.equal(budget({ today: '2026-12-03' }).daysLeft, 0);
  assert.equal(budget({ today: '2026-10-31' }).day, 0);
});

// ---------- money accounts ----------

test('accounts: a set balance replaces what came before; in adds and out takes away, in the order entered', () => {
  const accounts = [{ id: 1, name: 'Maybank', kind: 'bank' }, { id: 2, name: 'TNG', kind: 'ewallet' }, { id: 3, name: 'Invest', kind: 'investment' }];
  const moves = [
    { id: 1, accountId: 1, kind: 'in', amount: 100, date: '2026-11-01', note: '', transactionId: null },
    { id: 2, accountId: 1, kind: 'set', amount: 2000, date: '2026-11-02', note: '', transactionId: null },   // replaces the 100
    { id: 3, accountId: 1, kind: 'out', amount: 50, date: '2026-11-03', note: 'To TNG', transactionId: null },
    { id: 4, accountId: 2, kind: 'in', amount: 50, date: '2026-11-03', note: 'From Maybank', transactionId: null },
    { id: 5, accountId: 2, kind: 'out', amount: 12.5, date: '2026-11-04', note: 'Lunch', transactionId: 9 },
    { id: 6, accountId: 3, kind: 'set', amount: 1500, date: '2026-11-01', note: '', transactionId: null }
  ];
  const s = accountSummary(accounts, moves);
  assert.deepEqual(s.accounts.map((a) => a.balance), [1950, 37.5, 1500]);
  assert.equal(s.total, 3487.5);
  assert.equal(s.spendable, 1987.5);
  assert.equal(s.invested, 1500);
  assert.equal(s.accounts[0].lastSet, '2026-11-02');
  assert.equal(s.accounts[1].recent[0].fromSpending, true);     // newest first
});

test('accounts: an account with no moves is at 0, and a balance can be below 0', () => {
  const s = accountSummary([{ id: 1, name: 'Card', kind: 'bank' }], [{ id: 1, accountId: 1, kind: 'set', amount: -120, date: '2026-11-01', note: '' }]);
  assert.equal(s.accounts[0].balance, -120);
  assert.equal(accountSummary([{ id: 2, name: 'New', kind: 'cash' }], []).accounts[0].balance, 0);
});

// ---------- food ----------

const eat = (kcal, protein, meal = 'Lunch', food = 'x') => ({ id: 1, meal, food, kcal, protein });
const food = (log, targets = { kcal: 2400, protein: 140 }) => foodSummary({ date: '2026-11-21', targets, log, foods: [] });

test('food: totals and what is left', () => {
  const s = food([eat(640, 20, 'Breakfast'), eat(610, 38), eat(150, 4, 'Snack'), eat(100, 1, 'Snack')]);
  assert.equal(s.kcal, 1500);
  assert.equal(s.protein, 63);
  assert.equal(s.left, 900);
  assert.equal(s.proteinLeft, 77);
  assert.equal(s.verdict, 'On target');
  assert.equal(s.mood, 'wants more protein');
});

test('food: eating exactly the target is on target; one more kcal is over', () => {
  assert.equal(food([eat(2400, 0)]).over, false);
  assert.equal(food([eat(2401, 0)]).over, true);
  assert.equal(food([eat(2401, 0)]).mood, 'concerned');
});

test('food: meals are grouped in the order they were first logged', () => {
  const s = food([eat(100, 1, 'Snack', 'Banana'), eat(600, 30, 'Lunch', 'Rice'), eat(150, 4, 'Snack', 'Teh tarik')]);
  assert.deepEqual(s.meals.map((m) => [m.meal, m.kcal, m.foods]), [['Snack', 250, ['Banana', 'Teh tarik']], ['Lunch', 600, ['Rice']]]);
});

test('food: with no target set nothing is judged', () => {
  const s = food([eat(5000, 0)], { kcal: 0, protein: 0 });
  assert.equal(s.verdict, 'No target set');
  assert.equal(s.over, false);
});

test('food: reaching the protein target makes the mascot proud', () => {
  assert.equal(food([eat(1000, 140)]).mood, 'proud');
});

// ---------- health ----------

const targets = { steps: 8000, sleepMinutes: 450, workouts: 4 };
const health = (days, workouts = [], date = '2026-11-20') => healthSummary({ date, targets, days, workouts });

test('health: the week has seven days and marks today and the days still to come', () => {
  const s = health([]);
  assert.deepEqual(s.week.map((d) => d.name), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.equal(s.week[4].today, true);                    // 20 November 2026 is a Friday
  assert.deepEqual(s.week.map((d) => d.future), [false, false, false, false, false, true, true]);
  assert.equal(s.steps, null);                            // nothing logged is "no data", not zero
});

test('health: looking at a past day, the later days of that week are not "still to come"', () => {
  const s = healthSummary({ date: '2026-11-17', today: '2026-11-20', targets, days: [], workouts: [] });
  assert.equal(s.week[1].today, true);                    // the day being looked at: Tuesday
  assert.deepEqual(s.week.map((d) => d.future), [false, false, false, false, false, true, true]);
});

test('health: reaching the step target exactly counts', () => {
  assert.equal(health([{ day: '2026-11-20', steps: 8000 }]).stepsOk, true);
  const short = health([{ day: '2026-11-20', steps: 7999 }]);
  assert.equal(short.stepsOk, false);
  assert.equal(short.stepsLeft, 1);
});

test('health: sleep shortfall, average heart rate and days on target', () => {
  const s = health([
    { day: '2026-11-16', steps: 9000, sleepMinutes: 480, restingHr: 60 },
    { day: '2026-11-17', steps: 5000, sleepMinutes: 400, restingHr: 64 },
    { day: '2026-11-20', steps: 8200, sleepMinutes: 370, restingHr: 62 }
  ]);
  assert.equal(s.sleepShort, 80);
  assert.equal(s.restingHrWeek, 62);
  assert.equal(s.daysOnTarget, 2);
  assert.equal(s.daysLogged, 3);
});

test('health: water against its target, and weekly averages that skip empty days', () => {
  const s = healthSummary({
    date: '2026-11-20', targets: { ...targets, waterMl: 2500 }, workouts: [],
    days: [{ day: '2026-11-16', steps: 9000, sleepMinutes: 480 }, { day: '2026-11-18', steps: 6001 }, { day: '2026-11-20', waterMl: 1800, sleepMinutes: 400 }]
  });
  assert.equal(s.waterMl, 1800);
  assert.equal(s.waterLeft, 700);
  assert.equal(s.stepsAverage, 7501);                      // (9000 + 6001) / 2, rounded
  assert.equal(s.sleepAverage, 440);
  assert.equal(health([]).waterLeft, null);                // no target: nothing to judge
});

test('health: minutes and kinds of the workouts this week', () => {
  const s = health([], [
    { id: 1, date: '2026-11-16', name: 'Push', kind: 'gym', minutes: 60 },
    { id: 2, date: '2026-11-17', name: 'Run', kind: 'run', minutes: 30 },
    { id: 3, date: '2026-11-18', name: 'Legs', kind: 'gym', minutes: null }
  ]);
  assert.equal(s.workouts.minutes, 90);
  assert.deepEqual(s.workouts.kinds, [{ kind: 'gym', count: 2, minutes: 60 }, { kind: 'run', count: 1, minutes: 30 }]);
});

test('could cut: essential categories are left out; places are ranked by total with count, average and per month', () => {
  const categories = [{ id: 1, name: 'Rent', essential: true }, { id: 2, name: 'Eating out' }, { id: 3, name: 'Shopping' }];
  const t = (categoryId, what, amount) => ({ categoryId, what, amount, date: '2026-10-01' });
  const r = reducibleSpending({ categories, months: 3, transactions: [
    t(1, 'Rent', 1200), t(2, 'Grab', 30), t(2, 'Grab', 33), t(2, 'Burger King', 9.9), t(3, 'Shopee', 120)
  ] });
  assert.equal(r.total, 192.9);
  assert.equal(r.perMonth, 64.3);
  assert.deepEqual(r.byCategory.map((c) => c.category), ['Shopping', 'Eating out']);
  assert.deepEqual(r.top[1], { what: 'Grab', category: 'Eating out', total: 63, count: 2, average: 31.5, perMonth: 21 });
  assert.deepEqual(r.essential, ['Rent']);
  // Each category lists its places, biggest first.
  assert.deepEqual(r.byCategory[1].places, [
    { what: 'Grab', total: 63, count: 2, perMonth: 21 }, { what: 'Burger King', total: 9.9, count: 1, perMonth: 3.3 }]);
});

test('could cut: after six places in a category, the rest are added up as one', () => {
  const transactions = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ categoryId: 1, what: `Shop ${n}`, amount: 100 - n, date: '2026-10-01' }));
  const places = reducibleSpending({ categories: [{ id: 1, name: 'Food' }], transactions, months: 1 }).byCategory[0].places;
  assert.equal(places.length, 7);
  assert.deepEqual(places[6], { what: '2 other places', total: 185, count: 2, perMonth: 185, rest: true });
});

test('spending by month: the total of each month and what it went on, oldest month first', () => {
  const t = (date, category, amount) => ({ date, category, amount });
  assert.deepEqual(monthlySpending([t('2026-10-03', 'Food', 12), t('2026-09-30', 'Rent', 900), t('2026-10-20', 'Food', 8.5), t('2026-10-21', 'Rent', 900)]), [
    { month: '2026-09', total: 900, byCategory: { Rent: 900 } },
    { month: '2026-10', total: 920.5, byCategory: { Food: 20.5, Rent: 900 } }
  ]);
  assert.deepEqual(monthlySpending([]), []);
});

test('months between two months, counting both ends', () => {
  assert.equal(monthsBetween('2026-01', '2026-03'), 3);
  assert.equal(monthsBetween('2025-11', '2026-02'), 4);
  assert.equal(monthsBetween('2026-05', '2026-05'), 1);
});

test('spending spans: this month, 3 months, a year and all time each end with the month shown', () => {
  const categories = [{ id: 1, name: 'Rent', essential: true }, { id: 2, name: 'Food' }];
  const t = (date, categoryId, amount) => ({ date, categoryId, category: categoryId === 1 ? 'Rent' : 'Food', what: categoryId === 1 ? 'Rent' : 'Lunch', amount });
  const transactions = [t('2025-06-10', 2, 10), t('2026-08-05', 2, 30), t('2026-10-02', 1, 900), t('2026-10-15', 2, 20)];
  const s = spendingSpans({ categories, transactions, month: '2026-10' });
  assert.deepEqual([s.month.spent, s.month.total, s.month.months, s.month.from], [920, 20, 1, '2026-10-01']);
  assert.deepEqual([s['3m'].spent, s['3m'].total, s['3m'].perMonth], [950, 50, 16.67]);
  assert.deepEqual([s.year.spent, s.year.months, s.year.from], [950, 12, '2025-11-01']);
  assert.deepEqual([s.all.spent, s.all.months, s.all.from], [960, 17, '2025-06-01']);   // June 2025 to October 2026
  // Records that start in August: "a year" covers only August to October, so its average is not spread over empty months.
  const short = spendingSpans({ categories, transactions: transactions.slice(1), month: '2026-10' });
  assert.deepEqual([short.year.months, short.year.from, short.year.perMonth], [3, '2026-08-01', 16.67]);
});

test('a category kept apart (such as fees) is out of the month, the periods and money in, and shown on its own', () => {
  const categories = [{ id: 1, name: 'Fees', limit: 0, essential: true }, { id: 2, name: 'Food', limit: 300 }, { id: 3, name: 'Rent', limit: 0, essential: true }];
  const t = (date, categoryId, amount) => ({ date, categoryId, category: categories[categoryId - 1].name, what: categories[categoryId - 1].name, amount });
  const feb = [t('2026-02-02', 1, 800), t('2026-02-03', 2, 100)];
  // The month: 100 of the 300 limit is spent, and the 800 in fees is listed apart.
  const b = budgetSummary({ month: '2026-02', today: '2026-02-14', limit: null, categories, transactions: feb, leaveOut: ['fees'] });
  assert.deepEqual([b.spent, b.limit, b.left, b.weeks[0].spent, b.verdict], [100, 300, 200, 100, 'On pace']);
  assert.deepEqual([b.apart, b.apartTotal], [[{ category: 'Fees', amount: 800 }], 800]);
  assert.deepEqual(b.categories.map((c) => [c.name, c.spent, c.apart]), [['Fees', 800, true], ['Food', 100, false], ['Rent', 0, false]]);
  // Nothing kept apart: the same numbers as before.
  assert.deepEqual([budgetSummary({ month: '2026-02', today: '2026-02-14', limit: null, categories, transactions: feb }).spent], [900]);
  // The periods: fees are not in what was spent, nor named as essential.
  const s = spendingSpans({ categories, transactions: [t('2026-10-01', 1, 5000), t('2026-10-02', 3, 900), t('2026-10-15', 2, 20)], month: '2026-10', leaveOut: ['Fees'] });
  assert.deepEqual([s.month.spent, s.month.total, s.month.apart, s.month.essential], [920, 20, 5000, ['Rent']]);
  // Money in: the part that paid the fees comes off, as it went straight out again.
  const i = incomeSummary([{ kind: 'in', amount: 6050, date: '2026-10-24', note: 'Money from home' }], '2026-10', 920, 5000);
  assert.deepEqual([i.total, i.apart, i.net, i.sources], [1050, 5000, 130, [{ source: 'Money from home', amount: 6050 }]]);
});

test('a hidden category (such as tuition) counts nowhere and is not shown; the money sent for it comes off its source', () => {
  const categories = [{ id: 1, name: 'Fees', limit: 0, essential: true }, { id: 2, name: 'Food', limit: 300 }, { id: 3, name: 'Rent', limit: 0, essential: true }];
  const t = (date, categoryId, amount) => ({ date, categoryId, category: categories[categoryId - 1].name, what: categories[categoryId - 1].name, amount });
  const feb = [t('2026-02-01', 3, 900), t('2026-02-02', 1, 800), t('2026-02-03', 2, 100)];
  // Fees hidden, rent kept apart: only the 100 on food counts; rent is listed apart; fees appear nowhere.
  const b = budgetSummary({ month: '2026-02', today: '2026-02-14', limit: null, categories, transactions: feb, leaveOut: ['Rent'], hidden: ['fees'] });
  assert.deepEqual([b.spent, b.apart, b.apartTotal], [100, [{ category: 'Rent', amount: 900 }], 900]);
  assert.deepEqual(b.categories.map((c) => c.name), ['Food', 'Rent']);
  assert.deepEqual(b.recent.map((x) => x.category), ['Rent', 'Food']);
  // The periods: hidden fees are neither spent nor counted as kept apart.
  const s = spendingSpans({ categories, transactions: feb, month: '2026-02', hidden: ['Fees'] });
  assert.deepEqual([s.month.spent, s.month.apart, s.month.essential], [1000, 0, ['Rent']]);
  // Money in: the hidden 800 comes off the biggest source, with no line of its own.
  const moves = [{ kind: 'in', amount: 1500, date: '2026-02-01', note: 'Money from home' }, { kind: 'in', amount: 20, date: '2026-02-05', note: 'Refund' }];
  const i = incomeSummary(moves, '2026-02', 100, 900, 800);
  assert.deepEqual([i.total, i.apart, i.sources], [-180, 900, [{ source: 'Money from home', amount: 700 }, { source: 'Refund', amount: 20 }]]);
  // The year: the same. Rent is kept apart and named; fees are not named anywhere.
  const y = yearMoney({ year: '2026', categories, transactions: feb, moves, leaveOut: ['Rent'], hidden: ['Fees'] });
  assert.deepEqual([y.in.sources[0], y.leftOut, y.leftOutTotal, y.in.total, y.out.total], [{ source: 'Money from home', amount: 700 }, [{ category: 'Rent', amount: 900 }], 900, -180, 100]);
});

test('food periods: today, the week and the month, counting only days with something logged', () => {
  const e = (date, kcal, protein) => ({ date, kcal, protein });
  const log = [e('2026-11-02', 2500, 90), e('2026-11-16', 1800, 120), e('2026-11-17', 1000, 40), e('2026-11-17', 900, 50), e('2026-11-18', 2100, 100), e('2026-11-20', 3000, 10)];
  const p = foodPeriods({ day: '2026-11-18', targets: { kcal: 2000, protein: 100 }, log });
  assert.deepEqual(p.day, { from: '2026-11-18', to: '2026-11-18', length: 1, logged: 1, kcal: 2100, protein: 100, averageKcal: 2100, averageProtein: 100, daysOnTarget: 0, daysProteinMet: 1 });
  // The week of Wednesday 18 November runs Monday 16 to Sunday 22; the 20th is after "today", so it is not counted yet.
  assert.deepEqual([p.week.logged, p.week.averageKcal, p.week.daysOnTarget, p.week.daysProteinMet], [3, 1933, 2, 2]);
  assert.deepEqual([p.month.logged, p.month.length, p.month.kcal], [4, 30, 8300]);
  // With no targets set, there is no verdict, only the numbers.
  assert.equal(foodPeriods({ day: '2026-11-18', targets: { kcal: 0, protein: 0 }, log }).week.daysOnTarget, null);
});

test('the recipes are quick home cooking: 20 minutes or less, no noodles or oats, every ingredient costed', () => {
  for (const r of RECIPES) {
    assert.ok(r.minutes <= MAX_MINUTES, `${r.name} takes ${r.minutes} minutes`);
    assert.ok(!/noodle|mee|maggi|pasta|oat/i.test(`${r.name} ${r.ingredients.map((x) => x.item).join(' ')}`), r.name);
    assert.ok(r.ingredients.every((x) => x.cost > 0), r.name);
    assert.ok(r.equipment.every((e) => EQUIPMENT.includes(e)), r.name);
    assert.ok(r.meals.length > 0 && r.meals.every((m) => MEAL_TIMES.includes(m)), `${r.name} says which meals it suits`);
    // Halal only: never pork, lard, bacon, ham or alcohol (wine, beer, mirin, rum).
    assert.ok(!/pork|lard|bacon|ham\b|wine|beer|mirin|rum\b|sake/i.test(r.ingredients.map((x) => x.item).join(' ')), `${r.name} is halal`);
  }
  // Every meal of the day has several recipes to choose from.
  for (const meal of MEAL_TIMES) assert.ok(RECIPES.filter((r) => r.meals.includes(meal)).length >= 4, `${meal} has choice`);
  // The owner's kitchen (a stove, an air fryer and a toaster) can make every recipe.
  const mine = new Set(['Stove', 'Air fryer', 'Toaster']);
  assert.ok(RECIPES.every((r) => r.equipment.every((e) => mine.has(e))));
});

test('what to eat: recipes that fit what is left come first, protein counts more after a workout, missing things are costed', () => {
  const ing = (item, cost) => ({ item, amount: '1', cost });
  const recipes = [
    { id: 'a', name: 'Chicken and rice', kcal: 600, protein: 45, equipment: ['Air fryer'], ingredients: [ing('Chicken', 4), ing('Rice', 0.4)] },
    { id: 'b', name: 'Oats', kcal: 450, protein: 15, equipment: [], ingredients: [ing('Oats', 0.5), ing('Milk', 1.5)] },
    { id: 'c', name: 'Big pasta', kcal: 1100, protein: 40, equipment: ['Stove'], ingredients: [ing('Pasta', 1)] }
  ];
  const kitchen = { equipment: ['Air fryer'], pantry: ['rice', 'Oats'] };
  const s = suggestMeals({ recipes, kitchen, left: { kcal: 800, protein: 60 }, targets: { kcal: 2200, protein: 140 }, workedOut: true });
  assert.deepEqual(s.recipes.map((r) => r.id), ['a', 'b']);                     // 'c' needs a stove the kitchen does not have
  assert.deepEqual(s.needsEquipment.map((r) => [r.id, r.lacks]), [['c', ['Stove']]]);
  assert.deepEqual(s.recipes[0].missing.map((x) => x.item), ['Chicken']);        // the pantry match ignores capitals
  assert.deepEqual([s.recipes[0].cost, s.recipes[0].toBuy], [4.4, 4]);
  assert.deepEqual(s.recipes[0].why, ['fits the 800 kcal left', 'high protein after your workout', 'about RM 4.00 to buy']);
  assert.equal(s.quick, undefined);                                              // home cooking only: no takeout suggestions
});

test('what to eat with nothing set up: nothing is hidden, and each recipe still says what it needs', () => {
  const recipes = [{ id: 'x', name: 'Stir-fry', kcal: 650, protein: 40, equipment: ['Stove'], ingredients: [{ item: 'Tofu', amount: '1', cost: 1.8 }] }];
  const s = suggestMeals({ recipes, kitchen: { equipment: [], pantry: [] }, left: { kcal: 0, protein: 0 }, targets: { kcal: 0, protein: 0 } });
  assert.equal(s.kitchenKnown, false);
  assert.deepEqual([s.recipes.length, s.needsEquipment.length, s.recipes[0].lacks], [1, 0, ['Stove']]);
  assert.deepEqual(s.recipes[0].why, ['about RM 1.80 to buy']);                  // no targets: no claim about fitting
});

test('preferences: a disliked side is left out, a recipe that needs a disliked food is not suggested', () => {
  const recipes = [
    { id: 'a', name: 'Chicken and rice', kcal: 600, protein: 45, minutes: 20, equipment: [], ingredients: [{ item: 'Chicken', amount: '1', cost: 4 }, { item: 'Cucumber', amount: 'half', cost: 0.5, optional: true }] },
    { id: 'b', name: 'Cucumber salad', kcal: 150, protein: 3, minutes: 5, equipment: [], ingredients: [{ item: 'Cucumber', amount: '1', cost: 1 }] },
    { id: 'c', name: 'Pickle toast', kcal: 300, protein: 8, minutes: 4, equipment: [], ingredients: [{ item: 'Bread', amount: '2', cost: 0.6 }, { item: 'Pickles', amount: '3', cost: 0.5 }] }
  ];
  const s = suggestMeals({ recipes, kitchen: { equipment: [], pantry: [] }, left: { kcal: 0, protein: 0 }, targets: { kcal: 0, protein: 0 },
    preferences: { avoid: ['cucumber', 'Pickle'], priority: 'protein' } });
  assert.deepEqual(s.recipes.map((r) => r.id), ['a']);
  assert.equal(s.skipped, 2);
  assert.deepEqual([s.recipes[0].ingredients.map((x) => x.item), s.recipes[0].cost, s.recipes[0].why.at(-1)], [['Chicken'], 4, 'without cucumber']);
});

test('priority: quickest or cheapest can change which recipe comes first', () => {
  const recipes = [
    { id: 'slow', name: 'Slow protein', kcal: 600, protein: 50, minutes: 20, equipment: [], ingredients: [{ item: 'Beef', amount: '1', cost: 9 }] },
    { id: 'fast', name: 'Fast toast', kcal: 400, protein: 15, minutes: 4, equipment: [], ingredients: [{ item: 'Bread', amount: '2', cost: 0.6 }] }
  ];
  const first = (priority) => suggestMeals({ recipes, kitchen: { equipment: [], pantry: [] }, left: { kcal: 0, protein: 0 }, targets: { kcal: 0, protein: 0 }, preferences: { avoid: [], priority } }).recipes[0].id;
  assert.deepEqual([first('protein'), first('time'), first('cost')], ['slow', 'fast', 'fast']);
});

test('targets from a weight goal: worked out, judged, and never below a safe floor', () => {
  // 90 kg, 180 cm, 20, male, light activity: BMR 1,930; maintenance 2,654.
  const steady = targetsFromGoal({ weightKg: 90, heightCm: 180, goalKg: 84, age: 20, sex: 'male', activity: 'light', weeks: 10 });
  assert.deepEqual([steady.maintenance, steady.weekly, steady.deficit, steady.calories, steady.pace, steady.floorUsed], [2654, 0.6, 660, 1990, 'realistic', false]);
  assert.equal(steady.protein, 160);
  // 10 kg in 8 weeks: 1.25 kg a week is about 1.4% of body weight, and would need 1,280 kcal, under the floor.
  const fast = targetsFromGoal({ weightKg: 90, heightCm: 180, goalKg: 80, age: 20, sex: 'male', activity: 'light', weeks: 8 });
  assert.deepEqual([fast.weekly, fast.pace, fast.calories, fast.floorUsed, fast.steadyWeeks], [1.25, 'aggressive', 1500, true, 15]);
  assert.equal(targetsFromGoal({ weightKg: 90, heightCm: 180, goalKg: 80, age: 20, sex: 'male', activity: 'light', weeks: 5 }).pace, 'too fast');
});

test('regular expenses: the same place at the same amount twice or more is suggested, unless already saved', () => {
  const t = (date, what, amount, category = 'Eating out', account = 'Maybank') => ({ date, what, amount, category, account });
  const spending = [t('2026-03-09', 'Burger place', 12.5), t('2026-03-13', 'Burger place', 12.5), t('2026-03-17', 'burger place', 12.5),
    t('2026-03-10', 'Rice shop', 21.4), t('2026-03-03', 'Rice shop', 21.4), t('2026-03-05', 'Delivery', 22.1), t('2026-03-06', 'Delivery', 24.5)];
  const s = suggestRegulars(spending);
  assert.deepEqual(s.map((r) => [r.name, r.amount, r.count]), [['Burger place', 12.5, 3], ['Rice shop', 21.4, 2]]);   // Delivery differs in amount each time
  assert.equal(s[1].last, '2026-03-10');
  assert.deepEqual(suggestRegulars(spending, [{ name: 'Burger place', amount: 12.5 }]).map((r) => r.name), ['Rice shop']);
  // A saved name that only contains the bank's name still counts as saved; a different amount does not.
  assert.deepEqual(suggestRegulars(spending, [{ name: 'Burger place: chicken meal and fries', amount: 12.5 }]).map((r) => r.name), ['Rice shop']);
  assert.deepEqual(suggestRegulars(spending, [{ name: 'Burger place', amount: 8.5 }]).map((r) => r.name), ['Burger place', 'Rice shop']);
});

test('income: money in during the month by source, without moves between your own accounts', () => {
  const moves = [
    { kind: 'in', amount: 6050, date: '2026-10-24', note: 'Money from home' },
    { kind: 'in', amount: 13.5, date: '2026-10-08', note: 'Paid back by a friend' },
    { kind: 'in', amount: 10, date: '2026-10-09', note: 'Paid back by a friend' },
    { kind: 'in', amount: 200, date: '2026-10-17', note: 'From Maybank', transfer: true },   // own money moved: not income
    { kind: 'in', amount: 999, date: '2026-09-30', note: 'Money from home' },                // another month
    { kind: 'out', amount: 50, date: '2026-10-10', note: 'Lunch' }
  ];
  const s = incomeSummary(moves, '2026-10', 3333.2);
  assert.equal(s.total, 6073.5);
  assert.equal(s.net, 2740.3);
  assert.deepEqual(s.sources, [{ source: 'Money from home', amount: 6050 }, { source: 'Paid back by a friend', amount: 23.5 }]);
  assert.deepEqual(incomeSummary([], '2026-10', 0), { total: 0, net: 0, apart: 0, sources: [] });
});

test('weight: BMI is weight divided by height in metres squared, once a height is set', () => {
  assert.equal(weightTrend([{ day: '2026-11-18', weightKg: 72.5 }], null, 175).bmi, 23.7);
  assert.equal(weightTrend([{ day: '2026-11-18', weightKg: 72.5 }]).bmi, null);
});

test('weight: latest, change over 30 days and distance to the goal the user set', () => {
  const w = (day, weightKg) => ({ day, weightKg });
  const t = weightTrend([w('2026-09-01', 75), w('2026-10-22', 73.4), w('2026-11-05', 72.9), w('2026-11-20', 72.1)], 70);
  assert.deepEqual(t.latest, { date: '2026-11-20', kg: 72.1 });
  assert.equal(t.change30, -1.3);                          // from 22 Oct, the first weight in the last 30 days
  assert.equal(t.toGoal, 2.1);
  assert.equal(t.points.length, 4);
  assert.equal(weightTrend([w('2026-11-20', 72.1)]).change30, null);   // one weight: no change yet
  assert.equal(weightTrend([]).latest, null);
  assert.equal(weightTrend([w('2026-11-20', 68)], 70).toGoal, -2);    // below the goal
});

test('health: only this week\'s workouts are counted', () => {
  const s = health([], [{ id: 1, date: '2026-11-16', name: 'Pull' }, { id: 2, date: '2026-11-15', name: 'Last week' }]);
  assert.equal(s.workouts.done, 1);
  assert.equal(s.workouts.target, 4);
});

test('places: the distance between two points', () => {
  assert.equal(distanceKm({ lat: 3, lng: 101 }, { lat: 3, lng: 101 }), 0);
  assert.ok(Math.abs(distanceKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) - 111.19) < 0.01);   // one degree north is about 111 km
});

test('places: the square reaches the edge point from home, payments are matched by name, most visited first', () => {
  const area = { name: 'Test Mall', lat: 3.1, lng: 101.6 };
  const edge = { name: 'Station', lat: 3.1, lng: 101.62 };
  const places = [
    { name: 'Noodle Bar', halal: 'unknown', lat: 3.1, lng: 101.6 },
    { name: 'Rice House', halal: 'certified', lat: 3.1, lng: 101.6, match: ['rice house test mall', 'ricehse'] },
    { name: 'Far Cafe', halal: 'muslimFriendly', lat: 3.5, lng: 101.6 },
    { name: 'Old Diner', halal: 'certified', lat: 3.1, lng: 101.6, closed: '2026-03-20' }
  ];
  const t = (what, amount, date) => ({ what, amount, date });
  const r = foodPlaces({ places, area, edge, transactions: [t('RICE HOUSE TEST MALL', 12, '2026-03-02'), t('Ricehse', 8.5, '2026-03-09'), t('noodle bar', 20, '2026-02-01'), t('Other shop', 99, '2026-03-01'), t('Old Diner', 7, '2026-01-05')] });
  assert.equal(r.centre.isHome, false);                                   // no home: the area is the centre
  assert.ok(Math.abs(r.halfKm - 2.22) < 0.01);
  assert.deepEqual(r.places.map((p) => [p.name, p.visits, p.spent, p.average, p.last]),
    [['Rice House', 2, 20.5, 10.25, '2026-03-09'], ['Noodle Bar', 1, 20, 20, '2026-02-01'], ['Old Diner', 1, 7, 7, '2026-01-05'], ['Far Cafe', 0, 0, null, null]]);
  assert.equal(r.places[0].match, undefined);                             // the match words are not sent out
  assert.deepEqual(r.places.map((p) => p.inside), [true, true, true, false]);   // 44 km north is outside the square
  // A closed place keeps its visits, but is not counted among the places to go.
  assert.deepEqual(r.counts, { certified: 1, muslimFriendly: 1, porkFree: 0, unknown: 1, notHalal: 0 });
  assert.equal(r.open, 3);
  assert.deepEqual(r.visited, { places: 3, visits: 4, spent: 47.5 });
  const home = foodPlaces({ places, area, edge, transactions: [], home: { lat: 3.1, lng: 101.61 } });
  assert.equal(home.centre.isHome, true);
  assert.ok(Math.abs(home.halfKm - 1.11) < 0.01);
  assert.ok(Math.abs(home.bounds.east - 101.62) < 1e-6);                  // the square's side passes through the edge point
});

test('places data: every place has a known halal status with a reason and a source, and names are unique', () => {
  assert.ok(PLACES.length >= 40);
  const names = new Set();
  for (const p of PLACES) {
    assert.ok(HALAL_STATUS.includes(p.halal), p.name);
    assert.ok(p.price === null || PRICES.includes(p.price), p.name);
    assert.ok(p.basis === null || BASES.includes(p.basis), p.name);
    assert.equal(p.exact, p.lat !== AREAS.find((a) => a.name === p.area).lat || p.lng !== AREAS.find((a) => a.name === p.area).lng, p.name);
    if (p.halal !== 'unknown') assert.ok(p.basis, `${p.name} needs a reason for its halal status`);
    if (p.halal === 'certified') assert.ok(['outlet', 'brand'].includes(p.basis), p.name);
    if (p.source === null) assert.match(p.reported, /^\d{4}-\d{2}-\d{2}$/, `${p.name} needs a source or the day it was reported`);
    else assert.match(p.source, /^https:\/\//, p.name);
    if (p.closed !== undefined) assert.match(p.closed, /^\d{4}-\d{2}-\d{2}$/, p.name);
    assert.ok(!names.has(p.name.toLowerCase()), `${p.name} twice`);
    names.add(p.name.toLowerCase());
  }
  assert.ok(AREAS.every((a) => Math.abs(a.lat) <= 90 && Math.abs(a.lng) <= 180));
  assert.match(CHECKED, /^\d{4}-\d{2}-\d{2}$/);
});

// ---------- the training plan ----------

test('plan day: the week, the day number and the session come from the start day and the weekday', () => {
  // Day 1 is Monday 7 December 2026. Wednesday the 9th is Day 3 of Week 1, a legs day with 3 push-up sets.
  assert.deepEqual(planDay('2026-12-07', '2026-12-09'), { state: 'during', session: 'legs', week: 1, dayNumber: 3, daysToStart: 0, ladder: { week: 1, sets: 3, reps: '10 to 12' } });
  assert.deepEqual([planDay('2026-12-07', '2026-12-21').week, planDay('2026-12-07', '2026-12-21').ladder.sets], [3, 5]);   // Day 15
  assert.deepEqual([planDay('2026-12-07', '2026-12-05').state, planDay('2026-12-07', '2026-12-05').daysToStart], ['before', 2]);
  assert.equal(planDay('2026-12-07', '2027-01-04').state, 'after');                       // Day 29: the four weeks are over
  assert.deepEqual([planDay(null, '2026-12-13').state, planDay(null, '2026-12-13').session], ['not set', 'light']);
  // Sunday is light: no ab circuit and no recovery session on the list.
  assert.deepEqual(checklistFor('2026-12-13', '2026-12-07').map((c) => c.id), ['main', 'pushups', 'flex', 'fuel', 'log', 'breathe', 'meditate', 'sleep', 'task', 'study', 'urge']);
});

test('fitness status: the check list, the streak, the stats and the level', () => {
  const c = (day, item, count = 1) => ({ day, item, count });
  const checks = [c('2026-12-07', 'main'), c('2026-12-07', 'flex'), c('2026-12-07', 'log'), c('2026-12-07', 'breathe'),
    c('2026-12-08', 'main'), c('2026-12-08', 'sleep'), c('2026-12-08', 'breathe'), c('2026-12-08', 'pushups', 2),
    c('2026-12-09', 'pushups', 5), c('2026-12-09', 'abs')];
  const tests = [{ id: 1, date: '2026-12-06', test: 'pushups', value: 20 }, { id: 2, date: '2026-12-09', test: 'pushups', value: 23 },
    { id: 3, date: '2026-12-06', test: 'wallsit', value: 50 }, { id: 4, date: '2026-12-10', test: 'plank', value: 90 }];   // the plank is in the future
  const s = fitnessStatus({ day: '2026-12-09', start: '2026-12-07', checks, tests, pastBest: { pushups: 35 } });
  // Today: the main session is not done yet, so the streak counts Monday and Tuesday.
  assert.deepEqual([s.streak, s.missedYesterday, s.plan.dayNumber, s.plan.session], [2, false, 3, 'legs']);
  const push = s.checklist.find((x) => x.id === 'pushups');
  assert.deepEqual([push.count, push.target, push.done, push.name], [3, 3, true, '3 push-up sets of 10 to 12 (with rows)']);   // 5 ticks, 3 asked for
  assert.equal(s.checklist[0].name, 'Legs session');
  assert.deepEqual(s.required, { done: 2, of: 12 });            // abs and push-ups; recovery is optional
  // Stats are ratings from 1 to 99, set at the stat check on Day 1 (Monday 7th). Tests up to 2 days after it count:
  // push-ups 23 is STR 28 (the line runs 15 reps at 20, 25 at 30), and the old record of 35 would be 36.
  const stat = (id) => s.stats.find((x) => x.id === id);
  assert.deepEqual([stat('STR').rating, stat('STR').tests[0].pastRating, stat('STR').change], [28, 36, null]);
  // The aim is the result of 5 ratings higher, so always more than you did: 33 is 29.5 reps, rounded up to 30.
  assert.equal(stat('STR').aims[0].text, 'do 30 push-ups in a row');
  // A 50 s wall sit is VIT 25. No plank yet: not rated, but its first aim comes from the other body tests (27 + 5).
  assert.deepEqual([stat('VIT').rating, stat('COR').measured, stat('COR').aims[0].text], [25, false, 'hold a plank for 55 seconds']);
  // A stat with no test is not rated, even with daily life behind it; mind stats wait for their tests.
  assert.deepEqual(['DIS', 'WIL', 'FOC'].map((id) => stat(id).rating), [null, null, null]);
  // The level is the average of the rated stats: (28 + 25) / 2, rounded.
  assert.deepEqual([s.level, s.title, s.rated, s.nextTitle], [27, 'Fighter', 2, { level: 40, title: 'Veteran', away: 13 }]);
  assert.deepEqual([s.check.last, s.check.next, s.check.inDays, s.check.provisional], ['2026-12-07', '2026-12-21', 12, false]);
  assert.deepEqual(s.progress, { done: 2, of: 28, percent: 7 });
  assert.deepEqual(s.week.slice(0, 3).map((d) => [d.name, d.done, d.today]), [['Mon', true, false], ['Tue', true, false], ['Wed', false, true]]);
  assert.deepEqual(s.tests.map((t) => t.id), [2, 3, 1]);        // newest first, nothing from the future
  // Friday: Thursday was missed and Friday not done yet, so "never miss twice" applies.
  const fri = fitnessStatus({ day: '2026-12-11', start: '2026-12-07', checks, tests });
  assert.deepEqual([fri.streak, fri.missedYesterday], [0, true]);
  // The stat check comes every 14 days from Day 1, and is marked on the week.
  const day15 = fitnessStatus({ day: '2026-12-21', start: '2026-12-07', checks, tests });
  assert.deepEqual([day15.check.today, day15.check.number, day15.week[0].check], [true, 2, true]);
  // A brand-new user is never told they missed a day.
  assert.equal(fitnessStatus({ day: '2026-12-11' }).missedYesterday, false);
});

// ---------- the improver's stats ----------

test('ratings: 1 is the very start, 99 is the best in the world; a time is better when lower', () => {
  const push = TESTS.find((t) => t.id === 'pushups'), row = TESTS.find((t) => t.id === 'row'), reach = TESTS.find((t) => t.id === 'sitreach');
  assert.deepEqual([ratingFor(push, 0), ratingFor(push, 20), ratingFor(push, 5000), resultAt(push, 99)], [1, 25, 99, 1000]);
  assert.deepEqual([ratingFor(row, 400), ratingFor(row, 130), ratingFor(row, 60)], [1, 50, 99]);
  assert.deepEqual([ratingFor(reach, -30), ratingFor(reach, 0)], [1, 40]);
  // Habits: 7 days in the year is 10, every day for a year is 99.
  assert.deepEqual([habitRating(0), habitRating(7), habitRating(365)], [1, 10, 99]);
});

test('a stat is made of its tests and the rest of the app: training, study, food', () => {
  // Two weeks of the main session and the most important task, one week of food on target; no study ticks yet.
  const twoWeeks = (d) => d >= '2026-12-06' && d < '2026-12-20';
  const food = ['13', '14', '15', '16', '17', '18', '19'].map((d) => ({ date: `2026-12-${d}`, kcal: 2050, protein: 90 }));
  const s = statSheet({
    day: '2026-12-20', hasTicks: true, ticksOn: (d) => (twoWeeks(d) ? { main: 1, task: 1 } : {}),
    tests: [{ id: 1, date: '2026-12-20', test: 'routine', value: 56 }],
    life: { food: { targets: { kcal: 2000, protein: 0 }, days: food }, wam: 73 }
  });
  const dis = s.stats.find((x) => x.id === 'DIS');
  // The questions give 50 (counted 3 times); main and task 14 days each give 20; study 1; food on target 7 days 10;
  // food logged 7 days 10. (150 + 20 + 20 + 1 + 10 + 10) / 8 = 26.4, so 26.
  assert.deepEqual(dis.parts.map((p) => [p.id, p.rating, p.weight]),
    [['routine', 50, 3], ['tick:main', 20, 1], ['tick:task', 20, 1], ['tick:study', 1, 1], ['diet', 10, 1], ['foodLog', 10, 1]]);
  assert.equal(dis.rating, 26);
  // A part that is not in use is left out, so an empty screen never pulls a stat down: no protein target here.
  assert.ok(!s.stats.find((x) => x.id === 'STR').parts.some((p) => p.id === 'protein'));
  // Knowledge has grades behind it, but no test yet, so it is not rated.
  assert.deepEqual([s.stats.find((x) => x.id === 'KNW').rating, s.check.provisional], [null, true]);
});
