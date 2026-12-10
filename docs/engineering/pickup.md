## What it does

`pickup` takes one ready-for-agent ticket end-to-end: it claims the issue, builds the work in an isolated git worktree, and opens a PR. It stops before merge — the PR comes back to you for review, and merging belongs to `/wrapup`. It is designed for fan-out: assignment on the tracker is the mutex, so several `/pickup` sessions run in parallel without claiming the same ticket or colliding on ports. Claiming a GitHub issue also strips its `ready-for-agent` label, so the ticket leaves the queue the moment someone starts on it.

Tickets can live on GitHub or Linear; the skill detects which from the argument (`123` or a `github.com` URL vs `ABC-123` or a `linear.app` URL).

The build itself is not `pickup`'s own invention: once the worktree exists, it runs [implement](https://aihero.dev/skills-implement) against the ticket's contract, so the code gets written under the same discipline as the serial flow — [tdd](https://aihero.dev/skills-tdd) at pre-agreed seams, typechecks along the way, [code-review](https://aihero.dev/skills-code-review) at the end. `pickup` supplies what `implement` doesn't: the claim, the worktree, the commit message that closes the ticket, and the PR.

## When to reach for it

You invoke this by typing `/pickup <id>` — the [agent](https://www.aihero.dev/ai-coding-dictionary/agent) won't reach for it on its own.

Reach for it when a ticket is already agent-ready — labeled `ready-for-agent`, with a contract worth implementing against. For building tickets serially in the session you're already in, use [implement](https://aihero.dev/skills-implement) instead; `pickup` earns its overhead when you want several tickets moving at once, each in its own session and [context window](https://www.aihero.dev/ai-coding-dictionary/context-window).

Typing the command is the approval. `pickup` does not come back to ask whether it may pull `main`, create the branch and worktree, or open the PR: those are the steps you asked for by running it. It only stops for real decisions, such as a dirty checkout, a refused script, or a contract it can't follow as written.

## Prerequisites

- An issue tracker the session can drive: the `gh` CLI for GitHub, or the Linear [MCP](https://www.aihero.dev/ai-coding-dictionary/mcp) tools for Linear.
- On GitHub, a `ready-for-agent` label on the ticket — the claim script refuses without it.
- Optional: a `docs/agents/worktrees.md` in the project, declaring extra gitignored files to copy into a worktree and any secondary ports its services need. The skill reads it as binding when present.
- Optional: a `[user]` email in the repo's `.git/config`. When it belongs to one of your logged-in `gh` accounts (its public profile email, a `users.noreply.github.com` address, or any of its emails if the token has the `user:email` scope), every `gh` call in the run goes out as that account. Your active `gh` account is never switched, so other terminals and parallel sessions are unaffected. With no match, `gh` runs as whatever account is active.

## Back to `main` first

Before claiming anything, `pickup` does the `git checkout main && git pull` you'd otherwise type in the checkout you invoked it from, since that checkout is usually still on a branch whose PR already merged. On a clean tree it just does it. On a dirty one it stops and offers you a choice: stash and sync, commit to the current branch and sync, leave the checkout alone and skip the sync (the ticket's worktree branches off `origin/main` either way), or stop. Nothing gets stashed or committed without you picking that option.

## The worktree

All work happens in `$MAIN/.worktrees/<id>`, never the main checkout, which other sessions may be using. Setup is scripted: the worktree branches off `origin/main`, gets every root-level `.env*` copied in, a collision-free `PORT` assigned (stable-hashed from the ticket, bumped past anything claimed), and dependencies installed. The scripts refuse rather than half-do: an existing worktree, or a dev script on `origin/main` that would silently ignore `PORT`, stops the run.

Two guardrails do the most work:

- **Never a stacked PR.** The branch point is always `origin/main` and the PR base is always `main`. A ticket that asks for anything else is a sequencing problem to surface, not an instruction to follow.
- **Never merge.** The run ends at an open PR, a stopped dev server, and a report carrying the PR URL, the worktree path, and the assigned port.

## Finishing on a fresh `main`

Other PRs often merge while a ticket is being built. Before the first push, `pickup` checks whether `origin/main` has moved since the worktree branched off it. If it has, it rebases onto the new `main` without asking and re-runs validation, so the PR you review is tested against the code it will actually merge into. Because the branch hasn't been pushed yet, this never needs a force-push. A conflict it can't resolve with confidence inside the ticket's own files aborts the rebase and comes back to you as a question.

## Testing by hand afterwards

The session stops its own dev server so nothing outlives it. To test the branch yourself, the report ends with a one-line command to paste into a new terminal: a `cd` into the worktree followed by the project's dev command (`pnpm dev`, say), plus the `http://localhost:<port>` it will serve on. The server picks up the worktree's assigned port from its own env file, so it won't collide with the main checkout or a sibling worktree. Once it's running from your terminal, it's yours to stop.

## It's working if

- Several tickets progress at once, and no two sessions ever grab the same issue.
- Every run ends at an open PR against `main` — never a merge, never a stacked base.
- The final report gives you a PR URL, a worktree path, a port, and a paste-ready command that brings the dev server up in that worktree.
- PRs open already rebased on whatever merged to `main` during the run, rather than showing up behind it.
- You never type `git checkout main && git pull` before a run: a clean checkout gets synced silently, and a dirty one gets a question with options instead of a guess.
- A run on a clean checkout reaches the open PR without a single "May I...?" prompt for a step the skill prescribes.
- A ticket that depends on unmerged code gets surfaced back to you instead of built anyway.

## Where it fits

A chain step in the worktree loop — `/queue` → `/pickup` → (`/test-drive`) → `/wrapup`. It's the parallel alternative to running [implement](https://aihero.dev/skills-implement) yourself at the tail of the main flow, wrapping that same skill in a worktree and a PR. It claims anything carrying the `ready-for-agent` label, which reaches the queue by two routes: [to-tickets](https://aihero.dev/skills-to-tickets) applies it to the tickets it publishes, and [triage](https://aihero.dev/skills-triage) moves an inbound issue into that state. `/queue` shows you what's available before you commit to one, because it reads the same label this skill claims. For the map over the whole set, see [ask-matt](https://aihero.dev/skills-ask-matt).