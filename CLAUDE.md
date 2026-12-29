# Working on Lantern Tide

## Branches and pull requests

- Nothing goes directly to `main`: no commits, pushes or local merges. Make every change on a new branch cut from `origin/main`.
- Several sessions share this repository, so work in your own git worktree when you can. Never commit, stash, reset or discard changes you did not make.
- Before opening a pull request, run `npm run typecheck` and `npm test`, plus `npm run test:e2e` where it exists and the change affects the interface.
- Land changes through a pull request against `main`. Say in it what changed, how it was tested and what was not.
- A pull request is merged only after the "PR manager" session has approved it, and that session does the squash merge. Do not merge your own, whatever its size. When it asks for fixes, push them to the same branch and reply to it.
- Merging does not deploy. `npm run deploy` needs the owner's explicit yes.
