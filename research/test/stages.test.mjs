import test, { after } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "g5-data-"));
const RESULTS_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "g5-results-"));
process.env.UNSLOP_DATA = DATA_ROOT;
process.env.UNSLOP_RESULTS = RESULTS_ROOT;

after(() => {
  fs.rmSync(DATA_ROOT, { recursive: true, force: true });
  fs.rmSync(RESULTS_ROOT, { recursive: true, force: true });
});

const util = await import("../lib/util.mjs");
const claude = await import("../lib/claude.mjs");
const collect = await import("../lib/collect.mjs");
const corpus = await import("../lib/corpus.mjs");
const analyze = await import("../7-analyze.mjs");
const validate = await import("../6-validate.mjs");
const apps1 = await import("../1-apps.mjs");
const config = await import("../config.mjs");
const { THEME_IDS, SCHEMA, SYSTEM, DESIGN_THEMES } = await import("../lib/taxonomy.mjs");
const { RULES } = await import("../lib/rules.mjs");

function resetData() {
  fs.rmSync(DATA_ROOT, { recursive: true, force: true });
  fs.mkdirSync(DATA_ROOT, { recursive: true });
}

function withTmp(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "g5-tmp-"));
  const done = () => fs.rmSync(dir, { recursive: true, force: true });
  let out;
  try {
    out = fn(dir);
  } catch (err) {
    done();
    throw err;
  }
  if (out && typeof out.then === "function") return out.finally(done);
  done();
  return out;
}

function quiet(fn) {
  const log = console.log;
  console.log = () => {};
  const restore = () => {
    console.log = log;
  };
  let out;
  try {
    out = fn();
  } catch (err) {
    restore();
    throw err;
  }
  return Promise.resolve(out).finally(restore);
}

function fastTimers(fn) {
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (f) => real(f, 0);
  const restore = () => {
    globalThis.setTimeout = real;
  };
  let out;
  try {
    out = fn();
  } catch (err) {
    restore();
    throw err;
  }
  return Promise.resolve(out).finally(restore);
}

function stubFetch(responses) {
  const real = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(url);
    const next = responses[Math.min(calls.length - 1, responses.length - 1)];
    if (next instanceof Error) throw next;
    return next;
  };
  return { calls, restore: () => (globalThis.fetch = real) };
}

const reply = (status, body, { textError } = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: () => null },
  text: async () => {
    if (textError) throw textError;
    return body;
  },
});

function runNode(script, argv, env, cwd = ROOT) {
  return spawnSync(process.execPath, [script, ...argv], { cwd, env: { ...process.env, ...env }, encoding: "utf8", timeout: 60_000 });
}

const NOW = new Date().toISOString();
const OLD = "2000-01-01T00:00:00.000Z";

function review(id, over = {}) {
  return { id, rating: 1, title: "", text: `The app keeps crashing every time number ${id}`, date: NOW, version: "1", votes: 0, ...over };
}

function writeApps(dir, list) {
  util.writeJson(path.join(dir, "apps.json"), { apps: list.map(({ platform = "apple", id, category = "news" }) => ({ platform, id, name: `App ${id}`, category, band: "head" })) });
}

function writeRaw(dir, platform, id, rows, passes) {
  util.writeJsonlGz(path.join(dir, "raw", platform, `${id}.jsonl.gz`), rows);
  util.writeJson(path.join(dir, "raw", platform, `${id}.meta.json`), {
    app: id,
    platform,
    kept: rows.length,
    passes: passes || [{ country: "us", sort: "mostrecent", seen: rows.length, inWindow: rows.length, added: rows.length }],
  });
}

function fixtureCorpus(dir, specs) {
  writeApps(dir, specs);
  for (const s of specs) {
    const rows = Array.from({ length: s.reviews }, (_, i) => review(`a${s.base + i}`, { rating: 1 + ((s.base + i) % 4), country: "us", sort: "mostrecent" }));
    writeRaw(dir, s.platform || "apple", s.id, rows);
  }
}

const readGz = (file) => util.readJsonlGz(file);
const KEY = (n, prefix = "s") => `${prefix}_${String(n).padStart(20, "0")}`;


test("getJson fails on a 200 body that is not JSON instead of returning null", async () => {
  const f = stubFetch([reply(200, "<html>slow down</html>")]);
  try {
    await fastTimers(() => assert.rejects(util.getJson("https://x.test/a", { tries: 2 })));
    assert.strictEqual(f.calls.length, 2, "retried before giving up");
  } finally {
    f.restore();
  }
});

test("getJson retries a non-JSON 200 and returns the next good body", async () => {
  const f = stubFetch([reply(200, "<html>"), reply(200, '{"ok":1}')]);
  try {
    assert.deepStrictEqual(await fastTimers(() => util.getJson("https://x.test/a", { tries: 3 })), { ok: 1 });
    assert.strictEqual(f.calls.length, 2);
  } finally {
    f.restore();
  }
});

test("getJson retries when the body read fails mid-way", async () => {
  const f = stubFetch([reply(200, "", { textError: new Error("socket hang up") }), reply(200, "[1]")]);
  try {
    assert.deepStrictEqual(await fastTimers(() => util.getJson("https://x.test/a", { tries: 3 })), [1]);
    assert.strictEqual(f.calls.length, 2);
  } finally {
    f.restore();
  }
});

test("getJson returns null for 400 and 404 and retries server errors", async () => {
  for (const status of [400, 404]) {
    const f = stubFetch([reply(status, "")]);
    try {
      assert.strictEqual(await util.getJson("https://x.test/a"), null);
      assert.strictEqual(f.calls.length, 1);
    } finally {
      f.restore();
    }
  }
  const f = stubFetch([reply(500, ""), reply(200, "{}")]);
  try {
    assert.deepStrictEqual(await fastTimers(() => util.getJson("https://x.test/a")), {});
    assert.strictEqual(f.calls.length, 2);
  } finally {
    f.restore();
  }
  const g = stubFetch([reply(503, "")]);
  try {
    await fastTimers(() => assert.rejects(util.getJson("https://x.test/a", { tries: 2 }), /503/));
  } finally {
    g.restore();
  }
});

