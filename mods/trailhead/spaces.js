// The open spaces and the projects, merged into the rows of the list. Knows nothing about
// Herdr (main.js passes in what Herdr reports), so tests can run it under node.

import { projectKey, spaceKey } from "./keys.js";
import { makePaths } from "./paths.js";
import { age } from "./match.js";

/**
 * The parts of a space, a terminal and a machine that Trailhead uses (Herdr's SpaceInfo,
 * PaneInfo and machines() entries have more).
 * @typedef {{ id: string, name: string, folder: string, machine: string | null, active: boolean,
 *   status: "working" | "blocked" | "done" | "idle" | null, tabs: { id: string, active: boolean, working_since?: number | null }[] }} Space
 * @typedef {{ tab: string, cwd: string | null, focused: boolean }} Pane
 * @typedef {{ name: string | null, layout: string }} Machine
 * @typedef {{ space: Space, folders: string[] }} OpenSpace
 * @typedef {import("./kept.js").Project} Project
 * @typedef {{ kind: "typed", name: string, path: string, touched: null }} TypedRow a typed folder
 */

/**
 * Whether a row is the folder a typed path names, rather than a project or a space.
 * @template {{ kind: string }} R
 * @param {R | TypedRow} r
 * @returns {r is TypedRow}
 */
export const isTyped = (r) => r.kind === "typed";

/**
 * Each open space with its folders: where it is now first (its shown tab's focused terminal,
 * else its first), then its other terminals' folders. Where it was made counts only while no
 * terminal reports a folder: a space made in one project and used in another (its terminal
 * moved there) is in the second, and the first is free to show as its own row.
 * @param {Space[]} spaces
 * @param {Pane[]} panes
 * @returns {OpenSpace[]}
 */
export function openSpaces(spaces, panes) {
  return spaces.map((space) => {
    const shown = space.tabs.find((t) => t.active) ?? space.tabs[0];
    const tabs = new Set(space.tabs.map((t) => t.id));
    const mine = panes.filter((p) => tabs.has(p.tab) && p.cwd);
    const here = mine.filter((p) => p.tab === shown?.id);
    const now = (here.find((p) => p.focused) ?? here[0])?.cwd;
    const cwds = [now, ...mine.map((p) => p.cwd)].filter(
      /** @returns {f is string} */ (f) => typeof f === "string" && f !== "",
    );
    const folders = cwds.length > 0 ? cwds : space.folder ? [space.folder] : [];
    return { space, folders: [...new Set(folders)] };
  });
}

/**
 * What a space's agents are doing, in words, for its row: "needs you" when one waits for
 * you, "done" when one finished while you weren't looking, "working 4m" while one works
 * (since the earliest of them started; just "working" in its first minute), else "".
 * @param {Space} space
 * @param {number} now milliseconds since the epoch
 * @returns {string}
 */
export function statusText(space, now) {
  if (space.status === "blocked") return "needs you";
  if (space.status === "done") return "done";
  if (space.status !== "working") return "";
  const since = space.tabs
    .map((t) => t.working_since)
    .filter(/** @returns {n is number} */ (n) => typeof n === "number");
  const seconds = since.length > 0 ? (now - Math.min(...since)) / 1000 : 0;
  return seconds < 60 ? "working" : `working ${age(seconds)}`;
}

/**
 * The space for a folder on a machine (null: this computer): one that is in it now, else one
 * with any folder in it (see openSpaces). `sep` is this computer's separator; other machines
 * use "/".
 * @param {string} path
 * @param {OpenSpace[]} open
 * @param {string | null} machine
 * @param {string} sep
 * @returns {Space | undefined}
 */
export function spaceFor(path, open, machine, sep) {
  const mine = open.filter(({ space }) => (space.machine ?? null) === machine);
  const s = machine ? "/" : sep;
  const prefix = path.endsWith(s) ? path : `${path}${s}`;
  const inside = (/** @type {string} */ cwd) => cwd === path || cwd.startsWith(prefix);
  const now = mine.find(({ folders }) => folders.length > 0 && inside(folders[0]));
  return (now ?? mine.find(({ folders }) => folders.some(inside)))?.space;
}

/**
 * The projects worth keeping: those on this computer or on a machine Herdr still lists. A
 * machine that was removed takes its projects with it.
 * @template {Project} P
 * @param {P[]} projects
 * @param {Machine[]} machines
 * @returns {P[]}
 */
