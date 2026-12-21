const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

test("alle browserfiler findes og scripts kan parses", () => {
  for (const file of ["index.html", "styles.css", "content.js", "engine.js", "app.js", "README.md", "SOURCES.md", "DECISIONS.md"]) {
    assert.equal(fs.existsSync(path.join(root, file)), true, file);
  }
  for (const file of ["content.js", "engine.js", "app.js"]) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    new vm.Script(source, { filename: file });
  }
});

test("HTML har grundlæggende semantik og alle lokale scripts", () => {
  const html = fs.readFileSync(path.join(root, "klassisk.html"), "utf8");
  assert.match(html, /lang="da"/);
  assert.match(html, /<main/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /content\.js/);
  assert.match(html, /engine\.js/);
  assert.match(html, /app\.js/);
});