test("a throttled first page leaves a failed pass that the next run collects again", async () => {
  resetData();
  writeApps(DATA_ROOT, [{ id: "111" }]);
  const feed = { feed: { entry: [{ id: { label: "r1" } }] } };
  let flaky = true;
  const fetchPass = async function* (app, { country, sort }) {
    const f = stubFetch([flaky && country === "gb" && sort === "mostrecent" ? reply(200, "<html>throttled</html>") : reply(200, JSON.stringify(feed))]);
    let body;
    try {
      body = await util.getJson("https://x.test/feed", { tries: 1 });
    } finally {
      f.restore();
    }
    const entries = body?.feed?.entry ?? [];
    if (!entries.length) return;
    yield entries.map((e) => review(`${country}-${sort}-${e.id.label}`));
  };
  const opts = { countries: ["us", "gb"], sorts: ["mostrecent", "mosthelpful"], fetchPass, concurrency: 1 };
  await quiet(() => collect.collectPlatform("apple", opts));
  const metaFile = path.join(DATA_ROOT, "raw", "apple", "111.meta.json");
  const first = util.readJson(metaFile);
  assert.ok(first.passes.some((p) => p.error), "the bad body is recorded as a failed pass");
  assert.ok(!corpus.completeMeta(first));
  flaky = false;
  await quiet(() => collect.collectPlatform("apple", opts));
  const second = util.readJson(metaFile);
  assert.ok(corpus.completeMeta(second));
  assert.strictEqual(second.kept, 4);
  assert.ok(second.passes.every((p) => !p.skipped));
});


function runStage(dir, script, argv = []) {
  return runNode(script, argv, { UNSLOP_DATA: dir, UNSLOP_RESULTS: path.join(dir, "results-out") });
}

function sampleKeys(dir) {
  const byId = (rows) => new Map(rows.map((r) => [r.review.id, r.key]));
  return { sample: byId(readGz(path.join(dir, "sample.jsonl.gz"))), gold: byId(readGz(path.join(dir, "gold", "sample.jsonl.gz"))) };
}

test("sample and reference keys follow the review, not its position", () => {
  withTmp((tmp) => {
    const a = path.join(tmp, "a");
    const b = path.join(tmp, "b");
    fixtureCorpus(a, [{ id: "1", base: 1000, reviews: 40 }]);
    fixtureCorpus(b, [{ id: "0", base: 2000, reviews: 40 }, { id: "1", base: 1000, reviews: 40 }]);
    for (const dir of [a, b]) {
      const r = runStage(dir, "4-sample.mjs");
      assert.strictEqual(r.status, 0, r.stderr);
    }
    const ka = sampleKeys(a);
    const kb = sampleKeys(b);
    for (const part of ["sample", "gold"]) {
      let shared = 0;
      for (const [id, key] of ka[part]) {
        if (!kb[part].has(id)) continue;
        shared++;
        assert.strictEqual(kb[part].get(id), key, `${part} key of ${id} moved`);
      }
      assert.ok(shared > 0, `${part} shares reviews`);
    }
    for (const key of [...ka.sample.values(), ...ka.gold.values()]) assert.match(key, /^(s|[gf][ap])_[0-9a-f]{20}$/);
  });
});

test("a smaller reference sample leaves no stale label batches behind", () => {
  withTmp((tmp) => {
    fixtureCorpus(tmp, [{ id: "1", base: 1000, reviews: 150 }]);
    assert.strictEqual(runStage(tmp, "4-sample.mjs").status, 0);
    assert.ok(fs.existsSync(path.join(tmp, "gold", "batch-01.json")));
    fixtureCorpus(tmp, [{ id: "1", base: 1000, reviews: 60 }]);
    assert.strictEqual(runStage(tmp, "4-sample.mjs").status, 0);
    assert.ok(fs.existsSync(path.join(tmp, "gold", "batch-00.json")));
    assert.ok(!fs.existsSync(path.join(tmp, "gold", "batch-01.json")));
  });
});

test("the sample is the same on every run", () => {
  withTmp((tmp) => {
    const out = [];
    for (const name of ["a", "b"]) {
      const dir = path.join(tmp, name);
      fixtureCorpus(dir, [{ id: "1", base: 1000, reviews: 90 }]);
      assert.strictEqual(runStage(dir, "4-sample.mjs").status, 0);
      out.push([readGz(path.join(dir, "sample.jsonl.gz")), readGz(path.join(dir, "gold", "sample.jsonl.gz"))]);
    }
    assert.deepStrictEqual(out[0], out[1]);
    assert.ok(out[0][0].length === config.SAMPLE_PER_APP);
  });
});

test("gold labels with keys from the old numbering fail loudly and name the file", () => {
  {
    resetData();
    const gold = path.join(DATA_ROOT, "gold");
    util.writeJsonlGz(path.join(gold, "sample.jsonl.gz"), [{ key: KEY(1, "ga"), set: "low", platform: "apple", review: { id: "a1" } }]);
    fs.writeFileSync(path.join(gold, "labels-00.jsonl"), JSON.stringify({ key: "ga11", english: true, complaint: true, themes: ["crash"], primary: "crash" }) + "\n");
    assert.throws(() => analyze.readGold(), (err) => /labels-00\.jsonl/.test(err.message) && /ga11/.test(err.message));
    fs.writeFileSync(path.join(gold, "labels-00.jsonl"), JSON.stringify({ key: KEY(1, "ga"), english: true, complaint: true, themes: ["crash", "bogus"], primary: "crash" }) + "\n" + JSON.stringify({ key: KEY(2, "ga"), english: true, themes: [] }) + "\n");
    const { labels } = analyze.readGold();
    assert.deepStrictEqual([...labels.keys()], [KEY(1, "ga")], "labels of reviews no longer in the sample are left out");
    assert.deepStrictEqual(labels.get(KEY(1, "ga")).themes, ["crash"]);
  }
});

test("a truncated gold label line names the file and the line", () => {
  resetData();
  const gold = path.join(DATA_ROOT, "gold");
  util.writeJsonlGz(path.join(gold, "sample.jsonl.gz"), [{ key: KEY(1, "ga"), set: "low", platform: "apple", review: { id: "a1" } }]);
  const good = JSON.stringify({ key: KEY(1, "ga"), english: true, complaint: true, themes: [], primary: "none" });
  fs.writeFileSync(path.join(gold, "labels-03.jsonl"), `${good}\n{"key": "ga`);
  assert.throws(() => analyze.readGold(), (err) => /labels-03\.jsonl/.test(err.message) && /line 2/.test(err.message));
});

test("labels saved under the old numbering are refused by the batch runner", async () => {
  await withTmp(async (tmp) => {
    const out = path.join(tmp, "labels.jsonl.gz");
    util.writeJsonlGz(out, [{ key: "s12", english: true, complaint: true, themes: [], primary: "none" }]);
    const server = batchServer();
    await assert.rejects(
      claude.runBatches({ items: [{ key: KEY(1), review: REVIEW }], effort: "low", stateFile: path.join(tmp, "state.json"), outFile: out, client: server.client }),
      /s12/,
    );
    assert.strictEqual(server.created.length, 0);
  });
});

