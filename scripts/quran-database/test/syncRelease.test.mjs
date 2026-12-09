import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { syncRelease } from "../sync-release.mjs";

const execFileAsync = promisify(execFile);
const script = fileURLToPath(new URL("../sync-release.mjs", import.meta.url));
const VERSION = "2026.11.17";
const created = [];
const servers = [];

after(() => {
  for (const dir of created) rmSync(dir, { recursive: true, force: true });
  for (const server of servers) server.close();
});

function dataCheckout({ csv = true, notes = true, metaVersion = VERSION } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "sync-release-test-"));
  created.push(dir);
  for (const sub of ["data", "changes", "releases"])
    mkdirSync(join(dir, sub));
  if (csv) writeFileSync(join(dir, "changes", `${VERSION}.csv`), "x\n");
  if (notes) writeFileSync(join(dir, "releases", `${VERSION}.md`), "x\n");
  if (metaVersion)
    writeFileSync(
      join(dir, "data/al-mukhtasar.meta.json"),
      JSON.stringify({ version: metaVersion }),
    );
  return dir;
}

const mukhtasarVerse = (surah, ayah, rest = {}) => ({
  sourceId: 4,
  surah,
  ayah,
  footnote: 0,
  class: "wordChanged",
  ...rest,
});

/** A local stand-in for the contribute worker serving one release and recording the writes. */
async function fakeContribute({
  steps = [],
  verses = [],
  changelogMaxId = 120,
} = {}) {
  const requests = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      requests.push({ method: req.method, url: req.url, body: body ? JSON.parse(body) : null });
      res.setHeader("Content-Type", "application/json");
      if (req.method === "GET") {
        res.end(
          JSON.stringify({
            success: true,
            data: {
              release: { version: VERSION, status: "frozen", sourceIds: [3, 4], changelogMaxId },
              steps,
              verses,
            },
          }),
        );
        return;
      }
      res.end(JSON.stringify({ success: true, data: {} }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  servers.push(server);
  return {
    config: {
      baseUrl: `http://127.0.0.1:${server.address().port}`,
      token: "jwt",
      releaseKey: "release-key",
    },
    puts: () =>
      requests
        .filter((request) => request.method === "PUT")
        .map((request) => [request.url.split("/").pop(), request.body.status, request.body.detail]),
    requests,
  };
}

const ok = (stdout = "") => ({ status: 0, stdout, stderr: "" });
const exit = (status, stderr = "") => ({ status, stdout: "", stderr });
const missingTool = (name) => ({
  status: null,
  stdout: "",
  stderr: "",
  error: Object.assign(new Error(`spawn ${name} ENOENT`), { code: "ENOENT" }),
});
const commandRunner = (handlers) => (file, args) => {
  const key = file === process.execPath ? args[0].split("/").slice(-1)[0] : file;
  const handler = handlers[key];
  if (!handler) throw new Error(`unexpected command ${file} ${args.join(" ")}`);
  return handler(args);
};

async function sync(server, dbDir, step, overrides = {}) {
  const lines = [];
  const result = await syncRelease({
    version: VERSION,
    dbDir,
    steps: [step],
    config: server.config,
    log: (line) => lines.push(line),
    ...overrides,
  });
  return { ...result, lines, outcome: result.results[0] };
}

test("export: done when the notes, changes and a current meta exist; pending otherwise", async () => {
  const server = await fakeContribute();
  const complete = await sync(server, dataCheckout(), "export");
  assert.equal(complete.outcome.status, "done");
  assert.deepEqual(server.puts(), [["export", "done", `changes/${VERSION}.csv and releases/${VERSION}.md exist`]]);

  const noNotes = await sync(server, dataCheckout({ notes: false }), "export", { dryRun: true });
  assert.equal(noNotes.outcome.status, "pending");
  assert.match(noNotes.outcome.detail, new RegExp(`releases/${VERSION}.md`));

  const oldMeta = await sync(server, dataCheckout({ metaVersion: "2026.11.16" }), "export", { dryRun: true });
  assert.equal(oldMeta.outcome.status, "pending");
  assert.match(oldMeta.outcome.detail, /2026\.11\.16/);

  const noMeta = await sync(server, dataCheckout({ metaVersion: null }), "export", { dryRun: true });
  assert.equal(noMeta.outcome.status, "pending");
});

test("dbApply: done from the record and the export; otherwise cannot verify and nothing is written", async () => {
  const server = await fakeContribute();
  const derived = await sync(server, dataCheckout(), "dbApply");
  assert.equal(derived.outcome.status, "done");
  assert.deepEqual(server.puts().map(([step, status]) => [step, status]), [["dbApply", "done"]]);

  const noExport = await fakeContribute();
  const unverified = await sync(noExport, dataCheckout({ csv: false }), "dbApply");
  assert.equal(unverified.outcome.status, null);
  assert.match(unverified.lines[0], /cannot verify/);
  assert.deepEqual(noExport.puts(), []);

  const noCut = await fakeContribute({ changelogMaxId: null });
  const withoutCut = await sync(noCut, dataCheckout(), "dbApply");
  assert.match(withoutCut.lines[0], /cannot verify/);
  assert.deepEqual(noCut.puts(), []);
});

test("verify: runs the data checkout's own verify; done, failed with detail, not checked without an export", async () => {
  const seen = [];
  const verifyRepo = async (dir) => {
    seen.push(dir);
    return { slugs: ["al-mukhtasar"], problems: [] };
  };
  const server = await fakeContribute();
  const dir = dataCheckout();
  const pass = await sync(server, dir, "verify", { verifyRepo });
  assert.equal(pass.outcome.status, "done");
  assert.deepEqual(seen, [dir]);

  const failing = await fakeContribute();
  const bad = await sync(failing, dataCheckout(), "verify", {
    verifyRepo: async () => ({ slugs: ["al-mukhtasar"], problems: ["sha256 differs", "second"] }),
  });
  assert.equal(bad.outcome.status, "failed");
  assert.equal(bad.failed, true);
  assert.deepEqual(failing.puts(), [["verify", "failed", "2 problems: sha256 differs"]]);

  const idle = await fakeContribute();
  const skipped = await sync(idle, dataCheckout({ csv: false }), "verify", {
    verifyRepo: async () => assert.fail("verify must not run without an export"),
  });
  assert.match(skipped.lines[0], /not checked/);
  assert.deepEqual(idle.puts(), []);

  const broken = await fakeContribute();
  const crashed = await sync(broken, dataCheckout(), "verify", {
    verifyRepo: async () => {
      throw new Error("converter missing");
    },
  });
  assert.match(crashed.lines[0], /cannot verify/);
  assert.deepEqual(broken.puts(), []);
});

test("tag: done only when it exists locally and on origin", async () => {
  const dir = dataCheckout();
  const gitRunner = ({ local, remote }) =>
    commandRunner({
      git: (args) => (args.includes("rev-parse") ? local : remote),
    });
  const remoteHit = ok(`abc123\trefs/tags/v${VERSION}\n`);

  const server = await fakeContribute();
  const pass = await sync(server, dir, "tag", { run: gitRunner({ local: ok("abc123\n"), remote: remoteHit }) });
  assert.equal(pass.outcome.status, "done");
  assert.deepEqual(server.puts().map(([step, status]) => [step, status]), [["tag", "done"]]);

  const noLocal = await sync(await fakeContribute(), dir, "tag", { dryRun: true, run: gitRunner({ local: exit(1), remote: remoteHit }) });
  assert.equal(noLocal.outcome.status, "pending");
  assert.match(noLocal.outcome.detail, /locally/);

  const unpushed = await sync(await fakeContribute(), dir, "tag", { dryRun: true, run: gitRunner({ local: ok("abc\n"), remote: ok("") }) });
  assert.equal(unpushed.outcome.status, "pending");
  assert.match(unpushed.outcome.detail, /not on origin/);

  const offline = await fakeContribute();
  const unverified = await sync(offline, dir, "tag", { run: gitRunner({ local: ok("abc\n"), remote: exit(128, "fatal: unable to access") }) });
  assert.match(unverified.lines[0], /cannot verify/);
  assert.deepEqual(offline.puts(), []);
});

test("githubRelease: done with the zip asset; pending without it or the release; cannot verify without gh", async () => {
  const dir = dataCheckout();
  const ghRunner = (result) => commandRunner({ gh: () => result });
  const assets = (...names) => ok(JSON.stringify({ assets: names.map((name) => ({ name })) }));

  let called;
  const server = await fakeContribute();
  const pass = await sync(server, dir, "githubRelease", {
    run: (file, args) => {
      called = [file, ...args];
      return assets(`quran-database-${VERSION}.zip`);
    },
  });
  assert.equal(pass.outcome.status, "done");
  assert.deepEqual(called, ["gh", "release", "view", `v${VERSION}`, "--repo", "quran-th/quran-database", "--json", "assets"]);
  assert.deepEqual(server.puts().map(([step, status]) => [step, status]), [["githubRelease", "done"]]);

  const noZip = await sync(await fakeContribute(), dir, "githubRelease", { dryRun: true, run: ghRunner(assets("other.zip")) });
  assert.equal(noZip.outcome.status, "pending");
  assert.match(noZip.outcome.detail, /no quran-database-2026\.11\.17\.zip/);

  const noRelease = await sync(await fakeContribute(), dir, "githubRelease", { dryRun: true, run: ghRunner(exit(1, "release not found")) });
  assert.equal(noRelease.outcome.status, "pending");

  const noGh = await fakeContribute();
  const unverified = await sync(noGh, dir, "githubRelease", { run: ghRunner(missingTool("gh")) });
  assert.match(unverified.lines[0], /gh is not installed/);
  assert.deepEqual(noGh.puts(), []);

  const unauthenticated = await fakeContribute();
  const authFailure = await sync(unauthenticated, dir, "githubRelease", { run: ghRunner(exit(4, "gh auth login")) });
  assert.match(authFailure.lines[0], /cannot verify/);
  assert.deepEqual(unauthenticated.puts(), []);
});

test("audioRegen: no changed verses is skipped without running anything", async () => {
  const server = await fakeContribute({
    verses: [mukhtasarVerse(112, 1, { footnote: 2 }), mukhtasarVerse(112, 2, { sourceId: 3 }), mukhtasarVerse(112, 3, { class: "rowRemoved" })],
  });
  const result = await sync(server, dataCheckout(), "audioRegen", {
    run: () => assert.fail("nothing should run for an empty verse list"),
  });
  assert.equal(result.outcome.status, "skipped");
  assert.deepEqual(server.puts(), [["audioRegen", "skipped", "no changed verses"]]);
});

test("audioRegen: stale clips are pending with the surahs; none stale and verify ok is done", async () => {
  const verses = [mukhtasarVerse(112, 4), mukhtasarVerse(2, 255), mukhtasarVerse(2, 256)];
  const dry = (count) => (args) => {
    assert.deepEqual(args.slice(1, 3), ["--provider", "elevenlabs"]);
    assert.equal(args[args.indexOf("--ayahs") + 1], "2:255,2:256,112:4");
    assert.ok(args.includes("--dry-run"));
    return ok(`surah 2: 286 ayahs\ntotal: 100 chars; to generate: ${count} clips, 40 chars\n`);
  };

  const stale = await fakeContribute({ verses });
  const pending = await sync(stale, dataCheckout(), "audioRegen", {
    run: commandRunner({
      "generate.mjs": dry(3),
      "verify.mjs": () => assert.fail("verify must not run while clips are stale"),
    }),
  });
  assert.equal(pending.outcome.status, "pending");
  assert.deepEqual(stale.puts(), [["audioRegen", "pending", "3 clips stale in surahs 2,112"]]);

  let verifyArgs;
  const current = await fakeContribute({ verses });
  const pass = await sync(current, dataCheckout(), "audioRegen", {
    run: commandRunner({
      "generate.mjs": dry(0),
      "verify.mjs": (args) => {
        verifyArgs = args;
        return ok("2 surahs checked, 0 failed\n");
      },
    }),
  });
  assert.equal(pass.outcome.status, "done");
  assert.deepEqual(verifyArgs.slice(1), ["--surahs", "2,112"]);
  assert.equal(current.puts()[0][1], "done");

  const broken = await fakeContribute({ verses });
  const fail = await sync(broken, dataCheckout(), "audioRegen", {
    run: commandRunner({
      "generate.mjs": dry(0),
      "verify.mjs": () => ({ status: 1, stdout: "112: FAIL ayah starts off their lead-in: 4\n1 surahs checked, 1 failed\n", stderr: "" }),
    }),
  });
  assert.equal(fail.outcome.status, "failed");
  assert.equal(fail.failed, true);
  assert.match(broken.puts()[0][2], /lead-in/);

  const noSnapshot = await fakeContribute({ verses });
  const unverified = await sync(noSnapshot, dataCheckout(), "audioRegen", {
    run: commandRunner({ "generate.mjs": () => exit(1, "ENOENT: no such file mukhtasar-th-snapshot.json") }),
  });
  assert.match(unverified.lines[0], /cannot verify/);
  assert.deepEqual(noSnapshot.puts(), []);
});

test("an unchanged step is not written; a downgrade is printed and written", async () => {
  const unchanged = await fakeContribute({ steps: [{ step: "export", status: "done", detail: "5 verses" }] });
  const same = await sync(unchanged, dataCheckout(), "export");
  assert.match(same.lines[0], /export: done -> done .*\[unchanged\]/);
  assert.deepEqual(unchanged.puts(), []);

  const pendingSame = await fakeContribute({
    steps: [{ step: "tag", status: "pending", detail: `tag v${VERSION} does not exist locally` }],
  });
  await sync(pendingSame, dataCheckout(), "tag", { run: commandRunner({ git: () => exit(1) }) });
  assert.deepEqual(pendingSame.puts(), []);

  const regressed = await fakeContribute({ steps: [{ step: "export", status: "done", detail: null }] });
  const down = await sync(regressed, dataCheckout({ notes: false }), "export");
  assert.match(down.lines[0], /export: done -> pending .*DOWNGRADE/);
  assert.equal(regressed.puts()[0][1], "pending");
});

test("dry run prints the plan and writes nothing", async () => {
  const server = await fakeContribute();
  const result = await sync(server, dataCheckout(), "export", { dryRun: true });
  assert.equal(result.outcome.status, "done");
  assert.match(result.lines[0], /export: pending -> done .*\[dry run\]/);
  assert.deepEqual(server.puts(), []);
  assert.deepEqual(
    server.requests.map((request) => request.method),
    ["GET"],
  );
});

test("exit status: failed only for a failed step, not for pending or cannot verify", async () => {
  const server = await fakeContribute();
  const result = await syncRelease({
    version: VERSION,
    dbDir: dataCheckout({ notes: false }),
    steps: ["export", "tag", "githubRelease"],
    config: server.config,
    dryRun: true,
    log: () => {},
    run: commandRunner({ git: () => exit(1), gh: () => missingTool("gh") }),
  });
  assert.equal(result.failed, false);
});

test("the CLI refuses an unknown step and a missing version without touching the network", async () => {
  const run = (...args) =>
    execFileAsync(process.execPath, [script, ...args], {
      env: { PATH: process.env.PATH },
    }).then(
      () => ({ status: 0 }),
      (error) => ({ status: error.code, stderr: error.stderr }),
    );
  assert.equal((await run()).status, 1);
  const unknown = await run(VERSION, "--steps", "export,bogus", "--dry-run");
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /unknown steps: bogus/);
});
