// The improver's stats: what each one means, the test for each, and the parts of the app each one reads.
// Every stat is a rating from 1 to 99 of what a body or mind with that rating can do. 1 is the very start;
// 99 is close to impossible, the best in the world.
//
// The improver only reads the tracker (grades, food, health, budget, the plan's ticks). It never writes to it.

export const CHECK_EVERY = 14;      // a stat check on Day 1 of the plan, then every 14 days
export const CHECK_GRACE = 2;       // tests up to 2 days after a check day still count for it
export const RATING_MIN = 1;
export const RATING_MAX = 99;
export const PUSH = 5;              // "at your best you can do": the result of a rating 5 above yours, on purpose
export const TEST_WEIGHT = 3;       // a test counts 3 times as much as one part of daily life, unless it says otherwise

// [rating, result] points; ratings in between follow a straight line.
const at = (...values) => [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99].map((r, i) => [r, values[i]]);
const PERCENT = at(0, 15, 28, 38, 47, 56, 65, 74, 83, 92, 100);

// kind: number (you type the result), game, quiz, questions or list (run in the app).
// `can` is for body tests: what a rating means, with {v} for the number. `needs`: equipment it needs.
export const TESTS = [
  // ----- body -----
  { id: 'pushups', stat: 'STR', kind: 'number', name: 'Push-ups in a row', unit: 'reps', can: 'do {v} push-ups in a row',
    anchors: at(0, 5, 15, 25, 40, 55, 75, 100, 150, 300, 1000) },
  { id: 'rope', stat: 'STA', kind: 'number', name: 'Jump rope without stopping', unit: 'jumps', can: 'jump rope {v} times without stopping',
    anchors: at(1, 20, 60, 120, 250, 500, 900, 1500, 2500, 5000, 15000) },
  { id: 'swings', stat: 'AGI', kind: 'number', name: 'Bat swings in a row', unit: 'swings', can: 'swing the bat {v} times in a row',
    anchors: at(1, 20, 50, 100, 200, 350, 550, 800, 1200, 2000, 5000) },
  { id: 'wallsit', stat: 'VIT', kind: 'number', name: 'Wall sit', unit: 'seconds', can: 'hold a wall sit for {v}',
    anchors: at(3, 20, 40, 60, 90, 120, 180, 270, 420, 900, 3600) },
  { id: 'plank', stat: 'COR', kind: 'number', name: 'Plank', unit: 'seconds', can: 'hold a plank for {v}',
    anchors: at(3, 15, 30, 50, 75, 110, 160, 240, 420, 1200, 7200) },
  { id: 'sitreach', stat: 'FLX', kind: 'number', name: 'Sit and reach', unit: 'cm', min: -60, can: 'reach {v}',
    about: 'Sit with straight legs, feet flat against a box or wall. Reach forward slowly with both hands and hold 2 seconds. Measure from your toes: past them is plus, short of them is minus.',
    anchors: at(-30, -20, -12, -6, 0, 5, 10, 15, 20, 27, 35) },
  { id: 'pullups', stat: 'STR', kind: 'number', name: 'Pull-ups in a row', unit: 'reps', needs: ['Pull-up bar', 'Gym'], can: 'do {v} pull-ups in a row',
    anchors: at(0, 1, 3, 6, 10, 14, 19, 25, 35, 50, 80) },
  { id: 'dbpress', stat: 'STR', kind: 'number', name: 'Dumbbell bench press, heaviest for 8 reps (one hand)', unit: 'kg', needs: ['Gym'], can: 'bench press a {v} dumbbell 8 times',
    anchors: at(1, 4, 8, 12, 16, 22, 28, 36, 46, 60, 90) },
  { id: 'squat', stat: 'VIT', kind: 'number', name: 'Back squat, heaviest for 5 reps', unit: 'kg', needs: ['Gym'], can: 'back squat {v} for 5 reps',
    anchors: at(5, 20, 35, 50, 65, 85, 105, 130, 165, 220, 400) },
  { id: 'row', stat: 'STA', kind: 'number', name: 'Rowing machine, 500 m', unit: 'seconds', needs: ['Gym'], lower: true, can: 'row 500 m in {v}',
    anchors: at(400, 240, 180, 160, 145, 130, 118, 108, 98, 88, 78) },
  { id: 'hangraise', stat: 'COR', kind: 'number', name: 'Hanging knee raises in a row', unit: 'reps', needs: ['Pull-up bar', 'Gym'], can: 'do {v} hanging knee raises in a row',
    anchors: at(0, 2, 5, 10, 15, 20, 27, 35, 50, 75, 120) },

  // ----- mind -----
  { id: 'routine', stat: 'DIS', kind: 'questions', name: 'The last two weeks', unit: 'points', minutes: 2,
    about: 'Eight questions about what you actually did in the last 14 days. Count the days honestly.', anchors: PERCENT },
  { id: 'gonogo', stat: 'WIL', kind: 'game', name: 'Hold back', unit: 'points', minutes: 1,
    about: 'Shapes flash one at a time. Tap fast for most of them, and hold back for one kind. Speed and holding back both count.',
    anchors: at(0, 20, 35, 45, 55, 63, 70, 77, 85, 93, 100) },
  { id: 'choices', stat: 'WIL', kind: 'questions', name: 'Now or later', unit: 'points', minutes: 2,
    about: 'Ten choices between money now and money later. Take the one you would really take.', anchors: PERCENT },
  { id: 'stroop', stat: 'FOC', kind: 'game', name: 'Ink, not word', unit: 'points', minutes: 1,
    about: 'Colour words appear in a different colour. Press the colour of the ink, not the word. One minute.',
    anchors: at(0, 10, 18, 25, 31, 37, 43, 50, 58, 68, 85) },
  { id: 'vocab', stat: 'KNW', kind: 'quiz', name: 'Words', unit: 'points', minutes: 3,
    about: 'Fifteen words. Pick the closest meaning. Some are hard on purpose.', anchors: PERCENT },
  { id: 'books', stat: 'KNW', kind: 'number', weight: 1, name: 'Books finished in the last 12 months', unit: 'books',
    anchors: at(0, 1, 3, 6, 10, 15, 25, 40, 60, 100, 200) },
  { id: 'logic', stat: 'ANA', kind: 'quiz', name: 'Puzzles', unit: 'points', minutes: 6,
    about: 'Ten short puzzles in six minutes. The first answer that looks right is often not.', anchors: PERCENT },
  { id: 'chess', stat: 'ANA', kind: 'number', weight: 2, name: 'Chess rating (rapid, any site)', unit: 'rating',
    anchors: at(100, 400, 700, 900, 1100, 1300, 1500, 1750, 2000, 2400, 2850) },
  { id: 'uses', stat: 'CRE', kind: 'list', name: 'Other uses', unit: 'ideas', minutes: 2,
    about: 'You get an everyday object. Write as many different uses for it as you can in two minutes, one per line.',
    anchors: at(0, 2, 4, 6, 8, 10, 13, 16, 20, 26, 40) },
  { id: 'made', stat: 'CRE', kind: 'number', weight: 1, name: 'Things you made and finished in the last 3 months', unit: 'things',
    about: 'Code, art, music, writing, a dish you invented: anything you made and finished.', anchors: at(0, 1, 2, 3, 5, 7, 10, 15, 20, 30, 50) },
  { id: 'cues', stat: 'SKL', kind: 'quiz', name: 'Know your techniques', unit: 'points', minutes: 3,
    about: 'Ten questions on the technique guides: which cue belongs to which exercise.', anchors: PERCENT },
  { id: 'who5', stat: 'WEL', kind: 'questions', name: 'How the last two weeks felt', unit: 'points', minutes: 1,
    about: 'Five questions, the WHO-5 wellbeing check. There is no right answer; answer how it really was.',
    anchors: at(0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100) }
];