export function onListedMachines(projects, machines) {
  const listed = new Set(machines.map((m) => m.name));
  return projects.filter((p) => !p.machine || listed.has(p.machine));
}

/**
 * Every row: one per open space, then each project no space's row stands for. Projects on a machine
 * that is gone or can't be reached now are left out: they couldn't be opened.
 * `prepare` makes a row ready for matching and gives it its project key.
 * @template {Project & { key: string, label: string }} P
 * @param {OpenSpace[]} open
 * @param {P[]} projects
 * @param {{ machines: Machine[], touched: Map<string, number>, sep: string, prepare: (p: Project) => P }} how
 * @returns {(P & { space?: Space, pkey: string | null, touched: number | null })[]}
 */
export function buildRows(open, projects, { machines, touched, sep, prepare }) {
  const up = new Set(machines.filter((m) => m.layout !== "unavailable").map((m) => m.name));
  const shown = projects.filter((p) => !p.machine || up.has(p.machine));
  const kindOf = new Map(shown.map((p) => [projectKey(p.machine, p.path), p.kind]));
  // A space in a worktree belongs to the worktree's repo (for the repo filter) and shows its
  // branch, as the worktree's own row does.
  const treeOf = new Map(shown.map((p) => [projectKey(p.machine, p.path), { repo: p.repo, branch: p.branch }]));
  const homeOf = new Map(shown.filter((p) => p.machine).map((p) => [p.machine, p.home]));
  const nameOf = new Map(shown.map((p) => [projectKey(p.machine, p.path), p.name]));
  // The project a folder is in: itself, or the nearest folder above it that is a project.
  const projectAt = (/** @type {string} */ folder, /** @type {string | null} */ machine) => {
    const s = machine ? "/" : sep;
    for (let at = folder; at; at = at.slice(0, Math.max(0, at.lastIndexOf(s)))) {
      if (kindOf.has(projectKey(machine, at))) return at;
    }
    return null;
  };
  /** @type {(P & { space?: Space, pkey: string | null, touched: number | null })[]} */
  const rows = open.map(({ space, folders }) => {
    const machine = space.machine ?? null;
    // A space is in the project of the first of its folders that is in one.
    const path = folders.map((f) => projectAt(f, machine)).find((p) => p !== null) ?? folders[0] ?? "";
    const pkey = path ? projectKey(machine, path) : null;
    const kind = (pkey && kindOf.get(pkey)) || "space";
    const home = homeOf.get(machine) ?? null;
    const tree = pkey ? treeOf.get(pkey) : undefined;
    const repo = tree?.repo ?? null;
    const project = pkey ? nameOf.get(pkey) : undefined;
    const row = prepare({
      kind,
      name: space.name || project || "",
      path,
      machine,
      home,
      repo,
      branch: tree?.branch ?? null,
    });
    // A space in a project shows as that project, so typing the project's name finds it
    // first; a space renamed away from it adds its own name after: "tallyport (readout)".
    const renamed = project && row.label === row.name && row.name.toLowerCase() !== project.toLowerCase();
    const named = renamed ? `${project} (${row.name})` : row.label;
    // Keyed by its id, not its folder: two spaces can share a folder, or have none.
    return {
      ...row,
      label: named,
      lname: named.toLowerCase(),
      space,
      key: spaceKey(machine, space.id),
      pkey,
      touched: pkey ? (touched.get(pkey) ?? null) : null,
    };
  });
  // A project is left out only when a space's row stands for it. A space with a tab in
  // another project doesn't hide that one: its row still shows, and Enter goes to that space.
  const taken = new Set(rows.map((r) => r.pkey));
  for (const p of shown) {
    if (taken.has(p.key)) continue;
    rows.push({ ...p, pkey: p.key, touched: touched.get(p.key) ?? null });
  }
  return rows;
}

/**
 * What a row shows as its name: a worktree with a known branch shows its repo and that branch
 * ("acme-web › fix-login"); anything else, its name.
 * @param {Project} p
 */
export function label(p) {
  if (p.kind !== "worktree" || !p.repo || !p.branch) return p.name;
  const repo = p.repo.split(/[/\\]/).filter(Boolean).pop() ?? p.repo;
  return `${repo} › ${p.branch}`;
}