test("--score refuses hand labels from the old numbering and reads rows with missing cells", () => {
  withTmp((tmp) => {
    const sample = [{ key: KEY(1), review: { id: "a1", platform: "apple", rating: 1, title: "", text: "t" }, platform: "apple" }];
    util.writeJsonlGz(path.join(tmp, "sample.jsonl.gz"), sample);
    const labelRow = { key: KEY(1), english: true, complaint: true, themes: ["crash"], primary: "crash", params: claude.paramsFingerprint?.("low") };
    util.writeJsonlGz(path.join(tmp, "labels.jsonl.gz"), [labelRow]);
    util.writeJsonlGz(path.join(tmp, "validation", "labels-high.jsonl.gz"), [{ ...labelRow, params: claude.paramsFingerprint?.("high") }]);
    const sheet = path.join(tmp, "validation", "human.csv");
    fs.writeFileSync(sheet, `key,store,stars,title,text,complaint,themes\ns12,apple,1,,t,y,crash\n`);
    const old = runStage(tmp, "6-validate.mjs", ["--score"]);
    assert.notStrictEqual(old.status, 0);
    assert.match(old.stderr, /s12/);
    fs.writeFileSync(sheet, `key,store,stars,title,text,complaint,themes\n${KEY(1)},apple,1,,t,y\n`);
    const ok = runStage(tmp, "6-validate.mjs", ["--score"]);
    assert.strictEqual(ok.status, 0, ok.stderr);
    const human = JSON.parse(fs.readFileSync(path.join(tmp, "results-out", "validation-human.json"), "utf8"));
    assert.strictEqual(human.humanLabelled, 1);
    assert.strictEqual(human.lowVsHuman.primary.agreement, null);
  });
});


const REVIEW = { platform: "apple", rating: 1, title: "", text: "It crashes" };

function labelText(over = {}) {
  return JSON.stringify({ english: true, complaint: true, themes: ["bug"], primary: "bug", ...over });
}

function okMessage(text = labelText()) {
  return { stop_reason: "end_turn", usage: { input_tokens: 100, output_tokens: 10 }, content: [{ type: "text", text }] };
}

const keyOf = (id) => (id.includes("-") ? id.slice(0, id.lastIndexOf("-")) : id);

function batchServer({ failKeys = new Set(), dieAfterCreate = false, dieBeforeCreate = false, goneIds = new Set() } = {}) {
  const store = new Map();
  const created = [];
  const gone = (id) => Object.assign(new Error(`404 ${id}`), { status: 404 });
  const counts = (b) => {
    const n = b.requests.length;
    return b.open > 0 ? { processing: n, succeeded: 0, errored: 0, canceled: 0, expired: 0 } : { processing: 0, succeeded: n, errored: 0, canceled: 0, expired: 0 };
  };
  const server = {
    failKeys,
    created,
    store,
    dieAfterCreate,
    dieBeforeCreate,
    goneIds,
    client: {
      messages: {
        batches: {
          create: async ({ requests }) => {
            if (server.dieBeforeCreate) throw new Error("connection refused");
            const id = `batch_${store.size + 1}`;
            store.set(id, { requests, created_at: new Date().toISOString(), open: 0 });
            created.push(requests.map((r) => keyOf(r.custom_id)));
            if (server.dieAfterCreate) throw new Error("socket hang up");
            return { id, processing_status: "in_progress" };
          },
          retrieve: async (id) => {
            if (server.goneIds.has(id)) throw gone(id);
            const b = store.get(id);
            if (b.open > 0) b.open--;
            return { id, processing_status: b.open > 0 ? "in_progress" : "ended", request_counts: counts(b) };
          },
          results: async (id) => {
            const b = store.get(id);
            if (b.open > 0) throw new Error(`${id} has not ended`);
            return (async function* () {
              for (const r of b.requests) {
                if (server.failKeys.has(keyOf(r.custom_id))) yield { custom_id: r.custom_id, result: { type: "errored" } };
                else yield { custom_id: r.custom_id, result: { type: "succeeded", message: okMessage() } };
              }
            })();
          },
          list: () =>
            (async function* () {
              for (const [id, b] of [...store].reverse()) {
                yield { id, created_at: b.created_at, processing_status: b.open > 0 ? "in_progress" : "ended", request_counts: counts(b) };
              }
            })(),
        },
      },
    },
  };
  return server;
}

const items = (n) => Array.from({ length: n }, (_, i) => ({ key: KEY(i), review: { ...REVIEW, text: `It crashes ${i}` } }));

function batchRun(tmp, server, over = {}) {
  return quiet(() => claude.runBatches({ items: items(2), effort: "low", stateFile: path.join(tmp, "state.json"), outFile: path.join(tmp, "labels.jsonl.gz"), client: server.client, ...over }));
}

test("labels made with other settings are not reused", async () => {
  await withTmp(async (tmp) => {
    const first = batchServer();
    await batchRun(tmp, first);
    assert.strictEqual(first.created.length, 1);
    const same = batchServer();
    const again = await batchRun(tmp, same);
    assert.strictEqual(same.created.length, 0, "nothing is sent again for the same settings");
    assert.strictEqual(again.labelled.size, 2);
    const other = batchServer();
    await assert.rejects(batchRun(tmp, other, { effort: "high" }), /effort|settings/);
    assert.strictEqual(other.created.length, 0);
    fs.rmSync(path.join(tmp, "state.json"));
    await assert.rejects(batchRun(tmp, other, { effort: "high" }), /labels\.jsonl\.gz/);
    assert.strictEqual(other.created.length, 0);
  });
});

test("the settings fingerprint follows the effort and the request wording", () => {
  assert.strictEqual(claude.paramsFingerprint("low"), claude.paramsFingerprint("low"));
  assert.notStrictEqual(claude.paramsFingerprint("low"), claude.paramsFingerprint("high"));
  assert.match(claude.paramsFingerprint("low"), /^[0-9a-f]{16}$/);
});

test("every saved label records the settings that made it", async () => {
  await withTmp(async (tmp) => {
    await batchRun(tmp, batchServer());
    const rows = readGz(path.join(tmp, "labels.jsonl.gz"));
    assert.strictEqual(rows.length, 2);
    for (const row of rows) assert.strictEqual(row.params, claude.paramsFingerprint("low"));
  });
});


