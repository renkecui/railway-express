# Working on Lantern Tide

## Branches and pull requests

- Never commit to or push `main`. Commit every code change on a new branch cut from `origin/main`.
- Several sessions share this repository, so work in your own git worktree when you can. Never commit, stash, reset or discard changes you did not make.
- Before opening a pull request, run `npm run typecheck` and `npm test`, plus `npm run test:e2e` where it exists and the change affects the interface.
- Land changes through a pull request against `main`. Say in it what changed, how it was tested and what was not.
- The "PR manager" session reviews and squash merges pull requests. Do not merge your own. When it asks for fixes, push them to the same branch and reply to it.
- Merging does not deploy. `npm run deploy` needs the owner's explicit yes.