// Parts of daily life, read from the tracker. Each counts the days in the year before the check (or a value).
export const SIGNALS = {
  'tick:main': 'Main session done', 'tick:abs': 'Ab circuit done', 'tick:flex': 'Flexibility routine done',
  'tick:recovery': 'Recovery session done', 'tick:task': 'Most important task done', 'tick:study': 'Studied as planned',
  'tick:urge': 'Said no to an urge', 'tick:breathe': 'Box breathing done', 'tick:meditate': 'Meditated', 'tick:sleep': 'Slept 7 to 9 hours (ticked)',
  protein: 'Protein target met (Food)', diet: 'Calories within 10% of target (Food)', foodLog: 'Food logged (Food)',
  sleep: 'Slept 7 to 10 hours (Health)', water: 'Water target met (Health)', steps: 'Step target met (Health)',
  workout: 'Workout logged (Health)', noImpulse: 'No could-cut spending (Budget)', wam: 'WAM (Grades)', learned: 'Technique guides learned'
};

export const STATS = [
  { id: 'STR', area: 'body', name: 'Strength', signals: ['protein', 'workout'], why: 'Pushing and pulling strength in your chest, back, shoulders and arms.' },
  { id: 'STA', area: 'body', name: 'Stamina', signals: ['steps', 'tick:main'], why: 'How long you keep going before you have to stop. Heart and lungs.' },
  { id: 'AGI', area: 'body', name: 'Agility', signals: ['workout', 'tick:recovery'], why: 'Fast, repeated rotation: hips, core and shoulders working together.' },
  { id: 'VIT', area: 'body', name: 'Vitality', signals: ['sleep', 'water'], why: 'Leg strength and endurance, and the sleep and water that keep a body going.' },
  { id: 'COR', area: 'body', name: 'Core', signals: ['tick:abs'], why: 'A stiff, strong middle. It protects your back and passes power from legs to arms.' },
  { id: 'FLX', area: 'body', name: 'Flexibility', signals: ['tick:flex'], why: 'Range of movement. It comes from doing it often, not from doing it hard.' },
  { id: 'DIS', area: 'mind', name: 'Discipline', signals: ['tick:main', 'tick:task', 'tick:study', 'diet', 'foodLog'], why: 'Doing what you planned, when you planned it: training, study, food.' },
  { id: 'WIL', area: 'mind', name: 'Willpower', signals: ['tick:urge', 'noImpulse', 'diet'], why: 'Saying no to the urge in front of you: spending, food, the phone.' },
  { id: 'FOC', area: 'mind', name: 'Focus', signals: ['tick:meditate', 'tick:breathe', 'tick:sleep', 'sleep'], why: 'Keeping your attention where you put it. Sleep, meditation and calm feed it.' },
  { id: 'KNW', area: 'mind', name: 'Knowledge', signals: ['wam', 'tick:study'], why: 'What you know: studies, books, words. Grades are only one part.' },
  { id: 'ANA', area: 'mind', name: 'Analysis', signals: [], why: 'Thinking a problem through instead of taking the first answer. Chess counts.' },
  { id: 'CRE', area: 'mind', name: 'Creativity', signals: [], why: 'Finding many ideas, and making things and finishing them.' },
  { id: 'SKL', area: 'mind', name: 'Skills', signals: ['learned'], why: 'Techniques you know well enough to do and to explain.' },
  { id: 'WEL', area: 'mind', name: 'Wellbeing', signals: ['sleep', 'tick:breathe', 'tick:meditate'], why: 'How you are really doing. It has no target and no push: it is here to notice.' }
];

// Habits: days in the year before the check. Every day for a year is 99.
export const HABIT_WINDOW = 365;
export const HABIT_ANCHORS = [[1, 0], [10, 7], [20, 14], [30, 25], [40, 40], [50, 60], [60, 90], [70, 150], [80, 220], [90, 300], [99, 365]];
export const WAM_ANCHORS = at(0, 30, 40, 50, 55, 60, 67, 73, 80, 88, 97);
export const LEARNED_ANCHORS = at(0, 1, 3, 5, 8, 12, 16, 20, 25, 29, 32);

// The level is the average of your rated stats. Titles are just for fun.
export const TITLES = [[1, 'Returning trainee'], [15, 'Apprentice'], [25, 'Fighter'], [40, 'Veteran'], [55, 'Elite'], [70, 'Master'], [85, 'Legend']];
