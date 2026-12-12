import { test } from "node:test";
import assert from "node:assert/strict";
import {
  openSpaces,
  spaceFor,
  buildRows,
  onListedMachines,
  preparer,
  pathRows,
  statusText,
  taskOf,
  taskText,
  agentsBySpace,
} from "../mods/trailhead/spaces.js";
import { makePaths } from "../mods/trailhead/paths.js";
import { projectKey } from "../mods/trailhead/keys.js";
import { ordered } from "../mods/trailhead/match.js";

const space = (id, folder, extra = {}) => ({
  id,
  name: id,
  folder,
  machine: null,
  active: false,
  status: null,
  tabs: [{ id: `${id}-t`, active: true }],
  ...extra,
});
const project = (path, extra = {}) => ({ path, kind: "repo", name: path.split("/").pop(), ...extra });
const prepare = (p) => ({ ...p, key: projectKey(p.machine, p.path), label: p.name, lname: p.name, lpath: p.path });
const here = [{ name: null, layout: "ready" }];
const rowsOf = (spaces, projects, machines = here, panes = []) =>
  buildRows(openSpaces(spaces, panes), projects.map(prepare), {
    machines,
    touched: new Map(),
    sep: "/",
    prepare,
  });

test("two spaces in one folder, or with no folder, are different rows", () => {
  const rows = rowsOf([space("s1", "/h/app"), space("s2", "/h/app"), space("s3", ""), space("s4", "")], []);
  assert.equal(new Set(rows.map((r) => r.key)).size, 4);
  assert.deepEqual(
    rows.map((r) => r.pkey),
    ["/h/app", "/h/app", null, null],
  );
});

test("jump back between two spaces of one project", () => {
  // In s1, you pick s2; Trailhead opened again in s2 offers s1 first and s2 last.
  const rows = rowsOf([space("s1", "/h/app"), space("s2", "/h/app"), space("other", "/h/other")], []);
  const [s1, s2] = rows;
  const recent = [s2.key, "/h/app", s1.key, "/h/app"];
  const names = ordered(rows, recent, s2.key).map((r) => r.name);
  assert.deepEqual(names, ["s1", "other", "s2"]);
});

test("a pick of the current project doesn't make its other space the previous one", () => {
  // In a, you pick s1; opened again in s1, a comes first, not s1's sibling s2.
  const rows = rowsOf([space("a", "/h/a"), space("s1", "/h/app"), space("s2", "/h/app")], []);
  const [a, s1] = rows;
  const recent = [s1.key, "/h/app", a.key, "/h/a"];
  assert.equal(ordered(rows, recent, s1.key)[0].name, "a");
});

test("a project picked before its space opened is still the previous one", () => {
  const rows = rowsOf([space("c", "/h/c"), space("b", "/h/b")], []);
  const [c] = rows;
  // b was picked as a project (its folder's key), then c was reached from the sidebar.
  assert.equal(ordered(rows, [c.key, "/h/b"], c.key)[0].name, "b");
});

test("projects with an open space show as that space; the rest as projects", () => {
  const panes = [{ tab: "s1-t", cwd: "/h/app/src", focused: true }];
  const rows = rowsOf([space("s1", "")], [project("/h/app"), project("/h/web")], here, panes);
  assert.deepEqual(
    rows.map((r) => [r.name, r.kind, r.key]),
    [
      ["s1", "repo", "space::s1"],
      ["web", "repo", "/h/web"],
    ],
  );
});

test("a space used in another project frees the one it was made in", () => {
  // Made in tallyport, its terminal now in readout: it is readout's space, and tallyport
  // shows as its own row, which Enter opens a new space for.
  const panes = [{ tab: "readout-t", cwd: "/h/readout", focused: true }];
  const rows = rowsOf(
    [space("readout", "/h/tallyport")],
    [project("/h/readout"), project("/h/tallyport")],
    here,
    panes,
  );
  assert.deepEqual(
    rows.map((r) => [r.name, r.kind, r.pkey]),
    [
      ["readout", "repo", "/h/readout"],
      ["tallyport", "repo", "/h/tallyport"],
    ],
  );
  const open = openSpaces([space("readout", "/h/tallyport")], panes);
  assert.equal(spaceFor("/h/tallyport", open, null, "/"), undefined);
  assert.equal(spaceFor("/h/readout", open, null, "/")?.id, "readout");
});