test("--score refuses high effort labels that were made with other settings or old keys", () => {
  withTmp((tmp) => {
    const sample = [{ key: KEY(1), review: { id: "a1", platform: "apple", rating: 1, title: "", text: "t" }, platform: "apple" }];
    util.writeJsonlGz(path.join(tmp, "sample.jsonl.gz"), sample);
    const labelRow = { key: KEY(1), english: true, complaint: true, themes: ["crash"], primary: "crash" };
    util.writeJsonlGz(path.join(tmp, "labels.jsonl.gz"), [{ ...labelRow, params: claude.paramsFingerprint(config.EFFORT) }]);
    const highFile = path.join(tmp, "validation", "labels-high.jsonl.gz");
    fs.mkdirSync(path.dirname(highFile), { recursive: true });
    fs.writeFileSync(path.join(tmp, "validation", "human.csv"), `key,store,stars,title,text,complaint,themes\n${KEY(1)},apple,1,,t,y,crash\n`);
    const humanFile = path.join(tmp, "results-out", "validation-human.json");
    util.writeJsonlGz(highFile, [{ ...labelRow, params: "0123456789abcdef" }]);
    const stale = runStage(tmp, "6-validate.mjs", ["--score"]);
    assert.notStrictEqual(stale.status, 0);
    assert.match(stale.stderr, /labels-high\.jsonl\.gz/);
    assert.match(stale.stderr, /settings/);
    assert.ok(!fs.existsSync(humanFile));
    util.writeJsonlGz(highFile, [{ ...labelRow, key: "s12", params: claude.paramsFingerprint(config.VALIDATION_EFFORT) }]);
    const old = runStage(tmp, "6-validate.mjs", ["--score"]);
    assert.notStrictEqual(old.status, 0);
    assert.match(old.stderr, /s12/);
    util.writeJsonlGz(highFile, [{ ...labelRow, params: claude.paramsFingerprint(config.VALIDATION_EFFORT) }]);
    const ok = runStage(tmp, "6-validate.mjs", ["--score"]);
    assert.strictEqual(ok.status, 0, ok.stderr);
    assert.strictEqual(JSON.parse(fs.readFileSync(humanFile, "utf8")).highVsHuman.crash.n, 1);
  });
});

test("a plain 1-apps run refuses to replace an existing apps.json and --force keeps a copy", () => {
  withTmp((tmp) => {
    const file = path.join(tmp, "apps.json");
    util.writeJson(file, { apps: [{ id: "1" }], rounds: [{ round: 2 }] });
    assert.throws(() => apps1.guardAppsFile(file, false), /--force/);
    assert.deepStrictEqual(util.readJson(file).rounds, [{ round: 2 }]);
    const backup = apps1.guardAppsFile(file, true);
    assert.deepStrictEqual(util.readJson(backup), { apps: [{ id: "1" }], rounds: [{ round: 2 }] });
    assert.notStrictEqual(backup, file);
    assert.strictEqual(apps1.guardAppsFile(path.join(tmp, "none.json"), false), null);
  });
});

test("node 1-apps.mjs with an existing apps.json exits with an error and leaves the file", () => {
  withTmp((tmp) => {
    const file = path.join(tmp, "apps.json");
    util.writeJson(file, { apps: [{ id: "1" }], rounds: [{ round: 2 }] });
    const before = fs.readFileSync(file, "utf8");
    const r = runNode("1-apps.mjs", [], { UNSLOP_DATA: tmp });
    assert.notStrictEqual(r.status, 0);
    assert.match(r.stderr, /--force/);
    assert.strictEqual(fs.readFileSync(file, "utf8"), before);
  });
});


function pipelineThroughRules(dir, specs) {
  fixtureCorpus(dir, specs);
  for (const script of ["4-sample.mjs", "5-rules.mjs"]) {
    const r = runStage(dir, script);
    assert.strictEqual(r.status, 0, r.stderr);
  }
}

function writeGoldLabels(dir) {
  const rows = readGz(path.join(dir, "gold", "sample.jsonl.gz"));
  fs.writeFileSync(path.join(dir, "gold", "labels-00.jsonl"), rows.map((g) => JSON.stringify({ key: g.key, english: true, complaint: true, themes: ["crash"], primary: "crash" })).join("\n") + "\n");
}

test("analysis with no gold labels stops and leaves the published results alone", () => {
  withTmp((tmp) => {
    pipelineThroughRules(tmp, [{ id: "1", base: 1000, reviews: 40 }]);
    const results = path.join(tmp, "results-out");
    fs.mkdirSync(results);
    fs.writeFileSync(path.join(results, "summary.json"), "PUBLISHED");
    const r = runStage(tmp, "7-analyze.mjs");
    assert.notStrictEqual(r.status, 0);
    assert.match(r.stderr, /label/i);
    assert.strictEqual(fs.readFileSync(path.join(results, "summary.json"), "utf8"), "PUBLISHED");
  });
});

test("analysis refuses inputs built from a corpus that has since changed", () => {
  withTmp((tmp) => {
    pipelineThroughRules(tmp, [{ id: "1", base: 1000, reviews: 40 }]);
    writeGoldLabels(tmp);
    const results = path.join(tmp, "results-out");
    fs.mkdirSync(results);
    fs.writeFileSync(path.join(results, "summary.json"), "PUBLISHED");
    const meta = path.join(tmp, "raw", "apple", "1.meta.json");
    util.writeJson(meta, { ...util.readJson(meta), kept: 41 });
    const r = runStage(tmp, "7-analyze.mjs");
    assert.notStrictEqual(r.status, 0);
    assert.match(r.stderr, /different corpus/);
    assert.match(r.stderr, /4-sample\.mjs|5-rules\.mjs/);
    assert.strictEqual(fs.readFileSync(path.join(results, "summary.json"), "utf8"), "PUBLISHED");
  });
});

test("analysis writes the summary when labels and corpus agree", () => {
  withTmp((tmp) => {
    pipelineThroughRules(tmp, [{ id: "1", base: 1000, reviews: 40 }]);
    writeGoldLabels(tmp);
    const r = runStage(tmp, "7-analyze.mjs");
    assert.strictEqual(r.status, 0, r.stderr);
    const summary = JSON.parse(fs.readFileSync(path.join(tmp, "results-out", "summary.json"), "utf8"));
    assert.ok(summary.platforms.apple.reference.labelled > 0);
    assert.ok(fs.existsSync(path.join(tmp, "results-out", "summary.md")));
  });
});

test("the corpus fingerprint changes when an app's reviews change", () => {
  resetData();
  fixtureCorpus(DATA_ROOT, [{ id: "1", base: 1000, reviews: 10 }]);
  const a = corpus.corpusFingerprint();
  assert.strictEqual(corpus.corpusFingerprint(), a);
  fixtureCorpus(DATA_ROOT, [{ id: "1", base: 1000, reviews: 11 }]);
  assert.notStrictEqual(corpus.corpusFingerprint(), a);
});


