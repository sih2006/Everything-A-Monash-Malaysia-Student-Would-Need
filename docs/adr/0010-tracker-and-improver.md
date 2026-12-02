# ADR-0010: The tracker and the improver

## Status

Accepted by the owner on 2 December 2026: **two projects, now** (option 4, done straight away instead of later). First written the same day as Proposed, recommending option 2. The owner chose to split because they learn from their own code, and two smaller projects are easier to understand fully and to show.

## Date

2026-12-02

## Context

The app began as a tracker: the owner sets targets for grades, budget, food and health, and the app gives the verdict. In version 0.5 it grew an improver: stats from 1 to 99 for the body and the mind, tests and games, and a stat check every 14 days.

The owner wants every stat to depend on the whole app, not on one thing: grades, food, the training plan, study, spending and sleep. So the improver needs the tracker's data. The owner also wants the work to read well on LinkedIn, maybe as two projects.

## Options considered

1. **One project, one app.** Simplest. But the tracker and the improver blur together, and it is harder to explain where one stops.
2. **One project, with a clear boundary (the current build).** The improver lives in its own folders (`backend/src/improver/`, `web/js/improver/`). It reads the tracker through one function, `lifeFor` in `api.js`, and never writes to the tracker's data. It can be shown as two parts of one system, or moved out later.
3. **Two projects now: two websites, two repositories.** Two clear things to show. But the improver would need its own backend, a way to sign in to the tracker, and a way to copy the data across before anything works. That is weeks of setup with nothing new for the owner, while 0.4.1 is not shipped yet.
4. **Two projects later.** Build option 2 now. When the improver is stable, move `improver/` into its own repository, and have it read the tracker through a small read-only API (`GET /api/life`), with an access token like the one the app already has.

## Decision

Option 4, now. The improver moved to its own repository, [Monash-Student-Improver](https://github.com/sih2006/Monash-Student-Improver), with its own server (port 8090) and its own database for test results. The tracker added one read-only address, `GET /api/improver/life`: the plan's start day and ticks, learned techniques, equipment, technique cues, the streak, and `lifeFor`. The tests and old records the tracker kept before the split are in that answer as `legacy`, and the improver copies them once. The tracker's Health screen lost its Stats tab and links to the improver instead. The improver's own record of this is its ADR-0001.

## Consequences

- The test results now live in the improver's database. The tracker keeps its old `fitness_tests` rows and old records only so backups stay complete and the improver can copy them once; nothing new is written there. `plan_checks` and the `fitness` setting stay in the tracker: the plan is the tracker's.
- `lifeFor` is the only place the improver learns about grades, food, health and money. A new source for a stat is added there and nowhere else.
- Two test commands, two CI runs and two servers to start. The shared look is a copy in each project.
- For LinkedIn, the honest story is "a tracker, and an improver built on top of it through a read-only boundary". If the owner chooses option 4 later, it becomes two repositories with the same story.
