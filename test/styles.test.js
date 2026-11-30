"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const skill = path.join(root, "skills", "unslop-anything");
const stylesDir = path.join(skill, "reference", "styles");
const gallery = path.join(root, "docs", "styles");
const read = (file) => fs.readFileSync(file, "utf8");

const styles = fs.readdirSync(stylesDir).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)).sort();
const SECTIONS = ["Fits", "Brand", "Tokens", "Components", "Do", "Don't", "Waives", "Check"];

function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return markdownFiles(full);
    return e.name.endsWith(".md") ? [full] : [];
  });
}

test("the first styles ship", () => {
  assert.deepStrictEqual(styles, ["editorial", "ios-native", "material-you", "monochrome"]);
});

test("every style file has the sections in order", () => {
  for (const name of styles) {
    const headings = read(path.join(stylesDir, `${name}.md`)).match(/^## .+$/gm).map((h) => h.slice(3));
    assert.deepStrictEqual(headings, SECTIONS, name);
  }
});

test("every style is listed in styles.md, its names list, and SKILL.md", () => {
  const index = read(path.join(skill, "reference", "styles.md"));
  const skillMd = read(path.join(skill, "SKILL.md"));
  const description = skillMd.match(/^description: (.+)$/m)[1];
  const tableRows = index.match(/^\| `[a-z-]+` \|.*\[styles\/[a-z-]+\.md\]\(styles\/[a-z-]+\.md\) \|$/gm) || [];
  assert.strictEqual(tableRows.length, styles.length);
  for (const name of styles) {
    assert.ok(index.includes(`| \`${name}\` |`), `${name} missing from the styles.md table`);
    assert.ok(index.includes(`- \`${name}\`: `), `${name} missing from the styles.md names list`);
    assert.ok(description.includes(name), `${name} missing from the SKILL.md description`);
  }
});

test("every style has a gallery image and a gallery entry", () => {
  const page = read(path.join(gallery, "README.md"));
  assert.ok(fs.existsSync(path.join(gallery, "gallery.png")));
  for (const name of styles) {
    assert.ok(fs.existsSync(path.join(gallery, `${name}.png`)), `docs/styles/${name}.png missing`);
    assert.ok(page.includes(`](${name}.png)`), `${name}.png not shown in docs/styles/README.md`);
    assert.ok(page.includes(`## ${name}\n`), `${name} has no section in docs/styles/README.md`);
  }
});

test("style is a command in SKILL.md", () => {
  const skillMd = read(path.join(skill, "SKILL.md"));
  assert.match(skillMd, /^argument-hint: .*style <name>/m);
  assert.match(skillMd, /^\| `style <name> \[screens\]` \|/m);
  assert.match(skillMd, /^- `style`: .*reference\/styles\.md/m);
});

test("relative links in the skill and the gallery resolve", () => {
  const files = [...markdownFiles(skill), path.join(gallery, "README.md"), path.join(root, "README.md")];
  for (const file of files) {
    const text = read(file).replace(/```[\s\S]*?```/g, "");
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const resolved = path.resolve(path.dirname(file), target.split("#")[0]);
      assert.ok(fs.existsSync(resolved), `${path.relative(root, file)} links to missing ${target}`);
    }
  }
});

test("the skill's Markdown and the gallery have no em dashes", () => {
  for (const file of [...markdownFiles(skill), path.join(gallery, "README.md")]) {
    assert.ok(!read(file).includes("—"), `${path.relative(root, file)} has an em dash`);
  }
});

test("a style that fits any platform covers every stack", () => {
  const stacksTable = read(path.join(skill, "reference", "stacks.md"));
  const stacks = [...stacksTable.matchAll(/^\| ([^|]+?) \|/gm)]
    .map((m) => m[1].trim())
    .filter((s) => s !== "Stack" && s !== "---");
  const index = read(path.join(skill, "reference", "styles.md"));
  assert.ok(index.includes("Angular Native follows the React Native row"), "styles.md must say how Angular Native is covered");
  assert.ok(index.includes("NativeScript Angular follows the platform"), "styles.md must say how NativeScript Angular is covered");
  const checked = [];
  for (const name of styles) {
    const text = read(path.join(stylesDir, `${name}.md`));
    const fits = text.split("## Fits")[1].split("## ")[0];
    if (!/any platform/i.test(fits)) continue;
    checked.push(name);
    const section = text.split("## Components")[1].split("## ")[0];
    const rows = [...section.matchAll(/^\| ([^|]+?) \|/gm)].map((m) => m[1].trim()).filter((s) => s !== "Stack");
    for (const stack of stacks) {
      if (stack === "Angular Native" || stack === "NativeScript Angular") continue;
      const covered = rows.some((row) => stack.split(",").every((part) => row.includes(part.trim())));
      assert.ok(covered, `${name} has no Components row for ${stack}`);
    }
    assert.ok(rows.some((row) => row.includes("Android Views")), `${name} has no Components row for Android Views`);
  }
  assert.ok(checked.includes("monochrome") && checked.includes("editorial"), `checked only ${checked.join(", ")}`);
});