/**
 * Makes projects ready for matching: each gets its project key, its label (see `label`), and
 * its label and its path as shown (home as ~, on its own machine) in lowercase, worked out
 * once rather than per key. The label is what is matched, so a worktree's branch is too.
 * @param {(path: string) => string} short this computer's path as shown
 * @returns {<T extends Project>(p: T) => T & { key: string, label: string, lname: string, lpath: string }}
 */
export function preparer(short) {
  /** @type {Map<string, (path: string) => string>} */
  const there = new Map();
  /** @param {Project} p */
  const shown = (p) => {
    if (!p.machine) return short(p.path);
    if (!p.home) return p.path;
    let s = there.get(p.home);
    if (!s) there.set(p.home, (s = makePaths(p.home).short));
    return s(p.path);
  };
  return (p) => {
    const text = label(p);
    return {
      ...p,
      key: projectKey(p.machine, p.path),
      label: text,
      lname: text.toLowerCase(),
      lpath: shown(p).toLowerCase(),
    };
  };
}

/**
 * The rows for a typed folder path: that folder first (a "typed" row when it isn't a
 * project), then the projects inside it, at most `shown`. Letter case is ignored.
 * @template {{ path: string }} R
 * @param {R[]} rows
 * @param {string} path the typed path, with ~ expanded and no trailing separator
 * @param {{ join: (dir: string, name: string) => string, short: (path: string) => string }} paths
 * @param {number} shown
 * @returns {(R | TypedRow)[]}
 */
export function pathRows(rows, path, { join, short }, shown) {
  const lower = path.toLowerCase();
  const prefix = join(lower, "");
  const same = rows.find((r) => r.path.toLowerCase() === lower);
  const inside = rows.filter((r) => r !== same && r.path.toLowerCase().startsWith(prefix));
  /** @type {TypedRow} */
  const typed = { kind: "typed", name: short(path), path, touched: null };
  return [same ?? typed, ...inside].slice(0, shown);
}

/**
 * The parts of an agent that Trailhead uses (Herdr's AgentInfo has more).
 * @typedef {{ space: string, status: "working" | "blocked" | "done" | "idle",
 *   since: number | null, title: string, app: string | null, program: { name: string } }} Agent
 */

// Which agent's task a row shows when a space has several: the one that most needs you.
const URGENCY = { blocked: 0, done: 1, working: 2, idle: 3 };

/**
 * A word that is only decoration: agents put spinner frames, icon glyphs and status marks
 * ("✳", "π >") ahead of their task in the terminal's title.
 * @param {string} word
 */
const isMark = (word) => !/[\p{L}\p{N}]/u.test(word) || (word.length === 1 && word.charCodeAt(0) > 127);

/**
 * What an agent is working on, from its terminal's title without the leading marks; "" when
 * the title only names the program.
 * @param {Agent} agent
 * @returns {string}
 */
export function taskOf(agent) {
  // Braille (spinner frames) and the private-use areas (icon fonts) are never text.
  const words = agent.title
    .replace(/[⠀-⣿-\u{F0000}-\u{10FFFF}]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const start = words.findIndex((w) => !isMark(w));
  const task = start < 0 ? "" : words.slice(start).join(" ");
  return task === agent.app || task === agent.program.name ? "" : task;
}

/**
 * The grey text after an open space's name: the task of its agent that most needs you (the
 * latest to change among equals), and "+N" for its other agents; "" when none has a task.
 * @param {Agent[]} agents the space's agents
 * @returns {string}
 */
export function taskText(agents) {
  const byUrgency = [...agents].sort(
    (a, b) => URGENCY[a.status] - URGENCY[b.status] || (b.since ?? 0) - (a.since ?? 0),
  );
  for (const agent of byUrgency) {
    const task = taskOf(agent);
    if (task) return agents.length > 1 ? `${task}  +${agents.length - 1}` : task;
  }
  return "";
}

/**
 * Each open space's agents, by space id.
 * @param {Agent[]} agents
 * @returns {Map<string, Agent[]>}
 */
export function agentsBySpace(agents) {
  /** @type {Map<string, Agent[]>} */
  const by = new Map();
  for (const a of agents) by.set(a.space, [...(by.get(a.space) ?? []), a]);
  return by;
}
