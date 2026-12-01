// The home training plan, the technique guides and the stats on the Health screen.
//
// The plan is the owner's one-month home plan (December 2026): no gym, a light dumbbell, a jump rope, a bat,
// a mat and stairs. Strength and stamina first; legs and abs get the most days; discipline matters most.
// It is plain data: the rules that use it (which day of the plan it is, the streak, the stats) are in domain.js.
// Nothing here is about the owner's body or history; that stays in the local database.
//
// Each technique has its own text, so the app never needs another site. Links are extra reading or a video,
// picked from well-known sources in December 2026.

// ---------- equipment (ticked on Physical, Equipment, like the kitchen on Food) ----------

export const GEAR = ['Dumbbell', 'Jump rope', 'Cricket bat', 'Yoga mat', 'Stairs', 'Sturdy chair', 'Sturdy table',
  'Towel and a solid door', 'Punching bag', 'Boxing gloves or hand wraps', 'Pull-up bar', 'Gym'];

// ---------- the plan ----------

export const PLAN_WEEKS = 4;
export const PLAN_DAYS = PLAN_WEEKS * 7;

// One session type per day of the week, Monday first. Legs and abs are the weak areas, so legs get three days
// and abs six. Sunday is light, so the other six days can be hard.
export const SPLIT = ['legs', 'upper', 'legs', 'upper', 'legs', 'stamina', 'light'];

const x = (technique, amount, note = '') => ({ technique, amount, note });

export const SESSIONS = {
  legs: {
    name: 'Legs', minutes: 30, rounds: '3 rounds. Go to failure on the last round only.',
    items: [x('jump-rope', '2 min', 'Warm-up'), x('goblet-squat', '12 to 15', '3 seconds down'), x('split-squat', '10 each leg'),
      x('single-leg-rdl', '10 each leg', 'Never to failure'), x('wall-sit', '45 to 60 sec'), x('calf-raise', '15 each leg', 'On a stair'),
      x('stair-sprint', '6 times', 'Finisher: up fast, walk down')]
  },
  upper: {
    name: 'Upper body', minutes: 30, rounds: '3 rounds. Go to failure on the last round only.',
    items: [x('jump-rope', '2 min', 'Warm-up'), x('push-up', 'Your max minus 2'), x('table-row', '10 to 12', 'Or towel door rows'),
      x('hammer-curl', '12 to 15 each arm'), x('overhead-press', '10 to 12 each arm'), x('lateral-raise', '12 to 15'),
      x('bat-swing', '2 sets to failure', 'Finisher')]
  },
  stamina: {
    name: 'Stamina', minutes: 30, rounds: 'One time through. Stamina is trained on purpose, apart from strength.',
    items: [x('jump-rope', '30 sec on, 30 sec off, 10 times', 'Intervals'), x('boxing', '3 min on, 1 min off, 3 rounds', 'Shadow boxing or a bag'),
      x('stair-sprint', '5 min non-stop', 'Steady pace, not sprints'), x('bat-swing', '1 set to failure'),
      x('jump-rope', 'As long as you can', 'Test: beat last week')]
  },
  light: {
    name: 'Light day', minutes: 15, rounds: 'Easy. The point is to move, not to work hard.',
    items: [x('stair-sprint', '10 to 15 min', 'Easy stairs, or light boxing instead'), x('cat-cow', 'Full flexibility routine', 'Before bed')]
  }
};

export const ABS = {
  name: 'Ab circuit', minutes: 10, rounds: '2 rounds. Go to failure on the last round only.',
  items: [x('leg-raise', '12 to 15', '3 seconds down'), x('hollow-hold', '15 to 20 crunches, later a 30 sec hollow hold'),
    x('russian-twist', '20 in all', 'With the dumbbell'), x('plank', '45 to 60 sec'), x('side-plank', '30 sec each side'),
    x('mountain-climber', '30 sec')]
};

export const FLEXIBILITY = {
  name: 'Flexibility before bed', minutes: 5, rounds: 'A stretch should feel good. A pinch or sharp pain means stop.',
  items: [x('cat-cow', '8 slow reps'), x('downward-dog', '30 sec'), x('hip-flexor', '30 sec each side', 'Reach the arm up'),
    x('squat-hold', '30 sec', 'Holding the dumbbell is fine'), x('lying-twist', '30 sec each side'), x('doorway-chest', '30 sec each side')]
};

// The day, hour by hour.
export const DAY_SHAPE = [
  { when: 'Morning', what: 'Main session: legs, upper body or stamina', length: '30 min' },
  { when: 'After the main session', what: 'Ab circuit', length: '10 min' },
  { when: 'Through the day', what: 'Push-up sets, each with 8 to 10 rows right after', length: '2 min each' },
  { when: 'Afternoon or evening', what: 'Recovery: easy stairs or light boxing (optional)', length: '10 to 15 min' },
  { when: 'Before bed', what: 'Flexibility routine', length: '5 min' }
];

// Push-up sets through the day ("greasing the groove"): easy, about 5 reps before failure, with rows after each.
export const PUSHUP_LADDER = [
  { week: 1, sets: 3, reps: '10 to 12' },
  { week: 2, sets: 4, reps: '12 to 14' },
  { week: 3, sets: 5, reps: '15 to 17' },
  { week: 4, sets: 5, reps: '18 to 20' }
];

