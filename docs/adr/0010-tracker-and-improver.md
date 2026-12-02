# ADR-0010: The tracker and the improver

## Status

Proposed. Written on 2 December 2026 after the owner asked whether the app should split into two projects: a tracker and an improver. **The owner has not decided.** The code is already built so that either choice works.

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

## Decision (proposed)

Option 2 now, keeping option 4 open. The boundary is real in the code today, so splitting later is a move of two folders and one new route, not a rewrite.

## Consequences

- The improver's data (`fitness_tests`, `plan_checks` and the `fitness` setting) sits in the same database for now. If it moves out, those tables move with it.
- `lifeFor` is the only place the improver learns about grades, food, health and money. A new source for a stat is added there and nowhere else.
- One test command, one CI run and one deployment, while the project is still changing quickly.
- For LinkedIn, the honest story is "a tracker, and an improver built on top of it through a read-only boundary". If the owner chooses option 4 later, it becomes two repositories with the same story.
