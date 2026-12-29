# Working on Railway Express

## Branches and pull requests

- Nothing goes directly to `main`: no commits, pushes or local merges. Make every change on a new branch cut from `origin/main`.
- Several sessions share this repository, so work in your own git worktree when you can. Never commit, stash, reset or discard changes you did not make.
- Before opening a pull request, run `npm run typecheck` and `npm test`, plus `npm run test:e2e` where it exists and the change affects the interface.
- Land changes through a pull request against `main`. Say in it what changed, how it was tested and what was not.
- A pull request is merged only after the "PR manager" session has approved it, and that session does the squash merge. Do not merge your own, whatever its size. When it asks for fixes, push them to the same branch and reply to it.
- Merging does not deploy. `npm run deploy` needs the owner's explicit yes.

## Cost

- This project must stay 100% free: use nothing that needs a paid plan.

## Heavy work

- Always use multiple agents for heavy work: large features, wide investigations, thorough reviews, or anything with several independent parts. The owner has asked for this, so do not ask again. Do small tasks directly.
- Give each agent a separate piece with a clear finish. Two agents must never edit the same files at the same time; give agents that write code their own worktrees.
- Check each agent's result yourself before relying on it.
- Close the agents once their tasks are done: stop any still running, and archive sessions you started for the task once their work has landed or been handed over. First make sure no uncommitted or unpushed work would be lost. Never close the "PR manager" session or one you did not start.
