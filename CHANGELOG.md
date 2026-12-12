# Changelog

All notable changes to Trailhead are listed in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.3.2] - 2026-12-12

### Changed

- The popup now takes at most 60% of the window's height instead of 80%, so it covers less of the screen. On a window where it showed 19 projects, it now shows about 13.

## [0.3.1] - 2026-12-12

### Changed

- The list shows as many projects as fit in the popup, from 5 to 20, instead of always 12. The popup now takes 80% of the window's height, with the key hints at its bottom.

## [0.3.0] - 2026-12-12

### Added

- An open space's row says what its agents are doing, in their colour: `working 4m`, `needs you` or `done`. Idle spaces still show their kind.
- A working space's dot spins, so you can tell at a glance which agents are still busy.
- An open space's row shows, in grey after its name, what its agent is working on: the title the agent gives its terminal, such as Claude Code's session title. With several agents, it shows the one that most needs you and how many others there are (`Fix the build  +2`).
- The mark before a row says what Enter does there: the space's dot when it goes to an open space, a grey `+` when it makes a new space. Holding Alt shows `+` on the selected row, and holding Cmd (Ctrl on Linux and Windows) shows `▶`, as those keys change what Enter does.

### Changed

- With nothing typed, the open spaces whose agent needs you come first, then those that are done, then those working, then the idle ones. The project you were in before still comes first, so Cmd+O, Enter still takes you back.

### Fixed

- A space you closed no longer comes back first, ready for Cmd+O, Enter. Its project stays with the recent picks, after the open spaces.
- A project with an open space you renamed shows under its own name again: a space called `readout` in the `tallyport` repo shows as `tallyport (readout)`, so typing `tallyport` finds it first. Before, the list only said `readout`, and typing `tallyport` often didn't find it.
- A space you made in one project and then used in another no longer hides the first one. Its terminal's folder now decides which project it is in; the folder it was made in counts only until a terminal reports one. So a space made in `tallyport` and working in `readout` is readout's, and typing `tallyport` shows tallyport, which Enter opens.
- A project with a terminal in a tab of another project's space shows again when you type its name. Enter on it goes to that space.
- Tab narrows the list to a repo and its worktrees again. Herdr no longer delivered Tab to the popup as a key press, so Tab did nothing; it is now bound as an action, as Herdr's own navigator does.

## [0.2.0] - 2026-11-28

### Added

- Type `@` to show only one machine's projects: `@` lists the machines, `@dev` narrows them, and Space, Tab or Enter picks one. A click on a row's machine name does the same. The machine shows as a pill in the search field; Backspace in an empty search removes it. Only while another machine is connected.
- A worktree shows its repo and its branch, such as `acme-web › fix-login`, on this computer and on other machines, and typing part of the branch finds it. Worktrees inside a repo or in hidden folders on this computer are listed too, from git's own record of them.
- Tab on a repo that has worktrees, or on one of its worktrees, shows only that repo and its worktrees, with an `acme-web ›` pill in the search field: the repo first, then each worktree by its branch. Backspace in an empty search removes it.

### Removed

- `projects.json` is no longer read; settings live only in `trailhead.json` in Herdr's folder. The file only ever existed for a picker in a Herdr fork, which is gone.

## [0.1.0] - 2026-11-27

The first release.

### Added

- Cmd+O opens a popup that lists the git repos and worktrees under your code folders, the folders you list, and your open spaces. Enter goes to the project's space, or makes one in its folder.
- Jump back: with nothing typed, the project you were in before is first and selected, so Cmd+O then Enter takes you back.
- With nothing typed, open spaces and recent picks come first, then the rest by last change, newest first.
- Fuzzy matching on names and paths, with the matched letters highlighted. Open spaces, spaces where an agent is blocked, recent picks and, when installed, zoxide's ranking break ties.
- Each row shows its space's agent status as a coloured dot, its kind (repo, worktree or folder) and how long ago it last changed.
- When two projects share a folder name, each shows as much of its path as tells them apart, such as `work/api` and `home/api`.
- Alt+Enter (or Shift+Enter) makes a new space even if one is open.
- Cmd+Enter (Ctrl+Enter on Linux and Windows) also starts your agent there: `claude`, or the `agent` setting. `~` in it means the home folder.
- Type a path, such as `~/code/app`, to open any folder.
- Projects on the other machines Herdr is connected to, in a Machine column. A machine's projects hide while it can't be reached, and leave the list when you remove it from Herdr.
- The last list shows as soon as the popup opens, then updates in place without moving your selection.
- Settings in `trailhead.json` in Herdr's folder, so updating the mod never resets them: `roots`, `depth`, `folders`, `agent` and `zoxide`.
- Without `roots`, the usual code folders you have are searched, such as `~/code` or `~/projects`, and the ones you don't have are skipped quietly.
- One red line at the top of the popup for a bad setting, a root it can't read, another machine it couldn't search, or an agent that isn't installed.

[Unreleased]: https://github.com/andrebras/herdr-trailhead/compare/v0.3.2...HEAD
[0.3.2]: https://github.com/andrebras/herdr-trailhead/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/andrebras/herdr-trailhead/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/andrebras/herdr-trailhead/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/andrebras/herdr-trailhead/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/andrebras/herdr-trailhead/releases/tag/v0.1.0
