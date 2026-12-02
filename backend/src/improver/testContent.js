// What the mind tests ask. Answers are here because the tests run in the app; it is your own app, so a test
// only works if you do not look first. The first option in each list is the right one; the app shuffles them.
//
// Written so the right answer is not the one that looks good: near-miss options, puzzles where the quick answer
// is wrong, choices where "always wait" scores badly, and questions about what you did, not what you are like.

// Words: pick the closest meaning. 15 are drawn each time.
export const VOCAB = [
  ['ephemeral', 'lasting a very short time', 'extremely delicate', 'impossible to touch', 'seen only at night'],
  ['ubiquitous', 'found everywhere', 'widely admired', 'having many uses', 'changing all the time'],
  ['laconic', 'using very few words', 'lazy and slow', 'sad and gloomy', 'easily annoyed'],
  ['obsequious', 'too eager to please or obey', 'hard to understand', 'stubbornly unreasonable', 'openly rude'],
  ['perfunctory', 'done as a routine, with little care', 'done perfectly', 'done before it was needed', 'done in secret'],
  ['pellucid', 'very clear and easy to understand', 'pale and sickly', 'full of small holes', 'sharp and pointed'],
  ['sanguine', 'hopeful and confident', 'calm and slow', 'wise from age', 'sad and thoughtful'],
  ['recalcitrant', 'stubbornly refusing to obey', 'calculating carefully', 'coming back again', 'easily calmed'],
  ['pusillanimous', 'lacking courage', 'very small', 'too fussy', 'generous to a fault'],
  ['inveterate', 'having a habit that is unlikely to change', 'without a backbone', 'angry and bitter', 'newly started'],
  ['sesquipedalian', 'using long words', 'walking on many legs', 'lasting a century and a half', 'slow-moving'],
  ['quotidian', 'ordinary, happening every day', 'divided into four', 'fond of arguing', 'measured exactly'],
  ['abstruse', 'hard to understand', 'rude and blunt', 'missing', 'wasteful'],
  ['garrulous', 'talking a lot about unimportant things', 'greedy', 'rough and noisy', 'very old'],
  ['mendacious', 'not telling the truth', 'begging', 'mending things', 'poor'],
  ['taciturn', 'saying little', 'easily touched', 'changing direction', 'patient'],
  ['fastidious', 'very careful about detail and cleanliness', 'very quick', 'fasting often', 'boring'],
  ['insouciant', 'showing a relaxed lack of concern', 'insulting', 'unable to sleep', 'clever'],
  ['diffident', 'shy and lacking confidence', 'different from others', 'spread out', 'distrustful of others'],
  ['obdurate', 'refusing to change your mind', 'hard to see', 'out of date', 'very hard-working'],
  ['lugubrious', 'looking or sounding sad and dismal', 'smooth and oily', 'greedy', 'lazy'],
  ['pernicious', 'harmful, often slowly and quietly', 'careful with money', 'stubborn', 'short-lived'],
  ['vicissitude', 'a change of circumstances, often unwelcome', 'a nearby area', 'a fine wine', 'strong criticism'],
  ['anodyne', 'unlikely to offend; bland', 'without a name', 'painful', 'poisonous']
].map(([word, ...options]) => ({ prompt: `What does "${word}" mean?`, options }));

