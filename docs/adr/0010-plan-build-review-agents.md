# ADR-0010: Plan with a strong model, build with a cheaper one, review with the strong one

## Status

Proposed. Set up on 27 November 2026 at the owner's request. Not the owner's decision until they review it.

## Date

2026-11-27

## Context

The project is built with an AI coding assistant (Claude Code). The owner wants the planning done by the strongest model (Opus), the building done by cheaper models, and the strong model kept as an adviser that checks the work. They asked whether a RAG pipeline (a system that searches a large set of documents and hands the model the pieces that match) is needed for the project documents.

## Options considered

1. **Claude Code agents in `.claude/agents/`, plus the `opusplan` model setting.** Each agent is a short Markdown file that names its model and the tools it may use. `opusplan` makes Opus plan and Sonnet build without any setup. No package, no service, nothing to run.
2. **One model for everything.** Simple, but either costly (Opus for typing code) or weaker planning (Sonnet for decisions).
3. **A separate program using the Claude Agent SDK** that calls the models in order. Full control, but it is code to write, test and pay for, and it repeats what Claude Code already does.
4. **A RAG pipeline over the documents.** Worth it for thousands of pages. Here there are a few dozen short, linked Markdown files with `STATUS.md` as the way in, and a local code graph (graphify). Reading the right file is cheaper and more exact than searching pieces of many.

## Decision (proposed)

Option 1, without RAG.

| Agent | Model | Job | Can edit |
|---|---|---|---|
| main session (`/model opusplan`) | Opus to plan, Sonnet to carry out | Talks to the owner, plans, splits the work, commits | Yes |
| `builder` | Sonnet | Builds one planned task, runs `python tools/check.py`, reports | Yes, but never commits |
| `advisor` | Opus | Reviews a plan, or a finished change before it is committed | No |
| `scout` | Haiku | Finds where things are in the code and the docs | No |

The flow is in [AGENTS.md](../../AGENTS.md#9-working-with-agents).

## Consequences

- Building costs less, because most of the typing is done by Sonnet.
- Each agent starts without the conversation, so it reads what it needs again. For a small fix, handing it to an agent costs more than doing it in the main session. Agents pay off on bigger pieces of work.
- The advisor is the most costly per use, so it looks at plans and finished features, not every edit.
- The agent files are in the public repository. They hold only working rules, no personal data.
- New or changed agent files are read when Claude Code starts, so it must be restarted after a change.
- If the documents grow to hundreds of files, a search index (RAG) is considered again.