test("the corpus fingerprint changes when an app is rebuilt with other reviews of the same count", () => {
  resetData();
  fixtureCorpus(DATA_ROOT, [{ id: "1", base: 1000, reviews: 10 }]);
  const a = corpus.corpusFingerprint();
  fixtureCorpus(DATA_ROOT, [{ id: "1", base: 2000, reviews: 10 }]);
  assert.notStrictEqual(corpus.corpusFingerprint(), a);
});

test("analysis refuses a sample made before an app was rebuilt with other reviews of the same count", () => {
  withTmp((tmp) => {
    pipelineThroughRules(tmp, [{ id: "1", base: 1000, reviews: 40 }]);
    writeGoldLabels(tmp);
    fixtureCorpus(tmp, [{ id: "1", base: 5000, reviews: 40 }]);
    const r = runStage(tmp, "7-analyze.mjs");
    assert.notStrictEqual(r.status, 0);
    assert.match(r.stderr, /different corpus/);
  });
});

test("every stage starts from a checkout path that needs URL escaping", () => {
  withTmp((tmp) => {
    const home = path.join(tmp, "sp ace#100%é", "research");
    fs.cpSync(ROOT, home, { recursive: true, filter: (src) => !["node_modules", "data", "results", "test"].includes(path.relative(ROOT, src).split(path.sep)[0]) });
    const data = path.join(tmp, "data");
    fixtureCorpus(data, [{ id: "1", base: 1000, reviews: 40 }]);
    const sample = runNode(path.join(home, "4-sample.mjs"), [], { UNSLOP_DATA: data });
    assert.strictEqual(sample.status, 0, sample.stderr);
    assert.ok(fs.existsSync(path.join(data, "sample.jsonl.gz")), "4-sample ran");
    const rules = runNode(path.join(home, "5-rules.mjs"), [], { UNSLOP_DATA: data });
    assert.strictEqual(rules.status, 0, rules.stderr);
    assert.ok(fs.existsSync(path.join(data, "rules.jsonl.gz")), "5-rules ran");
  });
});

test("no stage compares the entry point with an unescaped file URL", () => {
  const stages = fs.readdirSync(ROOT).filter((f) => /^\d-.*\.mjs$/.test(f));
  assert.strictEqual(stages.length, 8);
  for (const f of stages) assert.ok(!fs.readFileSync(path.join(ROOT, f), "utf8").includes("file://${process.argv[1]}"), f);
});

test("5-classify can be imported without any data on disk", async () => {
  resetData();
  await import("../5-classify.mjs");
});


test("a batch the server accepted but the state file never recorded is not paid for twice", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer({ dieAfterCreate: true });
    await assert.rejects(batchRun(tmp, server), /socket hang up/);
    server.dieAfterCreate = false;
    const result = await batchRun(tmp, server);
    assert.strictEqual(server.created.length, 1, "one batch for two reviews");
    assert.strictEqual(result.labelled.size, 2);
    assert.strictEqual(result.missing, 0);
  });
});

test("a batch that never reached the server is submitted on the next run", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer({ dieBeforeCreate: true });
    await assert.rejects(batchRun(tmp, server), /connection refused/);
    server.dieBeforeCreate = false;
    const result = await batchRun(tmp, server);
    assert.strictEqual(server.created.length, 1);
    assert.strictEqual(result.labelled.size, 2);
  });
});

test("a lost submission is not matched to another run's batch of the same size", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer();
    await batchRun(path.join(tmp, "low"), server);
    assert.strictEqual(server.created.length, 1);
    const high = path.join(tmp, "high");
    server.dieBeforeCreate = true;
    await assert.rejects(batchRun(high, server, { effort: "high" }), /connection refused/);
    server.dieBeforeCreate = false;
    const result = await batchRun(high, server, { effort: "high" });
    assert.strictEqual(server.created.length, 2, "the high effort run sends its own batch");
    assert.deepStrictEqual(util.readJson(path.join(high, "state.json")).batches.map((b) => b.id), ["batch_2"]);
    assert.strictEqual(result.labelled.size, 2);
  });
});

test("a running batch of the same size is waited for, judged by its ids, and not adopted when it is another run's", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer();
    await batchRun(path.join(tmp, "low"), server);
    server.store.get("batch_1").open = 3;
    const high = path.join(tmp, "high");
    server.dieBeforeCreate = true;
    await assert.rejects(batchRun(high, server, { effort: "high" }), /connection refused/);
    server.dieBeforeCreate = false;
    const result = await fastTimers(() => batchRun(high, server, { effort: "high" }));
    assert.strictEqual(server.created.length, 2);
    assert.deepStrictEqual(util.readJson(path.join(high, "state.json")).batches.map((b) => b.id), ["batch_2"]);
    assert.strictEqual(result.labelled.size, 2);
  });
});

test("a running batch the lost submission created is waited for and adopted", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer({ dieAfterCreate: true });
    await assert.rejects(batchRun(tmp, server), /socket hang up/);
    server.dieAfterCreate = false;
    server.store.get("batch_1").open = 3;
    const result = await fastTimers(() => batchRun(tmp, server));
    assert.strictEqual(server.created.length, 1);
    assert.strictEqual(result.labelled.size, 2);
  });
});

test("a finished batch of the lost submission is adopted without waiting for a newer running batch", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer({ dieAfterCreate: true });
    await assert.rejects(batchRun(tmp, server), /socket hang up/);
    server.dieAfterCreate = false;
    server.store.set("batch_2", {
      requests: [KEY(0), KEY(1)].map((k) => ({ custom_id: `${k}-ffffffffffffffff` })),
      created_at: new Date().toISOString(),
      open: 1000,
    });
    const result = await fastTimers(() => batchRun(tmp, server));
    assert.strictEqual(server.created.length, 1, "the finished batch is adopted, not submitted again");
    assert.strictEqual(result.labelled.size, 2);
    assert.strictEqual(server.store.get("batch_2").open, 1000, "the running batch of another run is not waited for");
  });
});

test("a batch of the lost submission that finishes later is adopted while an unrelated batch keeps running", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer({ dieAfterCreate: true });
    await assert.rejects(batchRun(tmp, server), /socket hang up/);
    server.dieAfterCreate = false;
    server.store.get("batch_1").open = 3;
    server.store.set("batch_2", {
      requests: [KEY(0), KEY(1)].map((k) => ({ custom_id: `${k}-ffffffffffffffff` })),
      created_at: new Date().toISOString(),
      open: 1000,
    });
    const result = await fastTimers(() => batchRun(tmp, server));
    assert.strictEqual(server.created.length, 1);
    assert.strictEqual(result.labelled.size, 2);
    assert.ok(server.store.get("batch_2").open > 900, "the unrelated batch did not hold recovery back");
  });
});

