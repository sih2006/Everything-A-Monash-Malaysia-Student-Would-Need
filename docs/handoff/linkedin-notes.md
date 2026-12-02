# Notes for LinkedIn posts

Status: Draft. Raw material for posts, not the posts themselves. The owner picks what to share.

## The main story: the plan changed as I did

The plan was never fixed. It changed again and again, based on what I wanted from the app and how much free time I had. That is worth saying in every post, because it is how real projects work: you plan, you use what you built, and then you change the plan.

- **It started as a tracker** (October 2026). Grades and Monash GPA, a budget, calories, and later health. Each module was going to have a mascot whose mood shows if I am on target.
- **The order of versions changed.** Food was moved ahead of health (food became 0.4, health 0.5), because food was what I needed first.
- **Features came from using it.** Once I used the budget every day, I wanted rent kept apart from spending, tuition hidden, and the money left over split into investing and the bank. A food places map came from wanting to know where to eat near home.
- **Health changed to fit my time and my equipment.** I did not have a gym, and will not for another month or more. So health became a four-week home training plan with a daily check list, technique guides and an equipment list. Gym tests are already in the app, waiting for when I get access.
- **The stats were redesigned several times in a few days:**
  1. Small stats you earn slowly, a point at a time.
  2. A rating from 0 to 10, based on how close I am to the plan, with a stat check every two weeks.
  3. A scale from 1 to 99 instead, where 1 is about one knee push-up and 99 is the strongest person in the world. Each stat says what someone at that level should be able to do, set a little high on purpose as motivation.
  4. 14 stats split into body and mind. Flexibility got its own stat, and discipline, willpower, focus, knowledge, analysis, creativity, skills and wellbeing became mind stats.
- **The figure was redone in 3D.** The first version was a flat outline that zoomed into a drawn head with a face. I did not like it, so it became a real 3D model drawn with plain WebGL: see-through, the same colour as the background, and the camera glides up from the body to the brain. No face.
- **The stats became connected to everything.** A stat is not one number from one test. It also reads the rest of the app: grades, food targets, sleep, steps, study, spending I could have cut.
- **Mind stats got real tests.** Short quizzes and small games, designed so the "obvious" answer is not always the right one.
- **A tracker or an improver?** At some point I asked myself if I was drifting from the original goal. The app was turning from a tracker into something that helps me improve. I decided that is fine, since it is my app. I first planned to keep one repo and split later. The same day I decided to split now: I learn from my own code, and two smaller projects are easier to understand fully. The improver is now its own repo, [Monash-Student-Improver](https://github.com/sih2006/Monash-Student-Improver), and reads the tracker through one read-only address. Written up as ADR-0010 in the tracker and ADR-0001 in the improver.

## Possible post ideas

- "My app plan changed 5 times, and that was the point": how using the app every day changed the roadmap.
- Building around real limits: no gym for a month, so the plan became home training, with gym tests ready for later.
- Designing a 1 to 99 rating scale, and why the targets are set a little high.
- Making quiz questions where the obvious answer is wrong (bat and ball, now-or-later money choices).
- Tracker vs improver: when a side project grows past its first idea, and the decision record I wrote about it.
- A see-through 3D body drawn with plain WebGL and no libraries, where the camera glides from the body up to the brain.

## Facts to check before posting

- Dates and version numbers against the roadmap and git history.
- Keep personal numbers (grades, money, body) out of posts unless I choose to share them.
