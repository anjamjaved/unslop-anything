"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

// claude.ai, Claude Desktop, and Cowork reject a plugin that has a top-level
// bin/ directory, and marketplace.json lists the repo root as the plugin.
test("no plugin in marketplace.json has a top-level bin/ directory", () => {
  const { plugins } = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin", "marketplace.json"), "utf8"));
  for (const plugin of plugins) {
    if (typeof plugin.source !== "string") continue;
    const bin = path.join(root, plugin.source, "bin");
    assert.ok(!fs.existsSync(bin), `${plugin.name} has ${path.relative(root, bin)}/, which claude.ai rejects`);
  }
});

// Hermes Agent, and any agent that reads the Agent Plugins format, loads the
// plugin from plugin.json at the repo root. It repeats the Claude manifest, so
// the two must agree.
test("plugin.json is an Agent Plugins 1.0.0 manifest that matches the Claude one", () => {
  const read = (...parts) => JSON.parse(fs.readFileSync(path.join(root, ...parts), "utf8"));
  const agent = read("plugin.json");
  const claude = read(".claude-plugin", "plugin.json");
  assert.strictEqual(agent.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
  for (const field of ["name", "version", "description", "author", "homepage", "repository", "license", "keywords"]) {
    assert.deepStrictEqual(agent[field], claude[field], `plugin.json ${field} differs from .claude-plugin/plugin.json`);
  }
});