test("every request id carries the submission id and maps back to its key", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer();
    await batchRun(tmp, server);
    const state = util.readJson(path.join(tmp, "state.json"));
    assert.match(state.batches[0].submission, /^[0-9a-f]{16}$/);
    assert.deepStrictEqual(
      server.store.get("batch_1").requests.map((r) => r.custom_id),
      [KEY(0), KEY(1)].map((k) => `${k}-${state.batches[0].submission}`),
    );
    for (const r of server.store.get("batch_1").requests) assert.match(r.custom_id, /^[A-Za-z0-9_-]{1,64}$/);
  });
});

test("results whose ids do not carry the batch's submission id are ignored", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer();
    const real = server.client.messages.batches.results;
    server.client.messages.batches.results = async (id) =>
      (async function* () {
        for await (const r of await real(id)) yield { ...r, custom_id: keyOf(r.custom_id) };
        yield { custom_id: `${KEY(1)}-0000000000000000`, result: { type: "succeeded", message: okMessage() } };
      })();
    const result = await batchRun(tmp, server);
    assert.strictEqual(result.labelled.size, 0);
    assert.strictEqual(result.missing, 2);
  });
});

test("a state file from before submission ids is refused when it holds work in flight", async () => {
  await withTmp(async (tmp) => {
    const stateFile = path.join(tmp, "state.json");
    const params = claude.paramsFingerprint("low");
    const server = batchServer();
    util.writeJson(stateFile, { batches: [], params, pending: { at: new Date().toISOString(), keys: [KEY(0), KEY(1)] } });
    await assert.rejects(batchRun(tmp, server), /older|format/);
    util.writeJson(stateFile, { batches: [{ id: "batch_1", keys: [KEY(0), KEY(1)], status: "in_progress" }], params });
    await assert.rejects(batchRun(tmp, server), /older|format/);
    assert.strictEqual(server.created.length, 0);
    util.writeJson(stateFile, { batches: [{ id: "batch_1", keys: [KEY(0), KEY(1)], status: "collected", failed: 0 }], params });
    await batchRun(tmp, server, { items: items(2) });
    assert.strictEqual(server.created.length, 0, "a collected batch needs no id");
  });
});

test("changed settings are refused while a lost submission is pending", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer({ dieAfterCreate: true });
    await assert.rejects(batchRun(tmp, server), /socket hang up/);
    server.dieAfterCreate = false;
    const stateFile = path.join(tmp, "state.json");
    const before = fs.readFileSync(stateFile, "utf8");
    await assert.rejects(batchRun(tmp, server, { effort: "high" }), /effort|settings/);
    assert.strictEqual(fs.readFileSync(stateFile, "utf8"), before, "the saved settings are not replaced");
    assert.strictEqual(server.created.length, 1);
    assert.ok(!fs.existsSync(path.join(tmp, "labels.jsonl.gz")));
    const result = await batchRun(tmp, server);
    assert.strictEqual(server.created.length, 1);
    assert.strictEqual(result.labelled.size, 2);
  });
});

test("results for keys a batch was not asked about are ignored", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer();
    const real = server.client.messages.batches.results;
    server.client.messages.batches.results = async (id) =>
      (async function* () {
        yield* await real(id);
        yield { custom_id: KEY(99), result: { type: "succeeded", message: okMessage() } };
      })();
    const result = await batchRun(tmp, server);
    assert.ok(!result.labelled.has(KEY(99)));
    assert.strictEqual(result.labelled.size, 2);
  });
});


test("primary agreement with a sheet that has no primary theme is not reported as zero", () => {
  const model = { themes: ["crash"], complaint: true, primary: "crash" };
  const human = { themes: ["crash"], complaint: true };
  assert.strictEqual(validate.agreement([[model, human]]).primary.agreement, null);
  assert.strictEqual(validate.agreement([[model, { ...human, primary: "crash" }]]).primary.agreement, 1);
  assert.strictEqual(validate.agreement([[model, { ...human, primary: "bug" }]]).primary.agreement, 0);
});


test("a reply of null or with an unknown primary theme is an error, not a crash", () => {
  const msg = (text) => ({ stop_reason: "end_turn", content: [{ type: "text", text }] });
  assert.ok(claude.parseLabel(msg("null")).error);
  assert.ok(claude.parseLabel(msg("[]")).error);
  assert.ok(claude.parseLabel(msg('{"english":true,"complaint":true,"themes":"crash","primary":"crash"}')).error);
  assert.ok(claude.parseLabel(msg(labelText({ primary: "bogus" }))).error);
  assert.strictEqual(claude.parseLabel(msg(labelText({ themes: [], primary: "none", complaint: false }))).primary, "none");
});

test("a full reply that stopped early is still rejected", () => {
  const text = labelText();
  assert.ok(claude.parseLabel({ stop_reason: "max_tokens", content: [{ type: "text", text }] }).error);
  assert.ok(claude.parseLabel({ stop_reason: "refusal", content: [{ type: "text", text }] }).error);
  assert.ok(!claude.parseLabel({ stop_reason: "end_turn", content: [{ type: "text", text }] }).error);
});

test("cache reads are charged at a tenth of the input price, then halved", () => {
  const cost = claude.batchCost({ input: 1e6, cacheRead: 1e6, cacheWrite: 0, output: 0 }, { input: 4, output: 20 });
  assert.ok(Math.abs(cost - 2.2) < 1e-9, String(cost));
  assert.ok(Math.abs(claude.batchCost({ input: 0, cacheRead: 0, cacheWrite: 1e6, output: 1e6 }) - 14) < 1e-9);
});

test("a batch that no longer exists on the server is released for resubmission", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer({ goneIds: new Set(["batch_1"]) });
    const first = await batchRun(tmp, server);
    assert.strictEqual(first.missing, 2);
    server.goneIds.clear();
    const second = await batchRun(tmp, server);
    assert.strictEqual(second.labelled.size, 2);
    assert.strictEqual(server.created.length, 2);
  });
});

