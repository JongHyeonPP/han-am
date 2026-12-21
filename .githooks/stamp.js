// Puts a content version (?v=<hash of the staged file>) on every local file the page loads,
// so a normal reload never mixes a new page with old cached files.
// GitHub Pages sends every file with max-age=600 and that header cannot be changed.
// Runs from the pre-commit hook; enable once per clone: git config core.hooksPath .githooks
const { execFileSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const ver = p => {
  try { return git("rev-parse", ":" + p).slice(0, 8); }
  catch { throw new Error(`stamp: ${p} is referenced but not tracked by git`); }
};
function stamp(file, re, fn) {
  const s = fs.readFileSync(file, "utf8"), t = s.replace(re, fn);
  if (t !== s) { fs.writeFileSync(file, t); git("add", file); console.log("stamp: updated " + file); }
}
// 1. topic pictures named in the data
stamp("data/content.js", /("img":\s*")([^"?]+)(?:\?v=[0-9a-f]*)?(")/g, (m, a, p, b) => `${a}${p}?v=${ver(p)}${b}`);
// 2. recordings: one version for the whole audio folder
const audio = git("ls-files", "-s", "audio");
const av = crypto.createHash("sha1").update(audio).digest("hex").slice(0, 8);
stamp("app.js", /(const AV = ")[0-9a-f]*(";)/, (m, a, b) => a + av + b);
// 3. everything the page itself loads (after 1 and 2, so their new versions count)
stamp("index.html", /((?:src|href|srcset)=")((?![a-z]+:|#)[^"?#]+\.(?:css|js|webp|png|jpg|svg))(?:\?v=[0-9a-f]*)?(")/g, (m, a, p, b) => `${a}${p}?v=${ver(p)}${b}`);
// 4. files.json: every file the page loads with the start of its git blob id (after 1 to 3), and when this list was
//    made ("at", seconds; it only ever grows). The Android app compares it with the list it was built with, downloads
//    only the files that changed, and tells by the time which of two lists is the newer one.
const ids = {};
for (const line of git("ls-files", "-s", "index.html", "app.css", "app.js", "data", "img", "audio").split("\n")) {
  if (!line) continue;
  const [meta, p] = line.split("\t");
  ids[p] = meta.split(" ")[1].slice(0, 12);
}
const old = fs.existsSync("files.json") ? JSON.parse(fs.readFileSync("files.json", "utf8")) : {};
if (!old.at || JSON.stringify(old.files) !== JSON.stringify(ids)) {
  const at = Math.max(Math.floor(Date.now() / 1000), (old.at || 0) + 1);
  fs.writeFileSync("files.json", JSON.stringify({ at, files: ids }) + "\n"); git("add", "files.json"); console.log("stamp: updated files.json");
}