test("a project with a terminal in another project's space still shows", () => {
  // The space "work" is in a (its shown tab); its second tab is in b. Typing b must find b.
  const tabs = [
    { id: "t1", active: true },
    { id: "t2", active: false },
  ];
  const panes = [
    { tab: "t1", cwd: "/h/a", focused: true },
    { tab: "t2", cwd: "/h/b", focused: true },
  ];
  const rows = rowsOf([space("work", "/h/a", { tabs })], [project("/h/a"), project("/h/b")], here, panes);
  assert.deepEqual(
    rows.map((r) => [r.name, r.pkey]),
    [
      ["work", "/h/a"],
      ["b", "/h/b"],
    ],
  );
  // Enter on b goes to that space, where b already is.
  assert.equal(spaceFor("/h/b", openSpaces([space("work", "/h/a", { tabs })], panes), null, "/")?.id, "work");
});

test("spaceFor finds the space made in a folder, else one with a terminal inside it", () => {
  const open = openSpaces(
    [space("s1", "/h/app"), space("s2", "", { machine: "devbox" })],
    [{ tab: "s2-t", cwd: "/srv/api/lib", focused: false }],
  );
  assert.equal(spaceFor("/h/app", open, null, "/")?.id, "s1");
  assert.equal(spaceFor("/srv/api", open, "devbox", "/")?.id, "s2");
  assert.equal(spaceFor("/srv/ap", open, "devbox", "/"), undefined);
  assert.equal(spaceFor("/srv/api", open, null, "/"), undefined);
});

test("a removed machine's projects are dropped; an unreachable one's are kept but hidden", () => {
  const projects = [project("/h/app"), project("/srv/api", { machine: "devbox" }), project("/x", { machine: "gone" })];
  const machines = [...here, { name: "devbox", layout: "unavailable" }];
  assert.deepEqual(
    onListedMachines(projects, machines).map((p) => p.path),
    ["/h/app", "/srv/api"],
  );
  assert.deepEqual(
    rowsOf([], projects, machines).map((r) => r.path),
    ["/h/app"],
  );
  const back = [...here, { name: "devbox", layout: "ready" }];
  assert.deepEqual(
    rowsOf([], projects, back).map((r) => r.path),
    ["/h/app", "/srv/api"],
  );
});

test("rows show paths with their own machine's home as ~", () => {
  const prep = preparer(makePaths("/Users/sam").short);
  const local = prep(project("/Users/sam/code/App"));
  assert.deepEqual([local.key, local.lname, local.lpath], ["/Users/sam/code/App", "app", "~/code/app"]);
  const remote = prep(project("/home/me/api", { machine: "devbox", home: "/home/me" }));
  assert.deepEqual([remote.key, remote.lpath], ["devbox:/home/me/api", "~/api"]);
  assert.equal(prep(project("/srv/x", { machine: "devbox", home: null })).lpath, "/srv/x");
});

test("a space in a worktree keeps the worktree's repo, and shows its branch", () => {
  const tree = project("/h/login", { kind: "worktree", repo: "/h/acme", branch: "fix-login" });
  const prep = preparer(makePaths("/h").short);
  const [row] = buildRows(openSpaces([space("s1", "/h/login")], []), [prep(tree)], {
    machines: here,
    touched: new Map(),
    sep: "/",
    prepare: prep,
  });
  assert.deepEqual([row.kind, row.repo, row.name, row.label], ["worktree", "/h/acme", "s1", "acme › fix-login"]);
  // A space in a repo, or in no project, keeps its own name.
  const [other] = buildRows(openSpaces([space("s2", "/h/notes")], []), [], {
    machines: here,
    touched: new Map(),
    sep: "/",
    prepare: prep,
  });
  assert.equal(other.label, "s2");
});

test("a space renamed away from its project shows as the project, with its own name after", () => {
  const prep = preparer(makePaths("/h").short);
  const rows = (spaces) =>
    buildRows(openSpaces(spaces, []), [prep(project("/h/tallyport"))], {
      machines: here,
      touched: new Map(),
      sep: "/",
      prepare: prep,
    });
  const [renamed] = rows([space("readout", "/h/tallyport")]);
  assert.deepEqual([renamed.name, renamed.label], ["readout", "tallyport (readout)"]);
  assert.ok(renamed.lname.startsWith("tallyport"));
  // Named after its project, or not named at all, it shows the project's name once.
  assert.equal(rows([space("Tallyport", "/h/tallyport")])[0].label, "Tallyport");
  assert.equal(rows([space("x", "/h/tallyport", { name: "" })])[0].label, "tallyport");
});