test("a recollected app is not counted twice against the store target", async () => {
  resetData();
  writeApps(DATA_ROOT, [{ id: "A" }, { id: "B" }]);
  writeRaw(DATA_ROOT, "apple", "A", Array.from({ length: 100 }, (_, i) => review(`aold${i}`)), [{ country: "us", sort: "mostrecent", error: "timeout" }]);
  const fetchPass = async function* (app) {
    yield Array.from({ length: 100 }, (_, i) => review(`${app.id}${i}`));
  };
  await quiet(() => collect.collectPlatform("apple", { countries: ["us"], sorts: ["mostrecent"], fetchPass, concurrency: 1, stopAt: 150 }));
  assert.ok(fs.existsSync(path.join(DATA_ROOT, "raw", "apple", "B.meta.json")), "B was collected");
  assert.ok(corpus.completeMeta(util.readJson(path.join(DATA_ROOT, "raw", "apple", "A.meta.json"))));
});

test("files are replaced whole: a failed write leaves the old text", () => {
  withTmp((tmp) => {
    const realWrite = fs.writeFileSync;
    for (const [name, write] of [
      ["json", (f) => util.writeJson(f, { fresh: true })],
      ["text", (f) => util.writeText(f, "fresh text")],
      ["gz", (f) => util.writeJsonlGz(f, [{ fresh: true }])],
    ]) {
      const file = path.join(tmp, name);
      realWrite(file, "old");
      fs.writeFileSync = (p, data, ...rest) => {
        realWrite(p, typeof data === "string" ? data.slice(0, 3) : data.subarray(0, 3), ...rest);
        throw new Error("disk full");
      };
      try {
        assert.throws(() => write(file), /disk full/);
      } finally {
        fs.writeFileSync = realWrite;
      }
      assert.strictEqual(fs.readFileSync(file, "utf8"), "old", name);
    }
  });
});

test("the file helpers round trip and read what is not there", () => {
  withTmp((tmp) => {
    const f = path.join(tmp, "a", "b.json");
    util.writeJson(f, { a: [1, 2] });
    assert.deepStrictEqual(util.readJson(f), { a: [1, 2] });
    assert.deepStrictEqual(util.readJson(path.join(tmp, "none.json"), { x: 1 }), { x: 1 });
    assert.throws(() => util.readJson(path.join(tmp, "none.json")), { code: "ENOENT" });
    const g = path.join(tmp, "rows.jsonl.gz");
    util.writeJsonlGz(g, []);
    assert.deepStrictEqual(util.readJsonlGz(g), []);
    util.writeJsonlGz(g, [{ a: 1 }, { b: "x\ny" }]);
    assert.deepStrictEqual(util.readJsonlGz(g), [{ a: 1 }, { b: "x\ny" }]);
    assert.strictEqual(zlib.gunzipSync(fs.readFileSync(g)).toString().split("\n").length, 3);
    fs.writeFileSync(path.join(tmp, "z.jsonl"), "");
    fs.writeFileSync(path.join(tmp, "a.jsonl"), "");
    fs.writeFileSync(path.join(tmp, "m.txt"), "");
    assert.deepStrictEqual([...util.listFiles(tmp, ".jsonl")].map((p) => path.basename(p)), ["a.jsonl", "z.jsonl"]);
  });
});

test("pool never runs more than the limit at once", async () => {
  let live = 0;
  let peak = 0;
  const seen = [];
  await util.pool([1, 2, 3, 4, 5, 6], 2, async (n) => {
    live++;
    peak = Math.max(peak, live);
    await Promise.resolve();
    await Promise.resolve();
    seen.push(n);
    live--;
  });
  assert.strictEqual(peak, 2);
  assert.deepStrictEqual(seen.sort(), [1, 2, 3, 4, 5, 6]);
});


test("the WINDOW_MONTHS comment sits above WINDOW_MONTHS", () => {
  const text = fs.readFileSync(path.join(ROOT, "config.mjs"), "utf8");
  assert.match(text, /\/\/ Only reviews from the last WINDOW_MONTHS[^]*?\nexport const WINDOW_MONTHS/);
  assert.ok(!/\/\/ Only reviews from the last WINDOW_MONTHS[^]*?\nexport const MAX_STARS/.test(text));
});

test("the README states the storefronts and the per-app caps the code uses", () => {
  const text = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  assert.strictEqual(config.PLAY_COUNTRIES.length, 20);
  assert.ok(!/the first ten|second ten/.test(text));
  assert.ok(text.includes(config.CAP_PER_APP.apple.toLocaleString("en-US")));
  assert.ok(text.includes(config.CAP_PER_APP.play.toLocaleString("en-US")));
});


test("collection stops reading a newest-first list once a page is outside the window", async () => {
  resetData();
  writeApps(DATA_ROOT, [{ id: "1" }]);
  const yielded = { mostrecent: 0, mosthelpful: 0 };
  const dates = { mostrecent: [NOW, OLD, OLD], mosthelpful: [OLD, NOW, OLD] };
  const fetchPass = async function* (app, { sort }) {
    for (let p = 0; p < 3; p++) {
      yielded[sort]++;
      yield [review(`${sort}${p}`, { date: dates[sort][p] })];
    }
  };
  await quiet(() => collect.collectPlatform("apple", { countries: ["us"], sorts: ["mostrecent", "mosthelpful"], fetchPass, concurrency: 1 }));
  assert.strictEqual(yielded.mostrecent, 2, "newest first: later pages are older still");
  assert.strictEqual(yielded.mosthelpful, 3, "other orders read every page");
  const meta = util.readJson(path.join(DATA_ROOT, "raw", "apple", "1.meta.json"));
  assert.strictEqual(meta.kept, 2);
});

test("a storefront with nothing in the window is skipped in its other sort order", async () => {
  resetData();
  writeApps(DATA_ROOT, [{ id: "1" }]);
  const calls = [];
  const fetchPass = async function* (app, { country, sort }) {
    calls.push(`${country}|${sort}`);
    yield [review(`${country}${sort}`, { date: country === "us" ? OLD : NOW })];
  };
  await quiet(() => collect.collectPlatform("apple", { countries: ["us", "gb"], sorts: ["mostrecent", "mosthelpful"], fetchPass, concurrency: 1 }));
  assert.ok(!calls.includes("us|mosthelpful"));
  assert.ok(calls.includes("gb|mostrecent") && calls.includes("gb|mosthelpful"));
  const meta = util.readJson(path.join(DATA_ROOT, "raw", "apple", "1.meta.json"));
  assert.strictEqual(meta.passes.find((p) => p.country === "us" && p.sort === "mosthelpful").skipped, "no reviews in the window");
  assert.strictEqual(meta.kept, 2);
});

