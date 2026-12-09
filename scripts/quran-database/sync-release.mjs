// Derives each release step's status from the real state (data checkout, git, gh, audio clips) and
// writes the ones that changed to the release index. See README.md, "Release index".
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { API_ROOT, resolveDatabaseDir } from "./lib/database.mjs";
import { compareVersions, parseVersion } from "./lib/export.mjs";
import {
  getRelease,
  putStep,
  releaseIndexConfig,
} from "./lib/releaseIndex.mjs";
import { audioAyahsFromVerses } from "../translation-audio/release.mjs";
import { verifyRepository } from "./verify.mjs";

export const STEPS = [
  "dbApply",
  "export",
  "verify",
  "tag",
  "githubRelease",
  "audioRegen",
];
const GITHUB_REPO = "quran-th/quran-database";
const AUDIO_DIR = join(API_ROOT, "scripts/translation-audio");
const NETWORK_TIMEOUT_MS = 60_000;
const AUDIO_VERIFY_TIMEOUT_MS = 30 * 60_000;

const done = (detail) => ({ status: "done", detail });
const pending = (detail) => ({ status: "pending", detail });
const failed = (detail) => ({ status: "failed", detail });
const skipped = (detail) => ({ status: "skipped", detail });
const cannotVerify = (reason) => ({ unverified: reason });

