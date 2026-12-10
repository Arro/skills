---
"mattpocock-skills": patch
---

`pickup`'s `setup-worktree.sh` now checks the dev script in `package.json` as `origin/main` has it, not the main checkout's working copy, and reads `docs/agents/worktrees.md` from the new worktree. A main checkout behind `origin/main` (a dev-script fix merged but not pulled) no longer refuses with exit 4, and an uncommitted fix in the main checkout no longer passes the guard while the worktree gets the unfixed script.
