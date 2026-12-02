# Roadmap: versions 0.1 to 1.0

**Status:** The owner's plan, set on 18 November 2026. On 19 November the owner swapped food (now 0.4) and health (now 0.5), so the numbers follow the order the work is done in. Versions 0.1 to 0.4 are done and tagged; the rest are planned.

Each version has one main theme. A version is finished when its theme works, its tests pass in CI, and it is tagged with a GitHub Release. Work does not always fall neatly into one theme: when a version also holds work from another theme, its release notes say so.

| Version | Theme | State |
|---|---|---|
| **0.1** | **Terminal grade tracker.** The C++ core with the grade rules and hand-built data structures, used from the terminal. | Done: [v0.1.0](https://github.com/sih2006/Everything-A-Monash-Malaysia-Student-Would-Need/releases/tag/v0.1.0) |
| **0.2** | **Study app.** The backend and the web app, with grades at the centre: GPA, CGPA and WAM, targets, what-if, screenshot import, export. | Done: [v0.2.0](https://github.com/sih2006/Everything-A-Monash-Malaysia-Student-Would-Need/releases/tag/v0.2.0) |
| **0.3** | **Money.** Accounts, money in, budget tabs, Could cut, the spending map, looking back by period, other currencies, Hide numbers. | Done: [v0.3.0](https://github.com/sih2006/Everything-A-Monash-Malaysia-Student-Would-Need/releases/tag/v0.3.0) |
| **0.4** | **Food.** Quick add with common meals, today, the week and the month, a kitchen, recipes with costs, what to eat today, reading a food picture, and Joel's moods. Also: regular expenses with one press, and period totals on the spending map. **0.4.1** adds the food places map (Sunway Geo Avenue first), the year so far and where the money adds up by shop. | Done: [v0.4.0](https://github.com/sih2006/Everything-A-Monash-Malaysia-Student-Would-Need/releases/tag/v0.4.0). 0.4.1: on `feat/food-places`, waiting for review |
| **0.5** | **Health and fitness.** Changed on 2 December 2026: no pull-up bar, so the home training plan replaces the pull-up plan. Three Health tabs (Tracker, Physical, Mental), the one-month plan with a daily check list, technique guides, equipment, and a status window of stats and level. On 2 December the status window became the improver, and the same day it moved to its own project, [Monash-Student-Improver](https://github.com/sih2006/Monash-Student-Improver), which reads the tracker through `GET /api/improver/life` ([ADR-0010](../adr/0010-tracker-and-improver.md)). Still to come: the health interview (steps, sleep and heart rate made complete, trends) and the health mascot. | In progress, on `feat/health-system` |
| **0.6** | **API integration.** The AI helper for real (study plan, screenshot import, spending advice on the Expenses tab), handbook lookup, future goals, and what people say about a unit. | Planned |
| **0.7** | **Database and integration.** The data moves to a hosted database with a login, the parts are joined up, and the app works from the phone away from the laptop. Needs the hosting decision ([ADR-0005](../adr/0005-hosting.md)). | Planned |
| **0.8** | **The phone app.** The native Android app ([ADR-0007](../adr/0007-native-android-app.md)) with every screen, and Health Connect. | Planned. Started in 0.3 |
| **0.9** | **Full testing.** Browser tests in CI, tests on a real phone, a security review, and two weeks of daily use with a list of what to fix. | Planned |
| **1.0** | **UI and UX polish.** The final look, the app's name, the mascot art and icon from the artist, and fixing everything found in 0.9. | Planned |

## How versions are numbered

- A tag looks like `v0.3.0`. The middle number is the version in the table. The last number is for fixes after a release (`v0.3.1`).
- Each release on GitHub is marked as a pre-release until 1.0.
- On the project board, each planned version is a milestone, so every issue shows which version it belongs to.

## Where the details live

- What each version must do: the [PRD](../01-requirements/prd.md) (IDs such as `BUD-16`) and the [product backlog](../01-requirements/product-backlog.md).
- The task list for the next steps: [next-tasks.md](../handoff/next-tasks.md).
- What is built now: [STATUS.md](../handoff/STATUS.md).
