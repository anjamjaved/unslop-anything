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
