# Local execution

What this machine actually gives a playbook. Every claim here was measured against pi 1.1.0 with pi-subagents 0.77.0 on macOS, or read from that package's own docs where marked. When a playbook step assumes something not listed here, it does not exist.

## There is no cloud

There is no cloud agent, no cloud VM, no fleet. Every "background agent" in a playbook is one of the three surfaces below, running on this machine. Work stops when the machine sleeps, and a program sized for cloud elasticity will starve here.

## Execution surfaces

| Want | Call | What happens |
|---|---|---|
| One child, wait for it | `subagent({ agent, task, cwd, async: false })` | Runs in-process, blocks the turn, output returns inline |
| One child, keep working | `subagent({ agent, task, cwd, async: true })` | Runs in a detached runner; collect with `bg_wait` or `subagent({ action: "status" })` |
| Isolated checkout | add `worktree: true` | Managed git worktree allocated for the run, removed when it ends |
| Many children | a workflow script with `runs.all` / `runs.lanes` | Parallel and sequential fan-out under one run |

**One foreground child per turn.** A second call in the same turn is rejected: `a subagent call is already in progress`. Parallel fan-out goes through a workflow script, not through several tool calls in one message.

**Background children outlive the parent.** Killing the parent process with `SIGKILL` mid-run did not stop the child; its side effect landed after the parent died. But a background child is owned by the session that launched it: a new session cannot reattach to it. Reattach by branch, PR, and store row, exactly as the session-pickup playbook says.

**Capacity.** `maxTasks` defaults to `8` and `concurrency` to `4` (per-call `concurrency` wins). Workflow lanes are capped at 32 lanes, 16 stages per lane, 64 stages total. Size a rolling window to what one drain can process. Dozens of concurrent writers is a cloud number; here it is single digits.

## Worktrees

Native allocation is `{dirname(repoRoot)}/worktrees/{projectName}/pi-worktree-{runId}-{index}`, so a repository under a workspace root drops a `worktrees/` directory beside its siblings. Move it in `~/.pi/agent/extensions/subagent/config.json`:

```json
{ "worktreeBaseDir": "/Users/<you>/.pi/worktrees" }
```

`PI_SUBAGENTS_WORKTREE_DIR` does the same. This machine uses `~/.pi/worktrees`, verified by running a worktree child and reading its `pwd`. A `subagents.worktreeBaseDir` key in Pi's `settings.json` is ignored; that is not a settings-level key. Branch names are prefixed `pi-subagents/`.

`subagent({ action: "worktree.cleanup", options: { repo, mode: "plan" } })` reports what it would remove and why. Plan and apply are separate; apply needs a saved `planId`. It removes only worktrees carrying this extension's own handoff metadata — anything else is listed as needing manual review and is left alone. It writes its plan into `<repo>/.pi/subagents/cleanup-plans/`.

## Verification

`gate` is the CI substitute on a repository without CI. It is one host-run command whose success or failure decides the run:

```
subagent({ agent: "worker", task: "…", cwd, async: false, gate: "npm test" })
```

A failing gate fails the run with `Acceptance verification 'gate' failed`. `acceptance` is the fuller form. For several checks, wrap them in one command, because a gate is a single command.

There is no team-kit here, so `control-ui` and `control-cli` do not exist. When a lane needs to drive the real surface, use the repository's own verification skill, or a browser or device tool available in the session. If nothing can drive that surface, run the closest command-level check and say in the report that the lane was command-level rather than on the real surface. Never report such a lane as live proof.

## Forge

GitHub only, through `gh` (2.93.0, authenticated, scopes `repo` and `workflow`). There is no Origin and no Graphite; drop those branches instead of pretending they resolve.

`scripts/watch-pr/watch-pr` is the GitHub verdict source. A pull request with no checks reports `✅ no checks` and is a clean CI state, not a failure: `gh pr checks` exits 1 with `no checks reported on the '<branch>' branch` when the branch has none. A repository without CI therefore reaches a verdict instead of retrying.

## Waking up later

`schedule.create` is the loop. It persists project-wide, survives the parent process exiting, and fired correctly when tested with `{ at: "+1m" }`. It is not precise: that one-minute timer landed about ninety seconds late. Treat a tick as approximate and never size a deadline to the minute.

Do not pass `cwd` on a schedule targeting a project this runtime has not opened; it fails with `cannot use project … until that project has been opened in this runtime`. Run from the project directory instead.

Use `bg_wait` and `subagent({ action: "status" })` for live runs, and `status` with `options: { view: "fleet" }` for the whole set. There is no cloud dashboard to check.

## Durable state

Every workflow auto-creates a mission under `~/.pi/agent/missions/projects/<project-hash>/`, with run ids, statuses, artifact paths, and receipts. A workflow can persist values with `state.get` and `state.set` (256 KiB per mission state file). Child output and handoffs land under the session's `subagent-artifacts/`.

A program that spans days lives in the mission store described above, not in a separate orchestrate script.

## Cost and liveness

Each child is a real model call. A rolling window of four is the default shape; a fleet is a promise this machine cannot keep. A lane that passes its expected runtime without a side effect is stuck, the same as before — the difference is that "standing it down and dispatching a replacement" costs money rather than cloud credits.
