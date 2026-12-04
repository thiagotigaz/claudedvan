# ADR-0016: Open work and its status live in GitHub issues; docs change only when work is done

**Status:** Accepted — 2026-12-03. Amends ADR-0001 ("open work goes in `docs/BACKLOG.md`").
(ADR-0015 is taken by the finishes plan in PR #47.)

## Context

Open work and its status were kept in Markdown: `docs/BACKLOG.md`, task lists in `docs/specs/`,
and status lines in ADRs and specs. With several agents working in parallel, every PR that
finished or found work edited the same lines, and the PRs conflicted. CLAUDE.md already banned
mergecrew from editing the backlog for this reason, so follow-ups ended up scattered in PR
descriptions, and the backlog drifted: items that were done stayed, and several entries were
pasted twice.

The owner, on 2026-12-03: log the work in GitHub issues to keep track there, and update the
Markdown files, for status, only when everything is fully complete.

## Decision

- **One GitHub issue per piece of open work.** Tasks of an approved plan, bugs, research,
  owner decisions and ideas to plan. An issue has enough context to start cold and links to the
  spec section it implements. The issue holds the status; the spec holds the design.
- **Status changes happen on the issue, never in a doc.** Open or closed, labels, comments.
  - A PR says `Closes #N`. Merging it closes the issue.
  - Before starting, add the `in-progress` label and comment with the branch name, so two agents
    don't take the same task.
- **Docs change for status only when a whole piece is complete.**
  - When the last issue of a milestone or plan closes, one PR updates the spec's or ADR's
    status line (for example "Stage 1: shipped 2026-12-20").
  - Task lists in specs stay as written: no checkboxes and no "done" marks.
  - Design changes found while building still go in the spec, in the PR that needs them.
- **Follow-ups become issues.** Anything found and not done is filed as a new issue, labelled
  `follow-up`, and linked from the PR. An agent may open issues; issues don't conflict.
- **`docs/BACKLOG.md` is retired.** It becomes a pointer to the issues, and nobody edits it for
  status again.
- **Labels and milestones:**

  | Kind | Labels |
  |---|---|
  | Plans | `saved-builds`, `finishes`, `mobile-web`, one per plan |
  | Stages | `stage-1`, `stage-2`, `stage-3` |
  | Who or when | `owner`, `agent-ready`, `blocked`, `in-progress`, `gated` |
  | Grouping | `epic` |
  | Kind of work | `research`, `needs-plan`, `follow-up`, `bug`, `enhancement` |
  | Areas | `van-data`, `catalog`, `build-design` |

  One milestone per plan stage.
- **Each approved plan gets an epic issue** (label `epic`, amended 2026-12-03). It links the spec,
  lists the order of work, and has every task as a sub-issue, so mergecrew can see the whole
  plan from one place. The epic closes when its last task closes.
- **`blocked` means it waits for another issue,** named in its "Depends on" line. A task with
  unfinished dependencies gets `blocked`, not `agent-ready`. The PR that closes an issue also
  moves each task that no longer waits on anything from `blocked` to `agent-ready`.
- **Order of work** comes from milestones and labels, not from a ranked list. `agent-ready`
  issues in the open milestone come first. `owner` and `gated` issues wait for the owner.
- **Planning stays in Markdown.** A new feature is planned in a docs-only spec PR. Once the owner
  approves it, its tasks become issues. An idea waiting for a plan is a `needs-plan` issue.

## Consequences

- Parallel PRs no longer touch the same status lines, so a whole class of merge conflicts goes
  away.
- Status is visible on GitHub without reading the repo, and the owner can triage from a phone.
- The repo is public, so issues are public too. They follow the same rule as public docs: no
  hostnames, IP addresses, key paths, personal details or secrets.
- Agents need `gh` to read and update issues. The rules are in CLAUDE.md.
- Specs read as plans, not live trackers. To know what is done, look at the milestone.

## Alternatives considered

- **Keep `BACKLOG.md`, with only the owner editing it.** That's what we had: it drifted, and the
  follow-ups were scattered.
- **One status file per task** (no shared lines). It avoids conflicts, but scatters status across
  many files and still needs a PR for every status change.
- **A GitHub Project board.** Useful later as a view over these issues. Labels and milestones are
  enough now, and they need no extra token scope.