test("a finished app is not fetched again and new storefronts are added to what it has", async () => {
  resetData();
  writeApps(DATA_ROOT, [{ id: "1" }]);
  const calls = [];
  const fetchPass = async function* (app, { country, sort }) {
    calls.push(`${country}|${sort}`);
    yield [review(`${country}${sort}`)];
  };
  const run = (countries) => quiet(() => collect.collectPlatform("apple", { countries, sorts: ["mostrecent", "mosthelpful"], fetchPass, concurrency: 1 }));
  await run(["us"]);
  assert.strictEqual(calls.length, 2);
  const metaFile = path.join(DATA_ROOT, "raw", "apple", "1.meta.json");
  const finished = fs.readFileSync(metaFile, "utf8");
  await run(["us"]);
  assert.strictEqual(calls.length, 2, "nothing left to run");
  assert.strictEqual(fs.readFileSync(metaFile, "utf8"), finished, "a finished app's files are not rewritten");
  await run(["us", "gb"]);
  assert.deepStrictEqual(calls.slice(2).sort(), ["gb|mosthelpful", "gb|mostrecent"]);
  const meta = util.readJson(path.join(DATA_ROOT, "raw", "apple", "1.meta.json"));
  assert.strictEqual(meta.kept, 4);
  assert.strictEqual(meta.passes.length, 4);
  assert.strictEqual(readGz(path.join(DATA_ROOT, "raw", "apple", "1.jsonl.gz")).length, 4);
});

test("an app at its cap is left alone even when storefronts are missing", async () => {
  resetData();
  writeApps(DATA_ROOT, [{ id: "1" }]);
  const cap = config.CAP_PER_APP.apple;
  writeRaw(DATA_ROOT, "apple", "1", Array.from({ length: cap }, (_, i) => review(`r${i}`)));
  const metaFile = path.join(DATA_ROOT, "raw", "apple", "1.meta.json");
  const before = fs.readFileSync(metaFile, "utf8");
  const calls = [];
  const fetchPass = async function* (app, pass) {
    calls.push(pass);
    yield [review(`new${calls.length}`)];
  };
  await quiet(() => collect.collectPlatform("apple", { countries: ["us", "gb"], sorts: ["mostrecent"], fetchPass, concurrency: 1 }));
  assert.strictEqual(calls.length, 0);
  assert.strictEqual(fs.readFileSync(metaFile, "utf8"), before);
});

test("one pass adds at most CAP_PER_PASS reviews and a failed pass is recorded", async () => {
  resetData();
  writeApps(DATA_ROOT, [{ id: "1" }]);
  const fetchPass = async function* (app, { sort }) {
    if (sort === "mosthelpful") throw new Error("boom");
    yield Array.from({ length: config.CAP_PER_PASS + 50 }, (_, i) => review(`r${i}`));
  };
  await quiet(() => collect.collectPlatform("apple", { countries: ["us"], sorts: ["mostrecent", "mosthelpful"], fetchPass, concurrency: 1 }));
  const meta = util.readJson(path.join(DATA_ROOT, "raw", "apple", "1.meta.json"));
  assert.strictEqual(meta.kept, config.CAP_PER_PASS);
  assert.strictEqual(meta.passes.find((p) => p.sort === "mosthelpful").error, "boom");
  assert.ok(!corpus.completeMeta(meta));
});

test("the window starts exactly WINDOW_MONTHS before now", () => {
  assert.strictEqual(collect.windowStart(new Date("2026-11-15T00:00:00Z")), "2024-11-15T00:00:00.000Z");
});

test("the rule correction is skipped near chance and the interval needs 90% finite resamples", () => {
  assert.ok(Number.isNaN(analyze.correct(0.3, 0.55, 0.55)));
  assert.ok(Number.isFinite(analyze.correct(0.3, 0.65, 0.65)));
  const xs = Array.from({ length: 100 }, (_, i) => i + 1);
  assert.deepStrictEqual(analyze.interval([...xs, NaN, NaN, NaN, NaN, NaN]), [3, 98]);
  assert.ok(analyze.interval([...xs.slice(0, 80), ...Array(20).fill(NaN)]).every(Number.isNaN));
  assert.deepStrictEqual(analyze.interval([5, 1, 3]), [1, 5]);
});

test("an app share ignores apps with fewer than 10 reviews", () => {
  const small = { n: 9, k: { crash: 9 } };
  const edge = { n: 10, k: { crash: 0 } };
  assert.strictEqual(analyze.appShare([small, edge], "crash"), 0);
  assert.ok(Number.isNaN(analyze.appShare([small], "crash")));
});

test("kappa is defined when both raters say the same thing every time", () => {
  assert.strictEqual(validate.kappa([true, true], [true, true]), 1);
  assert.strictEqual(validate.kappa([false, false], [false, false]), 1);
  assert.strictEqual(validate.kappa([], []), null);
});

test("runBatches submits only what has no label and no batch, and gives failed ones back", async () => {
  await withTmp(async (tmp) => {
    const server = batchServer({ failKeys: new Set([KEY(1)]) });
    const first = await batchRun(tmp, server, { items: items(3) });
    assert.deepStrictEqual(server.created, [[KEY(0), KEY(1), KEY(2)]]);
    assert.strictEqual(first.missing, 1);
    assert.ok(!first.labelled.has(KEY(1)));
    const state = util.readJson(path.join(tmp, "state.json"));
    assert.ok(!state.batches[0].keys.includes(KEY(1)), "the failed key is released");
    server.failKeys = new Set();
    const second = await batchRun(tmp, server, { items: items(3) });
    assert.deepStrictEqual(server.created.slice(1), [[KEY(1)]], "only the failed review is sent again");
    assert.strictEqual(second.missing, 0);
    await batchRun(tmp, server, { items: items(3) });
    assert.strictEqual(server.created.length, 2, "a complete run sends nothing");
    assert.strictEqual(readGz(path.join(tmp, "labels.jsonl.gz")).length, 3);
  });
});

test("token usage from every result is added up", async () => {
  await withTmp(async (tmp) => {
    const result = await batchRun(tmp, batchServer());
    assert.strictEqual(result.usage.input, 200);
    assert.strictEqual(result.usage.output, 20);
  });
});

test("the theme lists agree with each other", () => {
  assert.deepStrictEqual(Object.keys(RULES).sort(), THEME_IDS.filter((t) => t !== "other").sort());
  for (const t of DESIGN_THEMES) assert.ok(THEME_IDS.includes(t), t);
  assert.deepStrictEqual(SCHEMA.properties.themes.items.enum, THEME_IDS);
  assert.deepStrictEqual(SCHEMA.properties.primary.enum, [...THEME_IDS, "none"]);
  for (const t of THEME_IDS) assert.ok(SYSTEM.includes(`- ${t}: `), t);
});