export const WEEK_FOCUS = [
  { week: 1, focus: 'Learn the moves and keep good form. Start a little easier than you think. Expect soreness.' },
  { week: 2, focus: 'Slower reps. Add 15 seconds to planks and wall sits.' },
  { week: 3, focus: 'Four rounds instead of three, and the harder versions.' },
  { week: 4, focus: 'Push hard Monday to Friday. Test day on Sunday.' }
];

// When the last round goes past 15 reps, move to the harder version.
export const PROGRESSIONS = [
  ['Goblet squat', 'Bulgarian split squat with the dumbbell, 4 seconds down'],
  ['Wall sit', 'Single-leg wall sit'],
  ['Calf raises', 'Single-leg calf raises on a step'],
  ['Crunches', 'Hollow hold, then V-ups'],
  ['Lying leg raises', 'Leg raises with a 3 second lower'],
  ['Plank', 'Plank with one arm or one leg lifted'],
  ['Push-ups', 'Feet on a chair, then slow push-ups'],
  ['Table rows', 'Feet further forward, and a pause at the top']
];

// Before Week 1, while still sore from the first sessions back.
export const RECOVERY_START = [
  { part: 'Calves', doThis: 'Gentle calf stretch, 30 sec each side. Easy walking indoors.', avoid: 'Jump rope, stair sprints, calf raises, jump squats' },
  { part: 'Arms and shoulders', doThis: 'Light arm circles, doorway chest stretch, easy movement.', avoid: 'Boxing, push-ups or curls to failure, overhead press' },
  { part: 'Lower abs', doThis: 'Cat-cow, gentle lying twist. A plank only if it feels fine.', avoid: 'Leg raises, crunches, mountain climbers, Russian twists' },
  { part: 'Not sore (thighs, glutes)', doThis: 'Train as normal: goblet squats, wall sit, glute bridges.', avoid: 'Nothing extra' }
];

export const RULES = [
  'Write down your failure reps every session.',
  'Never miss twice. On a bad day, do the warm-up and one round only.',
  'Protein at every meal. Eat enough and drink plenty of water.',
  'Sleep 7 to 9 hours.',
  'Take an extra light day if your reps drop 2 or 3 days in a row, if joints (not muscles) hurt, or if you are tired all day.',
  'If a hip pinches in a squat, go less deep and keep stretching.',
  'Start a little easier than you think in Week 1, so you do not burn out by Week 3.'
];

export const EXPECT = [
  'Clearly better stamina: longer jump rope, more swings, easier stair sprints.',
  'Push-ups back near your old numbers, as muscle you had before comes back faster.',
  'Stronger legs and core: a longer wall sit and plank, deeper and stronger squats.',
  'The daily habit back. This matters most.'
];

// What the Mental side asks each day. Draft: the owner asked for a mental section; these come from the rules
// above (discipline, sleep, writing things down) plus one calm-down technique.
export const MENTAL_FOCUS = 'Discipline first: show up every day, even for a small session, and never miss twice.';

// ---------- the daily check list ----------

// Physical items count towards the plan; mental items towards Mind. `sets` items count up to a number.
export const CHECKS = [
  { id: 'main', area: 'physical', name: 'Main session', technique: null },
  { id: 'abs', area: 'physical', name: 'Ab circuit', technique: 'plank', notOn: ['light'] },
  { id: 'pushups', area: 'physical', name: 'Push-up sets (with rows)', technique: 'push-up', sets: true },
  { id: 'flex', area: 'physical', name: 'Flexibility before bed', technique: 'cat-cow' },
  { id: 'fuel', area: 'physical', name: 'Protein every meal, lots of water', technique: null },
  { id: 'recovery', area: 'physical', name: 'Recovery: easy stairs or light boxing', technique: 'boxing', optional: true, notOn: ['light'] },
  { id: 'log', area: 'mental', name: 'Wrote down my failure reps', technique: 'tracking' },
  { id: 'breathe', area: 'mental', name: '2 minutes of box breathing', technique: 'box-breathing' },
  { id: 'sleep', area: 'mental', name: 'Slept 7 to 9 hours', technique: 'sleep-routine' }
];

// ---------- tests and stats ----------

// Every stat is a rating from 1 to 99 of what a body with that rating can do. 1 is one knee push-up; 99 is close
// to impossible, the best in the world. The ratings change only at a stat check: Day 1 of the plan, then every
// CHECK_EVERY days. Between checks they stay as they are, and the Stats tab shows what the next check would give.
// Tests done up to CHECK_GRACE days after a check day still count for it.
export const CHECK_EVERY = 14;
export const CHECK_GRACE = 2;
export const RATING_MIN = 1;
export const RATING_MAX = 99;
// "At your rating you can do this": the app names the result of a rating this many points above yours, so the
// target is always a little more than you have shown. On purpose: aim high.
export const PUSH = 5;

