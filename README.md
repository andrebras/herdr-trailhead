# Trailhead

[![CI](https://github.com/andrebras/herdr-trailhead/actions/workflows/ci.yml/badge.svg)](https://github.com/andrebras/herdr-trailhead/actions/workflows/ci.yml)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)

**Cmd+O, a few letters, Enter: you are in that project's space.** Trailhead is a project picker for the [Herdr](https://herdr.dev) desktop app. It finds your git repos and worktrees, and opens the project's space or makes one.

<p align="center">
  <img src="demo.gif" width="640" alt="Trailhead in use: Cmd+O opens the list with the previous project first, its agent working for 4 minutes, and the blog space's agent waiting for you; typing chk finds acme-web › new-checkout; Tab shows acme-web and its worktrees; @dev and Space show only the devbox machine's projects; Backspace removes each filter.">
</p>

## Why Trailhead

- **Nothing to set up.** It searches your code folders itself. [zoxide](https://github.com/ajeetdsouza/zoxide), a tool that ranks the folders you visit, is optional.
- **Instant.** The list from last time draws at once, then updates in place without moving your selection.
- **Jump back.** With nothing typed, the space you were in before is first, so Cmd+O, Enter takes you back. Once you close that space, it no longer is.
- **See your agents.** An open space's row says what its agent is doing, in Herdr's colours: `working 4m`, `needs you` or `done`. A working space's dot spins, and the agent's task (its terminal's title) shows in grey after the name. A project with no space open shows a grey `+`; holding Alt or Cmd changes the selected row's mark to `+` or `▶`, to show what Enter will do. With nothing typed, the spaces that need you, then the done and working ones, come right after the project you were in before.
- **Worktrees by branch.** A git worktree is a second folder of the same repo, on another branch. It shows as `acme-web › fix-login`.
- **Other machines.** It lists projects on the machines Herdr connects to; `@` picks one.
- **Never closes anything.** Enter opens or makes a space. Cmd+Enter also starts `claude`, or your agent, there.

## Install

Trailhead is tested on macOS and Linux. It is written to work on Windows too, but nobody has tried it there yet: if something is off, please [open an issue](https://github.com/andrebras/herdr-trailhead/issues).

Give the coding agent you run in Herdr this line:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/andrebras/herdr-trailhead
```

Or by hand:

```sh
git clone https://github.com/andrebras/herdr-trailhead.git
cp -R herdr-trailhead/mods/trailhead ~/.config/herdr-app/mods/
herdr-app check ~/.config/herdr-app/mods/trailhead
```

Then bind a key in the `global` section of `~/.config/herdr-app/keys.json`. Herdr's default keys leave both free:

```text
"cmd-o": "mod.open:trailhead"        macOS
"ctrl-alt-o": "mod.open:trailhead"   Linux and Windows
```

Herdr's command palette also has it, as "Open a project". With `HERDR_APP_HOME` set, use that folder instead. To update, copy `mods/trailhead` again; settings live outside it.

## Keys

| Key                                     | What it does                           |
| --------------------------------------- | -------------------------------------- |
| Enter, or a click                       | Go to the project's space, or make one |
| Alt+Enter or Shift+Enter                | Make a new space, even if one is open  |
| Cmd+Enter (Ctrl+Enter on Linux/Windows) | Go there and start your agent          |
| ↑ ↓, Ctrl+P / Ctrl+N                    | Move the selection                     |
| Esc                                     | Close                                  |
| **Filters**                             |                                        |
| A path, such as `~/code/app`            | Open any folder                        |
| Tab on a repo with worktrees, or on one | Only that repo and its worktrees       |
| `@dev`, then Space, Tab or Enter        | Only that machine's projects           |
| Backspace in an empty search            | Remove the filter                      |

`@` filters only while another machine is connected. A click on a row's machine name filters to it too.

## Settings

Settings live in `~/.config/herdr-app/trailhead.json`, so updates never reset them. Every key is optional.

```json
{
  "roots": ["~/code", "~/work"],
  "depth": 3,
  "folders": ["~/notes"],
  "agent": ["claude", "--continue"],
  "zoxide": "auto"
}
```

| Setting   | Default                   | What it does                             |
| --------- | ------------------------- | ---------------------------------------- |
| `roots`   | the code folders you have | Folders searched for repos and worktrees |
| `depth`   | `3`                       | Levels below each root to search, 1 to 6 |
| `folders` | `[]`                      | Folders listed as they are, git or not   |
| `agent`   | `["claude"]`              | What Cmd+Enter starts                    |
| `zoxide`  | `"auto"`                  | `"off"` never runs zoxide                |

A bad value, or a root it can't read, shows as a red line in the popup.

## How it compares

- [herdr-app-navigator](https://github.com/alizdavoodi/herdr-app-navigator) lists spaces, agents and zoxide's folders, so it needs zoxide on each machine.
- [project-finder](https://github.com/mike-bronner/herdr-plugin-project-finder) lists repos under one root, ticking the open ones. Enter also closes the projects you untick.
- [Sesh for Herdr](https://github.com/fullerzz/herdr-plugin-sesh) lists spaces, sessions from a TOML file and zoxide's folders, with live previews. It needs its `herdr-sesh` program installed.
- [herdr-navigator](https://github.com/thanhdat77/herdr-navigator) searches workspaces, agents and projects, for Herdr in the terminal, not the desktop app.

Trailhead finds projects on disk with nothing else to install, and never closes anything.

<details>
<summary><strong>How it works</strong></summary>

- **Finding.** It walks each root `depth` levels down: a `.git` folder marks a repo, a `.git` file a worktree. It skips hidden folders and `node_modules`, and stops after 5,000 folders. Git's own list of each repo's worktrees adds those in hidden folders, such as `.claude/worktrees/`.
- **Last change.** The last entry in the repo's reflog, git's log of commits, checkouts and pulls.
- **Order.** Empty search: the previous project, open spaces, recent picks, the rest by last change. Typed: a fuzzy match on the name, then the path. It shows the best rows, as many as fit in the popup (5 to 20).
- **Other machines.** Through Herdr, it runs one small `sh` script on each connected machine, with a 2-second limit. Their rows show no age, and hide while the machine can't be reached.

[RECIPE.md](RECIPE.md) has the full rules.

</details>

<details>
<summary><strong>What it reads and runs</strong></summary>

- **Reads:** `trailhead.json`, the folder names under your roots, and each repo's `.git` entries, reflog and worktree `HEAD` files. Herdr lets mods read only inside your home folder.
- **Runs:** `zoxide query -ls` when zoxide is installed; `command -v` (`where` on Windows) on Cmd+Enter, to check the agent is installed; the `sh` script above on other machines.
- **Asks Herdr to:** select a space, make a space or add a tab. Never to close anything.
- **Stores:** your recent picks and the last list, in the mod's storage. It makes no network requests.

</details>

## More

- [RECIPE.md](RECIPE.md): the brief to rebuild Trailhead from scratch.
- [CHANGELOG.md](CHANGELOG.md): what changed in each version.
- [CONTRIBUTING.md](CONTRIBUTING.md): set up, run the checks, send a change.
- [SECURITY.md](SECURITY.md): report a vulnerability privately.
- [Apache License 2.0](LICENSE).
