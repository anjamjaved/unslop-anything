// Message Batches plumbing for classification and validation: build requests,
// submit in chunks, poll, and collect parsed labels. Resumable through a state
// file, so a restart never pays for the same review twice.

import fs from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { MODEL } from "../config.mjs";
import { SCHEMA, SYSTEM, userMessage, THEME_IDS } from "./taxonomy.mjs";
import { readJson, writeJson, writeJsonlGz, readJsonlGz, assertKeys, sleep, log } from "./util.mjs";

const CHUNK = 10_000;

export function requestParams(review, effort) {
  return {
    model: MODEL,
    max_tokens: 4000,
    // The instructions are identical in every request; cache them for an hour
    // because batch requests are processed over a long window.
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral", ttl: "1h" } }],
    messages: [{ role: "user", content: userMessage(review) }],
    output_config: { effort, format: { type: "json_schema", schema: SCHEMA } },
  };
}

export function paramsFingerprint(effort) {
  const probe = requestParams({ platform: "apple", rating: 1, title: "", text: "" }, effort);
  return createHash("sha1").update(JSON.stringify(probe)).digest("hex").slice(0, 16);
}

// Parse a finished message into a label, or explain why it cannot be used.
export function parseLabel(message) {
  if (message.stop_reason !== "end_turn") return { error: `stop_reason ${message.stop_reason}` };
  const text = message.content.find((b) => b.type === "text")?.text;
  if (!text) return { error: "no text block" };
  let label;
  try {
    label = JSON.parse(text);
  } catch {
    return { error: "invalid json" };
  }
  if (!label || typeof label !== "object" || !Array.isArray(label.themes)) return { error: "invalid label" };
  if (label.primary !== "none" && !THEME_IDS.includes(label.primary)) return { error: `invalid primary ${label.primary}` };
  const themes = [...new Set(label.themes)].filter((t) => THEME_IDS.includes(t));
  return { english: !!label.english, complaint: !!label.complaint, themes, primary: label.primary };
}

const requestId = (key, submission) => `${key}-${submission}`;

function splitRequestId(id) {
  const at = String(id).lastIndexOf("-");
  return at < 0 ? {} : { key: id.slice(0, at), submission: id.slice(at + 1) };
}

async function carriesSubmission(client, id, submission) {
  try {
    for await (const result of await client.messages.batches.results(id)) return splitRequestId(result.custom_id).submission === submission;
  } catch (err) {
    if (err.status !== 404) throw err;
  }
  return false;
}

async function adoptPending(client, state) {
  const since = Date.parse(state.pending.at) - 5 * 60_000;
  const known = new Set(state.batches.map((b) => b.id));
  let waiting = [];
  for await (const info of client.messages.batches.list({ limit: 100 })) {
    if (Date.parse(info.created_at) < since) break;
    if (known.has(info.id)) continue;
    const counts = Object.values(info.request_counts || {}).reduce((a, b) => a + b, 0);
    if (counts === state.pending.keys.length) waiting.push(info);
  }
  while (waiting.length) {
    const open = [];
    for (const info of waiting) {
      if (info.processing_status !== "ended") {
        open.push(info);
        continue;
      }
      if (!(await carriesSubmission(client, info.id, state.pending.id))) continue;
      state.batches.push({ id: info.id, keys: state.pending.keys, submission: state.pending.id, status: info.processing_status });
      log(`found ${info.id} on the server for ${state.pending.keys.length} requests that were not recorded; not submitting them again`);
      return;
    }
    if (!open.length) return;
    log(`${open.map((info) => info.id).join(", ")}: not ended; waiting to see whether one is the submission that was not recorded`);
    await sleep(60_000);
    waiting = [];
    for (const info of open) {
      try {
        waiting.push(await client.messages.batches.retrieve(info.id));
      } catch (err) {
        if (err.status !== 404) throw err;
      }
    }
  }
}