// Puzzles: 10 are drawn each time, 6 minutes in all.
export const LOGIC = [
  ['2, 6, 12, 20, 30, ... what comes next?', '42', '40', '44', '36'],
  ['3, 4, 7, 11, 18, ... what comes next?', '29', '25', '27', '30'],
  ['2, 3, 5, 9, 17, ... what comes next?', '33', '31', '34', '35'],
  ['All bloops are razzies. Some razzies are lazzies. Which must be true?', 'None of these must be true', 'Some bloops are lazzies', 'All bloops are lazzies', 'No bloops are lazzies'],
  ['If it rains, the match is cancelled. The match was not cancelled. So:', 'It did not rain', 'It rained, but lightly', 'The match was moved indoors', 'Nothing can be said about the rain'],
  ['If it rains, the match is cancelled. The match was cancelled. So:', 'Nothing can be said about the rain', 'It rained', 'It did not rain', 'It will rain tomorrow'],
  ['A bat and a ball cost RM 1.10 together. The bat costs RM 1.00 more than the ball. How much is the ball?', 'RM 0.05', 'RM 0.10', 'RM 0.01', 'RM 0.15'],
  ['5 machines make 5 parts in 5 minutes. How long do 100 machines take to make 100 parts?', '5 minutes', '100 minutes', '20 minutes', '1 minute'],
  ['A patch of lily pads doubles in size every day. It covers the whole lake on day 48. On which day did it cover half?', 'Day 47', 'Day 24', 'Day 46', 'Day 36'],
  ['Which number does not belong? 121, 144, 169, 196, 225, 255', '255', '196', '225', '121'],
  ['How many times do the hour and minute hands of a clock point the same way in 12 hours?', '11', '12', '24', '10'],
  ['If the day after tomorrow is Friday, what was the day before yesterday?', 'Monday', 'Sunday', 'Tuesday', 'Saturday'],
  ['Three boxes are labelled Apples, Oranges and Mixed. Every label is wrong. You may take out one fruit from one box. Which box tells you what is in all three?', 'The box labelled Mixed', 'The box labelled Apples', 'The box labelled Oranges', 'Any box works'],
  ['A train 100 m long passes a pole in 5 seconds. How long does it take to pass completely through a 200 m tunnel?', '15 seconds', '10 seconds', '20 seconds', '12 seconds'],
  ['J, F, M, A, M, J, J, ... what comes next?', 'A', 'S', 'J', 'O'],
  ['Some students are athletes. All athletes get up early. Which must be true?', 'Some students get up early', 'All students get up early', 'Some people who get up early are not students', 'No students get up early'],
  ['A shirt costs RM 80 after a 20% discount. What was the price before?', 'RM 100', 'RM 96', 'RM 64', 'RM 104'],
  ['You are in a race and pass the person in second place. What place are you in now?', 'Second', 'First', 'Third', 'It depends on the race']
].map(([prompt, ...options]) => ({ prompt, options }));

// Now or later. `later` is the sensible pick: waiting pays clearly more than a savings account (about 3% a year),
// or it pays almost nothing extra. So "always wait" and "always take it now" both score about half.
export const CHOICES = [
  { now: 100, later: 104, wait: '1 month', laterIsBetter: true },
  { now: 100, later: 102, wait: '12 months', laterIsBetter: false },
  { now: 300, later: 330, wait: '3 months', laterIsBetter: true },
  { now: 50, later: 50.5, wait: '6 months', laterIsBetter: false },
  { now: 200, later: 260, wait: '12 months', laterIsBetter: true },
  { now: 1000, later: 1010, wait: '6 months', laterIsBetter: false },
  { now: 80, later: 100, wait: '2 months', laterIsBetter: true },
  { now: 500, later: 503, wait: '6 months', laterIsBetter: false },
  { now: 40, later: 60, wait: '1 week', laterIsBetter: true },
  { now: 150, later: 152, wait: '9 months', laterIsBetter: false }
];

// The last two weeks: what you did, counted in days. `good` says which end scores: some questions are about
// slipping, so the high answer is not always the good one.
export const ROUTINE = [
  { prompt: 'On how many of the last 14 days did you get up within 15 minutes of when you meant to?', good: 'high' },
  { prompt: 'On how many days did you start something you had been putting off?', good: 'high' },
  { prompt: 'On how many days did you drop something you meant to do because it felt boring?', good: 'low' },
  { prompt: 'On how many days did you eat roughly what you planned to eat?', good: 'high' },
  { prompt: 'On how many days did you stay up later than you meant because of your phone or a show?', good: 'low' },
  { prompt: 'On how many days did you finish the study you planned for that day?', good: 'high' },
  { prompt: 'On how many days did you buy something you had not planned to buy?', good: 'low' },
  { prompt: 'On how many days did you do what you told someone you would, on time?', good: 'high' }
];
export const DAY_BANDS = ['None', '1 to 3', '4 to 7', '8 to 11', '12 to 14'];

// The WHO-5 Well-Being Index (World Health Organization, 1998), free to use. Score: the sum times 4, out of 100.
export const WHO5 = [
  'I have felt cheerful and in good spirits.',
  'I have felt calm and relaxed.',
  'I have felt active and vigorous.',
  'I woke up feeling fresh and rested.',
  'My daily life has been filled with things that interest me.'
];
export const WHO5_SCALE = ['At no time', 'Some of the time', 'Less than half of the time', 'More than half of the time', 'Most of the time', 'All of the time'];

// Other uses: one object is picked each time.
export const USES_OBJECTS = ['a brick', 'a paper clip', 'a shoe', 'a towel', 'an old newspaper', 'a plastic bottle', 'a spoon', 'a rubber band'];
