"use strict";

const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { scan, main } = require("../skills/unslop-anything/scripts/detect.js");

function withTree(files, fn) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "unslop-int-"));
  try {
    for (const [name, content] of Object.entries(files)) {
      const full = path.join(root, name);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content);
    }
    return fn(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

const hoverCount = (dir) => scan([dir]).findings.filter((f) => f.rule === "hover-only").length;

test("a Remix project is recognised as web", () => {
  withTree({ "a.css": ".btn:hover { color: red; }\n", "package.json": '{"dependencies":{"@remix-run/react":"2"}}' }, (root) => {
    assert.strictEqual(hoverCount(root), 0);
  });
});

test("a scoped web framework other than Remix is still not mistaken for web", () => {
  withTree({ "a.css": ".btn:hover { color: red; }\n", "package.json": '{"dependencies":{"@remix-runner/x":"2"}}' }, (root) => {
    assert.strictEqual(hoverCount(root), 1);
  });
});

test("a scan target that does not exist is named in the error", () => {
  withTree({}, (root) => {
    const missing = path.join(root, "nope");
    assert.throws(() => scan([missing]), (error) => error.message === `Cannot read ${missing}`);
  });
});