/** Runs a command without a shell. `error` is set when it could not start (e.g. the tool is missing). */
export function defaultRun(file, args, { timeout = NETWORK_TIMEOUT_MS } = {}) {
  const result = spawnSync(file, args, {
    encoding: "utf8",
    timeout,
    maxBuffer: 1 << 28,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    error: result.error,
  };
}

const firstLine = (text) =>
  (text ?? "").trim().split("\n").find(Boolean) ?? "no output";

function readMetaVersions(dbDir) {
  const dataDir = join(dbDir, "data");
  const names = existsSync(dataDir)
    ? readdirSync(dataDir).filter((name) => name.endsWith(".meta.json"))
    : [];
  return names.map((name) => {
    try {
      const { version } = JSON.parse(readFileSync(join(dataDir, name), "utf8"));
      return { name, version: parseVersion(version) ? version : null };
    } catch {
      return { name, version: null };
    }
  });
}

function checkExport({ version, dbDir }) {
  const missing = [];
  if (!existsSync(join(dbDir, "changes", `${version}.csv`)))
    missing.push(`changes/${version}.csv`);
  if (!existsSync(join(dbDir, "releases", `${version}.md`)))
    missing.push(`releases/${version}.md`);
  const metas = readMetaVersions(dbDir);
  if (metas.length === 0) missing.push("data/<slug>.meta.json");
  for (const meta of metas)
    if (!meta.version || compareVersions(meta.version, version) < 0)
      missing.push(
        `data/${meta.name} at ${meta.version ?? "an unreadable version"}`,
      );
  return missing.length
    ? pending(`missing or old: ${missing.join(", ")}`)
    : done(`changes/${version}.csv and releases/${version}.md exist`);
}

function checkDbApply({ release, exportCheck }) {
  if (release.changelogMaxId == null)
    return cannotVerify("the release record has no changelogMaxId");
  if (exportCheck.status !== "done")
    return cannotVerify(
      "production D1 cannot be queried without INTERNAL_KEY and the data checkout has no export for this release",
    );
  return done(
    `release record cut at changelog ${release.changelogMaxId}; the export exists`,
  );
}

async function checkVerify({ dbDir, exportCheck, verifyRepo }) {
  if (exportCheck.status !== "done") return { notChecked: "export is not done" };
  try {
    const { slugs, problems } = await verifyRepo(dbDir);
    return problems.length
      ? failed(`${problems.length} problems: ${problems[0]}`)
      : done(`ok: ${slugs.join(", ")}`);
  } catch (error) {
    return cannotVerify(`verify could not run: ${error.message}`);
  }
}

function checkTag({ version, dbDir, run }) {
  const ref = `refs/tags/v${version}`;
  const local = run("git", ["-C", dbDir, "rev-parse", "-q", "--verify", ref]);
  if (local.error) return cannotVerify(`git could not run: ${local.error.message}`);
  if (local.status === 1) return pending(`tag v${version} does not exist locally`);
  if (local.status !== 0)
    return cannotVerify(`git rev-parse failed: ${firstLine(local.stderr)}`);
  const remote = run("git", ["-C", dbDir, "ls-remote", "--tags", "origin", `v${version}`]);
  if (remote.error) return cannotVerify(`git could not run: ${remote.error.message}`);
  if (remote.status !== 0)
    return cannotVerify(`git ls-remote failed: ${firstLine(remote.stderr)}`);
  const pushed = remote.stdout
    .split("\n")
    .some((line) => line.trim().split(/\s+/)[1]?.startsWith(ref));
  return pushed
    ? done(`tag v${version} exists locally and on origin`)
    : pending(`tag v${version} exists locally but is not on origin`);
}

function checkGithubRelease({ version, run }) {
  const result = run("gh", [
    "release",
    "view",
    `v${version}`,
    "--repo",
    GITHUB_REPO,
    "--json",
    "assets",
  ]);
  if (result.error) {
    return cannotVerify(
      result.error.code === "ENOENT"
        ? "gh is not installed"
        : `gh could not run: ${result.error.message}`,
    );
  }
  if (result.status !== 0) {
    return /release not found/i.test(result.stderr)
      ? pending(`GitHub release v${version} does not exist`)
      : cannotVerify(`gh release view failed: ${firstLine(result.stderr)}`);
  }
  let assets;
  try {
    assets = JSON.parse(result.stdout).assets;
  } catch {
    return cannotVerify("gh release view returned unreadable output");
  }
  const zip = `quran-database-${version}.zip`;
  return (assets ?? []).some((asset) => asset.name === zip)
    ? done(`GitHub release v${version} has ${zip}`)
    : pending(`GitHub release v${version} has no ${zip} asset`);
}

function checkAudioRegen({ verses, audioSet, api, run }) {
  const ayahs = audioAyahsFromVerses(verses);
  if (!ayahs.length) return skipped("no changed verses");
  const surahs = [...new Set(ayahs.map((ayah) => ayah.surah))];
  const surahList = surahs.join(",");
  const dry = run(process.execPath, [
    join(AUDIO_DIR, "generate.mjs"),
    "--provider",
    "elevenlabs",
    "--set",
    audioSet,
    "--ayahs",
    ayahs.map((ayah) => `${ayah.surah}:${ayah.ayah}`).join(","),
    "--dry-run",
  ]);
  if (dry.error || dry.status !== 0)
    return cannotVerify(
      `generate.mjs dry run failed: ${dry.error?.message ?? firstLine(dry.stderr)}`,
    );
  const match = /to generate: (\d+) clips/.exec(dry.stdout);
  if (!match)
    return cannotVerify("generate.mjs dry run printed no clip count");
  const stale = Number(match[1]);
  if (stale > 0) return pending(`${stale} clips stale in surahs ${surahList}`);
  const check = run(
    process.execPath,
    [
      join(AUDIO_DIR, "verify.mjs"),
      "--surahs",
      surahList,
      ...(api ? ["--api", api] : []),
    ],
    { timeout: AUDIO_VERIFY_TIMEOUT_MS },
  );
  if (check.error)
    return cannotVerify(`audio verify could not run: ${check.error.message}`);
  const output = `${check.stdout}\n${check.stderr}`;
  if (check.status === 0)
    return done(`0 stale clips; audio verify ok for surahs ${surahList}`);
  if (/ENOENT|ECONNREFUSED|ENOTFOUND|fetch failed/.test(output))
    return cannotVerify(`audio verify could not run: ${firstLine(check.stderr || check.stdout)}`);
  const lines = check.stdout.trim().split("\n").filter(Boolean);
  const problem = lines.find((line) => /FAIL/.test(line)) ?? lines.at(-1);
  return failed(`audio verify failed for surahs ${surahList}: ${problem}`.slice(0, 500));
}

const sameState = (existing, next) =>
  existing?.status === next.status &&
  (next.status === "done" ||
    next.status === "skipped" ||
    (existing.detail ?? "") === (next.detail ?? ""));

/**
 * Checks the selected steps and writes the changed ones. Returns the per-step outcome and whether any
 * step is `failed`. Everything external is injectable: `run` (git, gh, node), `verifyRepo`, `fetchImpl`.
 */
export async function syncRelease({
  version,
  dbDir,
  steps = STEPS.filter((step) => step !== "audioRegen"),
  dryRun = false,
  audioSet = "v1",
  api = "",
  config = releaseIndexConfig(),
  fetchImpl = fetch,
  run = defaultRun,
  verifyRepo = verifyRepository,
  log = console.log,
}) {
  const options = { config, fetchImpl };
  const { release, steps: existingSteps, verses } = await getRelease(
    version,
    options,
  );
  const existing = new Map(existingSteps.map((step) => [step.step, step]));
  const exportCheck = checkExport({ version, dbDir });
  const results = [];
  let writeErrors = 0;

  for (const step of steps) {
    let outcome;
    if (step === "dbApply") outcome = checkDbApply({ release, exportCheck });
    else if (step === "export") outcome = exportCheck;
    else if (step === "verify")
      outcome = await checkVerify({ dbDir, exportCheck, verifyRepo });
    else if (step === "tag") outcome = checkTag({ version, dbDir, run });
    else if (step === "githubRelease") outcome = checkGithubRelease({ version, run });
    else outcome = checkAudioRegen({ verses, audioSet, api, run });

    const old = existing.get(step)?.status ?? "pending";
    if (outcome.unverified || outcome.notChecked) {
      const reason = outcome.unverified ?? outcome.notChecked;
      log(
        `${step}: ${old} (${outcome.unverified ? "cannot verify" : "not checked"}: ${reason}; nothing written)`,
      );
      results.push({ step, old, status: null, written: false, reason });
      continue;
    }
    const changed = !sameState(existing.get(step), outcome);
    const downgrade = old === "done" && outcome.status !== "done";
    const label = `${step}: ${old} -> ${outcome.status}${outcome.detail ? ` (${outcome.detail})` : ""}`;
    let written = false;
    if (!changed) log(`${label} [unchanged]`);
    else if (dryRun) log(`${label} [dry run${downgrade ? ", DOWNGRADE" : ""}]`);
    else {
      try {
        await putStep(version, step, outcome.status, outcome.detail, options);
        written = true;
        log(`${label} [written${downgrade ? ", DOWNGRADE" : ""}]`);
      } catch (error) {
        writeErrors++;
        log(`${label} [write failed: ${error.message}]`);
      }
    }
    results.push({ step, old, ...outcome, written });
  }
  return {
    results,
    failed: results.some((result) => result.status === "failed"),
    writeErrors,
  };
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const USAGE = `usage: node scripts/quran-database/sync-release.mjs <version> [--db DIR] [--dry-run] [--steps ${STEPS.join(",")}] [--audio] [--audio-set v1]`;
  const fail = (message) => {
    console.error(message);
    process.exit(1);
  };
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        db: { type: "string" },
        "dry-run": { type: "boolean", default: false },
        steps: { type: "string" },
        audio: { type: "boolean", default: false },
        "audio-set": { type: "string", default: "v1" },
      },
    });
  } catch (error) {
    fail(`${error.message}\n${USAGE}`);
  }
  const { values, positionals } = parsed;
  const [version] = positionals;
  if (positionals.length !== 1 || !parseVersion(version)) fail(USAGE);
  let steps = values.steps
    ? values.steps.split(",").map((step) => step.trim())
    : STEPS.filter((step) => step !== "audioRegen" || values.audio);
  const unknown = steps.filter((step) => !STEPS.includes(step));
  if (unknown.length) fail(`unknown steps: ${unknown.join(", ")}\n${USAGE}`);
  if (steps.includes("audioRegen") && !values.audio) {
    console.warn("audioRegen needs --audio (the local text snapshot); skipping it");
    steps = steps.filter((step) => step !== "audioRegen");
  }
  const config = releaseIndexConfig();
  if (!values["dry-run"] && !config.releaseKey)
    fail("sync-release writes with RELEASE_KEY; set it, or pass --dry-run");
  if (!config.token) fail("sync-release reads the release with CONTRIBUTE_TOKEN; set it");
  let dbDir;
  try {
    dbDir = resolveDatabaseDir(values.db);
  } catch (error) {
    fail(error.message);
  }
  try {
    const { failed: anyFailed, writeErrors } = await syncRelease({
      version,
      dbDir,
      steps,
      dryRun: values["dry-run"],
      audioSet: values["audio-set"],
      api: process.env.API_URL ?? "",
      config,
    });
    process.exit(anyFailed ? 1 : writeErrors ? 2 : 0);
  } catch (error) {
    fail(error.message);
  }
}