// `anchors` are [rating, result] points; ratings in between follow a straight line. `lower` means a smaller
// result is better (a time). `can` says what the result means, with {v} for the number.
// Tests with `needs` are for when you have that equipment (a gym, in a month or so). Each one joins its stat as
// soon as you record it, and the stat is the rounded average of its tests.
const anchors = (...values) => [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99].map((r, i) => [r, values[i]]);
export const TESTS = [
  { id: 'pushups', name: 'Push-ups in a row', unit: 'reps', stat: 'STR', can: 'do {v} push-ups in a row',
    anchors: anchors(0, 5, 15, 25, 40, 55, 75, 100, 150, 300, 1000) },
  { id: 'rope', name: 'Jump rope without stopping', unit: 'jumps', stat: 'STA', can: 'jump rope {v} times without stopping',
    anchors: anchors(1, 20, 60, 120, 250, 500, 900, 1500, 2500, 5000, 15000) },
  { id: 'swings', name: 'Bat swings in a row', unit: 'swings', stat: 'AGI', can: 'swing the bat {v} times in a row',
    anchors: anchors(1, 20, 50, 100, 200, 350, 550, 800, 1200, 2000, 5000) },
  { id: 'wallsit', name: 'Wall sit', unit: 'seconds', stat: 'VIT', can: 'hold a wall sit for {v}',
    anchors: anchors(3, 20, 40, 60, 90, 120, 180, 270, 420, 900, 3600) },
  { id: 'plank', name: 'Plank', unit: 'seconds', stat: 'COR', can: 'hold a plank for {v}',
    anchors: anchors(3, 15, 30, 50, 75, 110, 160, 240, 420, 1200, 7200) },
  { id: 'pullups', name: 'Pull-ups in a row', unit: 'reps', stat: 'STR', needs: ['Pull-up bar', 'Gym'], can: 'do {v} pull-ups in a row',
    anchors: anchors(0, 1, 3, 6, 10, 14, 19, 25, 35, 50, 80) },
  { id: 'dbpress', name: 'Dumbbell bench press, heaviest for 8 reps (one hand)', unit: 'kg', stat: 'STR', needs: ['Gym'], can: 'bench press a {v} dumbbell 8 times',
    anchors: anchors(1, 4, 8, 12, 16, 22, 28, 36, 46, 60, 90) },
  { id: 'squat', name: 'Back squat, heaviest for 5 reps', unit: 'kg', stat: 'VIT', needs: ['Gym'], can: 'back squat {v} for 5 reps',
    anchors: anchors(5, 20, 35, 50, 65, 85, 105, 130, 165, 220, 400) },
  { id: 'row', name: 'Rowing machine, 500 m', unit: 'seconds', stat: 'STA', needs: ['Gym'], lower: true, can: 'row 500 m in {v}',
    anchors: anchors(400, 240, 180, 160, 145, 130, 118, 108, 98, 88, 78) },
  { id: 'hangraise', name: 'Hanging knee raises in a row', unit: 'reps', stat: 'COR', needs: ['Pull-up bar', 'Gym'], can: 'do {v} hanging knee raises in a row',
    anchors: anchors(0, 2, 5, 10, 15, 20, 27, 35, 50, 75, 120) }
];

// Habit stats count the days you did the habit in the HABIT_WINDOW days before the check. Every day for a whole
// year is 99, so it is close to impossible too; a few good weeks already move it.
export const HABIT_WINDOW = 365;
export const HABIT_ANCHORS = [[1, 0], [10, 7], [20, 14], [30, 25], [40, 40], [50, 60], [60, 90], [70, 150], [80, 220], [90, 300], [99, 365]];

export const STATS = [
  { id: 'STR', name: 'Strength', from: 'test', why: 'Pushing and pulling strength in your chest, back, shoulders and arms.' },
  { id: 'STA', name: 'Stamina', from: 'test', why: 'How long you keep going before you have to stop. Heart and lungs.' },
  { id: 'AGI', name: 'Agility', from: 'test', why: 'Fast, repeated rotation: hips, core and shoulders working together.' },
  { id: 'VIT', name: 'Vitality', from: 'test', why: 'Leg strength and endurance. Legs carry everything else, and they are a weak area.' },
  { id: 'COR', name: 'Core', from: 'test', why: 'A stiff, strong middle. It protects your back and passes power from legs to arms.' },
  { id: 'FLX', name: 'Flexibility', from: 'checks', check: 'flex', did: 'did the flexibility routine', why: 'Range of movement. It comes from doing it often, not from doing it hard.' },
  { id: 'DIS', name: 'Discipline', from: 'checks', check: 'main', did: 'did the main session', why: 'Showing up. The most important stat.' },
  { id: 'MND', name: 'Mind', from: 'mental', did: 'did at least 2 of the 3 mental habits', why: 'Calm, sleep and honest tracking: what keeps the rest going.' }
];

// The level is the sum of the eight ratings (8 to 792). Titles are just for fun.
export const TITLES = [[0, 'Returning trainee'], [120, 'Apprentice'], [200, 'Fighter'], [320, 'Veteran'], [440, 'Elite'], [560, 'Master'], [700, 'Legend']];

// ---------- technique guides ----------

const video = (label, url) => ({ label, url, kind: 'video' });
const read = (label, url) => ({ label, url, kind: 'article' });

export const TECHNIQUE_GROUPS = {
  physical: ['Legs', 'Upper body', 'Core', 'Stamina and boxing', 'Flexibility'],
  mental: ['Calm and focus', 'Habits', 'Recovery']
};