test("a worktree with a known branch shows and matches as its repo and branch", () => {
  const prep = preparer(makePaths("/Users/sam").short);
  const tree = { path: "/Users/sam/code/login", kind: "worktree", name: "acme-web/login" };
  const known = prep({ ...tree, repo: "/Users/sam/code/acme-web", branch: "fix-login" });
  assert.deepEqual([known.label, known.lname], ["acme-web › fix-login", "acme-web › fix-login"]);
  assert.equal(known.name, "acme-web/login");
  assert.equal(prep({ ...tree, repo: "/Users/sam/code/acme-web", branch: null }).label, "acme-web/login");
  assert.equal(prep(project("/Users/sam/code/app", { branch: "main" })).label, "app");
});

test("a typed path shows that folder first, then the projects inside it", () => {
  const paths = makePaths("/Users/sam");
  const rows = [project("/Users/sam/code/app"), project("/Users/sam/code/web"), project("/Users/sam/notes")];
  assert.deepEqual(
    pathRows(rows, "/Users/sam/Code", paths, 12).map((r) => r.path),
    ["/Users/sam/Code", "/Users/sam/code/app", "/Users/sam/code/web"],
  );
  assert.equal(pathRows(rows, "/Users/sam/Code", paths, 12)[0].kind, "typed");
  assert.equal(pathRows(rows, "/Users/sam/notes", paths, 12)[0].kind, "repo");
});

test("an open space says what its agents are doing", () => {
  const now = 1_700_000_000_000;
  const tab = (working_since) => ({ id: "t", active: true, working_since });
  assert.equal(statusText(space("s", "/h", { status: "blocked" }), now), "needs you");
  assert.equal(statusText(space("s", "/h", { status: "done" }), now), "done");
  assert.equal(statusText(space("s", "/h", { status: "idle" }), now), "");
  assert.equal(statusText(space("s", "/h"), now), "");
  assert.equal(statusText(space("s", "/h", { status: "working", tabs: [tab(now - 30_000)] }), now), "working");
  const two = [tab(now - 4 * 60_000), tab(now - 9 * 60_000), tab(null)];
  assert.equal(statusText(space("s", "/h", { status: "working", tabs: two }), now), "working 9m");
  assert.equal(statusText(space("s", "/h", { status: "working" }), now), "working");
});

const agent = (title, extra = {}) => ({
  space: "s",
  status: "idle",
  since: 0,
  title,
  app: "claude-code",
  program: { name: "Claude Code" },
  ...extra,
});

test("taskOf drops spinner frames, icon glyphs and status marks before the task", () => {
  assert.equal(taskOf(agent("⠋ Fix the login form")), "Fix the login form");
  assert.equal(taskOf(agent("✳ Fix the login form")), "Fix the login form");
  assert.equal(taskOf(agent("π > Fix the login form")), "Fix the login form");
  assert.equal(taskOf(agent("\uE0A0 Fix the login form")), "Fix the login form");
  assert.equal(taskOf(agent("  Fix   the login form ")), "Fix the login form");
});

test("taskOf is empty when the title only names the program", () => {
  assert.equal(taskOf(agent("✳ Claude Code")), "");
  assert.equal(taskOf(agent("claude-code")), "");
  assert.equal(taskOf(agent("⠋")), "");
  assert.equal(taskOf(agent("")), "");
});

test("taskText shows the task of the agent that most needs you, and how many others there are", () => {
  assert.equal(taskText([]), "");
  assert.equal(taskText([agent("Write docs")]), "Write docs");
  const agents = [
    agent("Write docs", { status: "working" }),
    agent("Fix the build", { status: "blocked" }),
    agent("Tidy up", { status: "done" }),
  ];
  assert.equal(taskText(agents), "Fix the build  +2");
});

test("taskText prefers the latest to change among equals, and skips agents with no task", () => {
  const older = agent("Older", { status: "done", since: 1 });
  const newer = agent("Newer", { status: "done", since: 2 });
  assert.equal(taskText([older, newer]), "Newer  +1");
  assert.equal(taskText([agent("Claude Code", { status: "blocked" }), older]), "Older  +1");
  assert.equal(taskText([agent("Claude Code"), agent("⠋")]), "");
});

test("agentsBySpace groups agents by their space's id", () => {
  const a = agent("A", { space: "s1" });
  const b = agent("B", { space: "s2" });
  const c = agent("C", { space: "s1" });
  const by = agentsBySpace([a, b, c]);
  assert.deepEqual(by.get("s1"), [a, c]);
  assert.deepEqual(by.get("s2"), [b]);
});