export async function runBatches({ items, effort, stateFile, outFile, client = new Anthropic() }) {
  const params = paramsFingerprint(effort);
  const changed = `${outFile} and ${stateFile} were made with other settings (model, effort, instructions or themes changed); delete them to label again with the current settings`;
  const state = readJson(stateFile, { batches: [] });
  assertKeys(state.batches.flatMap((b) => b.keys.map((key) => ({ key }))), stateFile);
  const unnamed = (state.pending && !state.pending.id) || state.batches.some((b) => b.status !== "collected" && !b.submission);
  if (unnamed) throw new Error(`${stateFile} was written by an older version, before requests carried a submission id, and holds submissions that cannot be matched safely: let that version collect them, or delete ${stateFile} (anything still running is then paid for again)`);
  if ((state.batches.length || state.pending) && state.params !== params) throw new Error(`${stateFile}: ${changed}`);
  state.params = params;
  const labelled = new Map();
  if (fs.existsSync(outFile)) {
    const rows = readJsonlGz(outFile);
    assertKeys(rows, outFile);
    for (const row of rows) {
      if (row.params !== params) throw new Error(`${outFile}: ${changed}`);
      labelled.set(row.key, row);
    }
  }
  if (state.pending) {
    await adoptPending(client, state);
    delete state.pending;
    writeJson(stateFile, state);
  }

  // Submit every chunk that has no batch yet. Requests already labelled are skipped.
  const submitted = new Set(state.batches.flatMap((b) => b.keys));
  const todo = items.filter((it) => !labelled.has(it.key) && !submitted.has(it.key));
  for (let i = 0; i < todo.length; i += CHUNK) {
    const chunk = todo.slice(i, i + CHUNK);
    const submission = randomBytes(8).toString("hex");
    state.pending = { at: new Date().toISOString(), id: submission, keys: chunk.map((it) => it.key) };
    writeJson(stateFile, state);
    const batch = await client.messages.batches.create({
      requests: chunk.map((it) => ({ custom_id: requestId(it.key, submission), params: requestParams(it.review, effort) })),
    });
    state.batches.push({ id: batch.id, keys: chunk.map((it) => it.key), submission, status: batch.processing_status });
    delete state.pending;
    writeJson(stateFile, state);
    log(`submitted ${batch.id} with ${chunk.length} requests`);
  }

  // Poll until every batch has ended, collecting results as each one finishes.
  const usage = state.usage || { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
  for (;;) {
    let open = 0;
    for (const b of state.batches) {
      if (b.status === "collected") continue;
      const gone = () => {
        b.status = "collected";
        b.failed = b.keys.filter((k) => !labelled.has(k)).length;
        writeJson(stateFile, state);
        log(`${b.id}: no longer on the server, its requests will be submitted again`);
      };
      let info;
      try {
        info = await client.messages.batches.retrieve(b.id);
      } catch (err) {
        if (err.status !== 404) throw err;
        gone();
        continue;
      }
      if (info.processing_status !== "ended") {
        open++;
        log(`${b.id}: ${info.processing_status}, ${info.request_counts.processing} processing, ${info.request_counts.succeeded} done`);
        continue;
      }
      let results;
      try {
        results = await client.messages.batches.results(b.id);
      } catch (err) {
        if (err.status !== 404) throw err;
        gone();
        continue;
      }
      let failed = 0;
      const asked = new Set(b.keys);
      for await (const result of results) {
        const { key, submission } = splitRequestId(result.custom_id);
        if (submission !== b.submission || !asked.has(key)) continue;
        if (result.result.type !== "succeeded") {
          failed++;
          continue;
        }
        const msg = result.result.message;
        const u = msg.usage || {};
        usage.input += u.input_tokens || 0;
        usage.cacheRead += u.cache_read_input_tokens || 0;
        usage.cacheWrite += u.cache_creation_input_tokens || 0;
        usage.output += u.output_tokens || 0;
        const label = parseLabel(msg);
        if (label.error) {
          failed++;
          continue;
        }
        labelled.set(key, { key, ...label, params });
      }
      b.status = "collected";
      b.failed = failed;
      state.usage = usage;
      writeJsonlGz(outFile, [...labelled.values()]);
      writeJson(stateFile, state);
      log(`${b.id}: collected, ${failed} failed`);
    }
    if (!open) break;
    await sleep(60_000);
  }

  // Requests that failed are not in labelled; drop their batch membership so
  // the next run resubmits them.
  const missing = items.filter((it) => !labelled.has(it.key)).length;
  if (missing) {
    for (const b of state.batches) b.keys = b.keys.filter((k) => labelled.has(k));
    writeJson(stateFile, state);
    log(`${missing} requests have no label; run again to resubmit them`);
  }
  return { labelled, usage, missing };
}

// Cost in dollars at Batch API rates (half of the standard price).
export function batchCost(usage, { input = 4, output = 20 } = {}) {
  const m = 1e6;
  return (
    0.5 *
    ((usage.input * input) / m + (usage.cacheRead * input * 0.1) / m + (usage.cacheWrite * input * 2) / m + (usage.output * output) / m)
  );
}