export const TECHNIQUES = [
  // ----- legs -----
  {
    id: 'goblet-squat', area: 'physical', group: 'Legs', name: 'Goblet squat', needs: ['Dumbbell'],
    works: 'Thighs, glutes and core.',
    steps: ['Hold the dumbbell upright against your chest with both hands, elbows pointing down.',
      'Stand with your feet a little wider than your shoulders, toes turned out slightly.',
      'Breathe in, then sit down and back between your heels for 3 seconds. Keep your chest up.',
      'Go as low as is comfortable, with your heels on the floor.',
      'Push the floor away through your whole foot to stand up. Breathe out at the top.'],
    cues: ['Elbows stay under the weight.', 'Knees follow the line of your toes.', 'Ribs down, chest proud.'],
    mistakes: ['Heels lifting off the floor.', 'Knees falling inwards.', 'Rounding the lower back at the bottom.'],
    safety: 'If your hip pinches at the bottom, stop a little higher. Depth comes with time.',
    links: [video('Goblet squats: proper form and technique', 'https://www.youtube.com/watch?v=gCESNsDsbqk'),
      video('How to do a goblet squat correctly', 'https://www.youtube.com/watch?v=JO7D6GJ98wY')]
  },
  {
    id: 'split-squat', area: 'physical', group: 'Legs', name: 'Bulgarian split squat', needs: ['Sturdy chair'],
    works: 'Front thigh and glute of one leg at a time, plus balance.',
    steps: ['Stand about one big step in front of a chair. Put the top of your back foot on the seat, laces down.',
      'Keep most of your weight on the front foot.',
      'Lower straight down until your back knee is close to the floor.',
      'Push through the front heel to stand up. Do all reps on one leg, then switch.'],
    cues: ['Lean your body forward a little: more glute. Stay upright: more thigh.', 'Front knee follows the toes.', 'Slow on the way down.'],
    mistakes: ['Back foot too close, so the front knee shoots far forward.', 'Pushing with the back leg.', 'Wobbling: slow down and hold a wall with one hand.'],
    safety: 'Use a chair that cannot slide. Never go to failure if your balance is going.',
    links: [video('How to do Bulgarian split squats correctly', 'https://www.youtube.com/watch?v=VPhhE6bBzZE'),
      video('The ultimate Bulgarian split squat tutorial', 'https://www.youtube.com/watch?v=-4LVK1crLSw')]
  },
  {
    id: 'single-leg-rdl', area: 'physical', group: 'Legs', name: 'Single-leg Romanian deadlift', needs: ['Dumbbell'],
    works: 'Hamstrings, glutes and balance.',
    steps: ['Stand on one leg with a soft knee. Hold the dumbbell in the opposite hand.',
      'Push your hips back and let your free leg lift behind you, so your body tips forward like a seesaw.',
      'Keep your back flat. Lower until you feel a stretch in the back of the standing leg.',
      'Squeeze the glute of the standing leg to come back up.'],
    cues: ['Hips stay square to the floor; do not let them open to the side.', 'The weight stays close to your leg.', 'Move slowly.'],
    mistakes: ['Rounding the back to reach lower.', 'Bending the standing knee into a squat.'],
    safety: 'Never to failure: when form goes, the back takes the load. Hold a wall with your free hand at first.',
    links: [video('How to do a dumbbell single-leg RDL', 'https://www.youtube.com/watch?v=k83AIfjDbnI'),
      video('Hand-supported single-leg RDL (easier version)', 'https://www.youtube.com/watch?v=_BlxWSGtGXg')]
  },
  {
    id: 'wall-sit', area: 'physical', group: 'Legs', name: 'Wall sit', needs: [],
    works: 'Thighs. It builds the endurance to hold a position under load.',
    steps: ['Stand with your back flat on a wall and your feet about two foot-lengths in front of you.',
      'Slide down until your thighs are close to level with the floor, knees over your ankles.',
      'Hold. Breathe slowly the whole time.',
      'To finish, push your hands on the wall and slide up, or step one foot back.'],
    cues: ['Back and head stay on the wall.', 'Weight in your heels.', 'Do not hold your breath.'],
    mistakes: ['Knees in front of the toes.', 'Hands pushing on the thighs.'],
    safety: 'Start a little higher if your knees complain. Harder version: lift one foot.',
    links: [read('Wall sits: how to do them (Cleveland Clinic)', 'https://health.clevelandclinic.org/wall-sits')]
  },
  {
    id: 'calf-raise', area: 'physical', group: 'Legs', name: 'Single-leg calf raise on a stair', needs: ['Stairs'],
    works: 'Calves and ankles. Helps with jump rope and running.',
    steps: ['Stand on the edge of a stair on the ball of one foot. Hold the rail.',
      'Let your heel sink below the step slowly.',
      'Rise as high as you can on your toes and pause for one second.',
      'Lower slowly. Switch legs.'],
    cues: ['Full range: all the way down, all the way up.', 'Slow down, quick up.'],
    mistakes: ['Bouncing at the bottom.', 'Bending the knee to help.'],
    safety: 'Skip while your calves are very sore from jump rope.',
    links: [read('Calf raise (ACE exercise library)', 'https://www.acefitness.org/education-and-resources/lifestyle/exercise-library/103/calf-raise/')]
  },
  {
    id: 'stair-sprint', area: 'physical', group: 'Legs', name: 'Stair sprints and stair climbs', needs: ['Stairs'],
    works: 'Legs and stamina at the same time.',
    steps: ['Sprints: go up fast, one step at a time, driving your knees.', 'Walk down slowly. That is your rest.',
      'Climbs (stamina day): a steady pace you can keep for 5 minutes without stopping.'],
    cues: ['Land on the front of your foot.', 'Arms drive with your legs.', 'Use the rail on the way down.'],
    mistakes: ['Running down the stairs.', 'Taking two steps at a time when tired.'],
    safety: 'Stop if you feel dizzy. Indoors only in the heat of the day.',
    links: []
  },
  // ----- upper body -----
  {
    id: 'push-up', area: 'physical', group: 'Upper body', name: 'Push-up', needs: [],
    works: 'Chest, front of the shoulders, triceps and core.',
    steps: ['Hands a little wider than your shoulders, fingers spread.',
      'Squeeze your glutes and brace your abs, so your body is one straight line from head to heels.',
      'Breathe in and lower your chest towards the floor, elbows at about 45 degrees to your body.',
      'Touch or nearly touch the floor, then push back up until your arms are straight. Breathe out.'],
    cues: ['Body like a plank of wood.', 'Elbows back, not out to the sides.', 'Neck long: look at the floor a little ahead of your hands.'],
    mistakes: ['Hips sagging or piking up.', 'Half reps.', 'Flaring the elbows out wide.'],
    safety: 'For the sets through the day, stop about 5 reps before failure. Always do 8 to 10 rows after a push-up set.',
    links: [video('An exercise scientist explains the proper push-up', 'https://www.youtube.com/watch?v=M7fWdJlDxPQ'),
      read('How to do a push-up (Cleveland Clinic)', 'https://health.clevelandclinic.org/how-to-do-a-push-up')]
  },
  {
    id: 'table-row', area: 'physical', group: 'Upper body', name: 'Table row (inverted row)', needs: ['Sturdy table'],
    works: 'Upper back, lats and biceps. The pull that balances push-ups.',
    steps: ['Lie on your back under a heavy table. Grip the edge with both hands, shoulder width apart.',
      'Bend your knees with feet flat (easier) or straighten your legs (harder).',
      'Brace your body straight, then pull your chest up to the table edge.',
      'Squeeze your shoulder blades together at the top, then lower slowly.'],
    cues: ['Lead with your chest.', 'Elbows go back towards your hips.', 'Same straight body line as a push-up.'],
    mistakes: ['Hips dropping.', 'Shrugging the shoulders up to the ears.'],
    safety: 'Test first that the table cannot tip over on you. Put a folded towel on a sharp edge.',
    links: [read('Inverted rows at home', 'https://fitnessvolt.com/inverted-rows-at-home/'),
      read('How to do the inverted row', 'https://www.coachweb.com/back-exercises/6907/how-to-do-the-inverted-row')]
  },
  {
    id: 'towel-row', area: 'physical', group: 'Upper body', name: 'Towel door row', needs: ['Towel and a solid door'],
    works: 'Upper back and biceps, when there is no table to use.',
    steps: ['Tie a knot in a strong towel and close it in the door on the hinge side, so the knot holds it.',
      'Hold both ends, feet close to the door, and lean back with straight arms.',
      'Pull yourself towards the door, elbows back. Lower slowly.'],
    cues: ['The closer your feet are to the door, the harder it is.', 'Body stays straight.'],
    mistakes: ['Pulling with a rounded back.', 'Using a door that opens towards you.'],
    safety: 'The door must open away from you and be locked or held. Tell people at home not to open it.',
    links: [read('Rows at home', 'https://fitnessvolt.com/inverted-rows-at-home/')]
  },
  {
    id: 'pull-up', area: 'physical', group: 'Upper body', name: 'Pull-up (when you get a bar)', needs: ['Pull-up bar'],
    works: 'Lats, upper back and biceps. The best bodyweight back exercise.',
    steps: ['Hang from the bar with hands a little wider than your shoulders, palms facing away.',
      'Pull your shoulders down first, then pull your chest towards the bar.',
      'Lower all the way down under control.',
      'Cannot do one yet? Jump up and lower yourself slowly for 3 to 5 seconds instead.'],
    cues: ['Chest to the bar, not chin over it at any cost.', 'No swinging.'],
    mistakes: ['Kipping to cheat the rep.', 'Half reps at the bottom.'],
    safety: 'Make sure the bar is fixed well before you hang from it.',
    links: []
  },
  {
    id: 'hammer-curl', area: 'physical', group: 'Upper body', name: 'Hammer curl', needs: ['Dumbbell'],
    works: 'Biceps and forearms.',
    steps: ['Stand tall, dumbbell at your side, palm facing your leg.',
      'Keep your elbow against your side and curl the weight up to your shoulder.',
      'Lower it slowly over 2 to 3 seconds.'],
    cues: ['Only the forearm moves.', 'Thumb points up the whole time.'],
    mistakes: ['Swinging the body to lift the weight.', 'Dropping the weight fast.'],
    safety: 'With a light weight, slow reps make it hard enough. No need to swing.',
    links: [video('Hammer curl and neutral shoulder press tutorial', 'https://www.youtube.com/watch?v=m756ekAgztA')]
  },
  {
    id: 'overhead-press', area: 'physical', group: 'Upper body', name: 'One-arm overhead press', needs: ['Dumbbell'],
    works: 'Shoulders, triceps and the core that stops you leaning.',
    steps: ['Hold the dumbbell at shoulder height, palm facing in.',
      'Squeeze your glutes and abs.',
      'Press straight up until your arm is straight, biceps next to your ear.',
      'Lower to your shoulder under control.'],
    cues: ['Do not lean away from the weight.', 'Ribs down.'],
    mistakes: ['Arching the lower back.', 'Pressing forward instead of up.'],
    safety: 'Skip while your shoulders are sore from boxing.',
    links: [video('Hammer curl and neutral shoulder press tutorial', 'https://www.youtube.com/watch?v=m756ekAgztA')]
  },
  {
    id: 'lateral-raise', area: 'physical', group: 'Upper body', name: 'Lateral raise', needs: ['Dumbbell'],
    works: 'The side of the shoulders: width.',
    steps: ['Stand with the dumbbell at your side, a small bend in the elbow.',
      'Lift your arm out to the side until it is level with your shoulder.',
      'Pause, then lower slowly.'],
    cues: ['Lead with the elbow.', 'Shoulders stay down, away from the ears.'],
    mistakes: ['Swinging the weight up.', 'Lifting above shoulder height and shrugging.'],
    safety: 'Light weight, slow reps.',
    links: [video('How to perform the dumbbell lateral raise', 'https://www.youtube.com/watch?v=Y29xKcze8Ik')]
  },
  {
    id: 'bat-swing', area: 'physical', group: 'Upper body', name: 'Bat swings', needs: ['Cricket bat'],
    works: 'Grip, forearms, shoulders and rotation. More stamina than muscle.',
    steps: ['Stand side-on with your feet wider than your shoulders and a clear space all around you.',
      'Grip the bat with both hands.',
      'Turn from your hips and core to swing, not only from your arms.',
      'Control the bat at the end of each swing, then swing back the other way or reset.'],
    cues: ['Hips start the turn.', 'Breathe out on each swing.', 'Same speed from first swing to last.'],
    mistakes: ['Only arms, no hips.', 'Letting the bat pull you off balance.'],
    safety: 'Check the space around you first: walls, lights, people.',
    links: []
  },
  // ----- core -----
  {
    id: 'leg-raise', area: 'physical', group: 'Core', name: 'Lying leg raise', needs: ['Yoga mat'],
    works: 'Lower abs and hip flexors.',
    steps: ['Lie on your back, hands flat under your hips or by your sides.',
      'Press your lower back into the mat.',
      'Keep your legs straight (or knees slightly bent) and lift them until they point at the ceiling.',
      'Lower them for 3 seconds. Stop before your lower back lifts off the mat.'],
    cues: ['Lower back stays flat.', 'Slow on the way down.'],
    mistakes: ['Arching the back as the legs come down.', 'Using speed to swing the legs up.'],
    safety: 'Skip while your lower abs are sore.',
    links: []
  },
  {
    id: 'hollow-hold', area: 'physical', group: 'Core', name: 'Crunch and hollow hold', needs: ['Yoga mat'],
    works: 'The front of your abs.',
    steps: ['Crunch: lie on your back, knees bent. Curl your shoulders off the mat by shortening the space between ribs and hips. Lower slowly.',
      'Hollow hold: lie on your back, press your lower back into the mat.',
      'Lift your shoulders and your straight legs a little off the floor, arms reaching past your ears.',
      'Hold the shape like a banana. Bend your knees to make it easier.'],
    cues: ['Lower back glued to the mat.', 'Chin slightly tucked.'],
    mistakes: ['Pulling on your neck in a crunch.', 'Lower back lifting in the hollow hold.'],
    safety: 'Form first: end the hold when your back starts to lift.',
    links: [read('How to do the hollow body hold', 'https://www.coachweb.com/core-exercises/8345/hollow-body-hold')]
  },
  {
    id: 'russian-twist', area: 'physical', group: 'Core', name: 'Russian twist', needs: ['Dumbbell', 'Yoga mat'],
    works: 'The sides of your abs (obliques), and rotation for boxing.',
    steps: ['Sit with knees bent, heels on the floor (or lifted for harder).',
      'Lean back a little with a straight back, holding the dumbbell at your chest.',
      'Turn your shoulders to one side, then the other. That is 2 reps.'],
    cues: ['Turn the chest, not just the arms.', 'Breathe out on each turn.'],
    mistakes: ['Rounding the back.', 'Moving fast with no control.'],
    safety: 'Skip while your lower abs are sore.',
    links: []
  },
  {
    id: 'plank', area: 'physical', group: 'Core', name: 'Plank', needs: ['Yoga mat'],
    works: 'Your whole core: it learns to stay stiff.',
    steps: ['Forearms on the floor, elbows under your shoulders.',
      'Legs straight behind you, on your toes.',
      'Squeeze glutes and abs so your body is one straight line.',
      'Hold and keep breathing.'],
    cues: ['Push the floor away with your forearms.', 'Tuck your hips a little.'],
    mistakes: ['Hips too high or sagging.', 'Holding your breath.'],
    safety: 'Back pain means the form is off: rest and reset.',
    links: [read('Plank exercise (Cleveland Clinic)', 'https://health.clevelandclinic.org/plank-exercise-benefits')]
  },
  {
    id: 'side-plank', area: 'physical', group: 'Core', name: 'Side plank', needs: ['Yoga mat'],
    works: 'Obliques and the sides of the hips.',
    steps: ['Lie on your side with your elbow under your shoulder.',
      'Stack your feet, or drop the bottom knee for an easier version.',
      'Lift your hips until your body is a straight line from head to feet. Hold, then switch sides.'],
    cues: ['Hips forward, not back.', 'Top hand on the hip or reaching up.'],
    mistakes: ['Hips sinking towards the floor.', 'Shoulder creeping up to the ear.'],
    safety: 'Drop the knee if your shoulder hurts.',
    links: [read('Break it down: the side plank', 'https://experiencelife.lifetime.life/article/break-it-down-the-side-plank/')]
  },
  {
    id: 'mountain-climber', area: 'physical', group: 'Core', name: 'Mountain climbers', needs: ['Yoga mat'],
    works: 'Core and stamina together.',
    steps: ['Start in the top of a push-up, hands under shoulders.',
      'Drive one knee towards your chest, then switch legs quickly.',
      'Keep going for the time.'],
    cues: ['Hips stay low, like a plank.', 'Quick feet, still shoulders.'],
    mistakes: ['Hips bouncing up high.', 'Hands too far forward.'],
    safety: 'Skip while your lower abs are sore.',
    links: []
  },
  // ----- stamina and boxing -----
  {
    id: 'jump-rope', area: 'physical', group: 'Stamina and boxing', name: 'Jump rope', needs: ['Jump rope'],
    works: 'Stamina, calves and timing.',
    steps: ['Stand on the middle of the rope: the handles should reach about your armpits.',
      'Elbows close to your sides, hands at hip height.',
      'Turn the rope with your wrists, not your arms.',
      'Jump just high enough to clear it, a few centimetres, landing softly on the balls of your feet.'],
    cues: ['Small, quiet jumps.', 'Look ahead, not down.', 'Relax your shoulders.'],
    mistakes: ['Big jumps that waste energy.', 'Big arm circles.', 'Landing on flat feet or heels.'],
    safety: 'Your calves will be sore at first. Give them a day or two before going hard again.',
    links: [video('Jump rope for beginners: the basic bounce', 'https://www.youtube.com/watch?v=Y3wzaWE9QRY'),
      read('How to jump rope', 'https://www.garagegymreviews.com/how-to-jump-rope')]
  },
  {
    id: 'boxing', area: 'physical', group: 'Stamina and boxing', name: 'Boxing: stance, jab, cross, hook', needs: [],
    works: 'Stamina, shoulders, core rotation and coordination.',
    steps: ['Stance: feet a bit wider than your shoulders, lead foot forward, knees soft, hands up by your cheeks, chin down.',
      'Jab (1): the lead hand shoots straight out and straight back. Little body turn.',
      'Cross (2): the rear hand goes straight, turning the rear foot, hip and shoulder through.',
      'Hook (3): the lead arm bent at about 90 degrees, turning the lead foot and hip.',
      'Rounds: 3 minutes on, 1 minute off. Mix 1, 1-2 and 1-2-3.'],
    cues: ['Hands come back to the face after every punch.', 'Breathe out with each punch.', 'Power comes from the floor up.'],
    mistakes: ['Dropping the other hand.', 'Locking the elbow hard on straight punches.', 'Full power every punch when you are coming back.'],
    safety: 'Coming back after a break: about 50 percent power and focus on technique. Full-power rotation makes everything sore.',
    links: [read('The beginner guide to boxing (Expert Boxing)', 'https://expertboxing.com/the-beginners-guide-to-boxing'),
      video('How to throw a 1-2 (jab, cross)', 'https://www.youtube.com/watch?v=vyTaKpylOcU'),
      video('Learn how to box for beginners (playlist)', 'https://www.youtube.com/playlist?list=PLwhbxihJxPp784hfuoXusJYdJTM_ncov7')]
  },
  // ----- flexibility -----
  {
    id: 'cat-cow', area: 'physical', group: 'Flexibility', name: 'Cat-cow', needs: ['Yoga mat'],
    works: 'Spine and back.',
    steps: ['On hands and knees, hands under shoulders, knees under hips.',
      'Breathe in: let your belly drop and lift your chest (cow).',
      'Breathe out: round your back up and let your head hang (cat).',
      'Move slowly with your breath, 8 times.'],
    cues: ['Move one part of the spine at a time.', 'Slow breathing sets the pace.'],
    mistakes: ['Rushing.'], safety: 'Stay in a range that feels good.',
    links: [read('Stretches before bed (HSS)', 'https://www.hss.edu/health-library/move-better/stretches-before-bed')]
  },
  {
    id: 'downward-dog', area: 'physical', group: 'Flexibility', name: 'Downward dog', needs: ['Yoga mat'],
    works: 'Hamstrings, calves and shoulders.',
    steps: ['Start on hands and knees, hands shoulder width apart.',
      'Tuck your toes and lift your hips up and back into an upside-down V.',
      'Press your chest towards your thighs. Bend your knees if your back rounds.',
      'Pedal your heels slowly, then hold.'],
    cues: ['Long back first, straight legs second.', 'Spread your fingers.'],
    mistakes: ['Rounding the back to get the heels down.'], safety: 'Heels do not need to touch the floor.',
    links: [read('Yoga stretches for better sleep (Hinge Health)', 'https://www.hingehealth.com/resources/articles/yoga-for-sleep/')]
  },
  {
    id: 'hip-flexor', area: 'physical', group: 'Flexibility', name: 'Kneeling hip flexor stretch', needs: ['Yoga mat'],
    works: 'Front of the hip and thigh. Helps after a day of sitting.',
    steps: ['Kneel on one knee, the other foot flat in front, like a lunge. A towel under the knee helps.',
      'Squeeze the glute of the kneeling leg and tuck your hips under.',
      'Shift forward a little until you feel the front of that hip stretch.',
      'Reach the arm on that side up and slightly over.'],
    cues: ['Tuck first, then shift.', 'Tall chest.'],
    mistakes: ['Arching the lower back instead of stretching the hip.'],
    safety: 'Give the right hip a little extra time, but never stretch into a pinch.',
    links: [read('Stretches before bed (HSS)', 'https://www.hss.edu/health-library/move-better/stretches-before-bed')]
  },
  {
    id: 'squat-hold', area: 'physical', group: 'Flexibility', name: 'Goblet squat hold', needs: [],
    works: 'Hips, ankles and groin.',
    steps: ['Sink into the bottom of a squat, feet a bit wider than your shoulders.',
      'Hold the dumbbell at your chest as a counterweight if it helps.',
      'Use your elbows to gently push your knees out. Breathe.'],
    cues: ['Heels down.', 'Relax into it.'], mistakes: ['Forcing depth.'],
    safety: 'If your hip pinches, sit a little higher or put a book under your heels.',
    links: []
  },
  {
    id: 'lying-twist', area: 'physical', group: 'Flexibility', name: 'Lying twist', needs: ['Yoga mat'],
    works: 'Spine, lower back and hips.',
    steps: ['Lie on your back, arms out to the sides.',
      'Bring one knee up and let it fall across your body to the other side.',
      'Keep both shoulders on the floor and look the other way. Breathe and relax.'],
    cues: ['Let gravity do the work.'], mistakes: ['Pushing the knee down hard.'], safety: 'Gentle only.',
    links: [read('Stretching before bed (Sleep Foundation)', 'https://www.sleepfoundation.org/physical-health/stretching-before-bed')]
  },
  {
    id: 'doorway-chest', area: 'physical', group: 'Flexibility', name: 'Doorway chest stretch', needs: [],
    works: 'Chest and the front of the shoulders. Balances all the push-ups.',
    steps: ['Stand in a doorway. Put one forearm on the frame, elbow at shoulder height.',
      'Step through with the same-side foot until you feel the chest open.',
      'Hold, then switch sides.'],
    cues: ['Shoulder stays down.', 'Turn your body away a little for more stretch.'],
    mistakes: ['Pushing so far the shoulder hurts.'], safety: 'A stretch, never a pain in the shoulder joint.',
    links: []
  },
  // ----- mental -----
  {
    id: 'box-breathing', area: 'mental', group: 'Calm and focus', name: 'Box breathing', needs: [],
    works: 'Calms your body and clears your head in 2 minutes. Good before a hard set or before sleep.',
    steps: ['Sit or lie down. Relax your shoulders.', 'Breathe in through your nose for 4 seconds.',
      'Hold for 4 seconds.', 'Breathe out slowly for 4 seconds.', 'Hold for 4 seconds. Repeat for 2 minutes.'],
    cues: ['Let the belly rise, not the shoulders.', 'If 4 seconds is too long, use 3.'],
    mistakes: ['Forcing big, tense breaths.'], safety: 'If you feel dizzy, breathe normally.',
    links: [video('Box breathing timer 4-4-4-4', 'https://www.youtube.com/watch?v=EiLMb26MpjU')]
  },
  {
    id: 'never-miss-twice', area: 'mental', group: 'Habits', name: 'Never miss twice', needs: [],
    works: 'Keeps one bad day from becoming a bad week.',
    steps: ['Missing one day happens. It does not break anything.', 'The rule: the next day, do something, however small.',
      'The minimum: the warm-up and one round. That still counts.'],
    cues: ['A small session beats no session.', 'Judge the week, not the day.'],
    mistakes: ['All or nothing: "I missed, so the plan is ruined."'], safety: '',
    links: [read('Avoid the second mistake (James Clear)', 'https://jamesclear.com/second-mistake'),
      read('Stay the course with a habit tracker (James Clear)', 'https://jamesclear.com/30-days/lessons/lesson-9')]
  },
  {
    id: 'tracking', area: 'mental', group: 'Habits', name: 'Write it down', needs: [],
    works: 'You see progress you would not notice, and you train honestly.',
    steps: ['After each session, write your failure reps from the last round.', 'Tick what you did today in the Tracker.',
      'Once a week, look back: what went up, what went down, and why.'],
    cues: ['Write the real number, not the one you wanted.', 'Two minutes, straight after the session.'],
    mistakes: ['Only writing down good days.'], safety: '',
    links: [read('Stay the course with a habit tracker (James Clear)', 'https://jamesclear.com/30-days/lessons/lesson-9')]
  },
  {
    id: 'sleep-routine', area: 'mental', group: 'Recovery', name: 'A sleep routine', needs: [],
    works: 'Sleep is when muscles repair. 7 to 9 hours makes every other stat go up.',
    steps: ['Go to bed and wake up at about the same time every day, holidays too.',
      'Do the flexibility routine and 2 minutes of box breathing as your wind-down.',
      'Keep screens away for the last 30 minutes if you can.',
      'Cannot sleep after about 30 minutes? Get up, do something quiet, and try again.'],
    cues: ['Morning light, dark evenings.', 'Hard training more than 3 hours before bed.'],
    mistakes: ['Very late nights and long lie-ins that change every day.'], safety: '',
    links: [read('How to fall asleep faster and sleep better (NHS)', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/')]
  },
  {
    id: 'soreness', area: 'mental', group: 'Recovery', name: 'Reading soreness', needs: [],
    works: 'Knowing when to push and when to rest.',
    steps: ['Normal soreness (DOMS) peaks 1 to 3 days after training and fades in 2 to 5 days.',
      'While a muscle is sore, train the ones that are not. Move the sore one gently; no failure on it.',
      'Back to the full plan when soreness is about 3 out of 10 or less.'],
    cues: ['Dull, achy, on both sides: normal.', 'Light movement helps more than full rest.'],
    mistakes: ['Training a very sore muscle to failure.', 'Stopping everything for a week.'],
    safety: 'See a doctor for: sharp pain; one calf swollen, hot or red; pain in a joint rather than a muscle; very dark urine; or a bulge near the belly button or groin.',
    links: []
  }
];
