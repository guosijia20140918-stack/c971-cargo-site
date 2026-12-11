/* 词条完整性检查：node tools/check-i18n.mjs
 * 1) index.html 里用到的每个 key 在 zh / ru 中都存在
 * 2) zh 与 ru 的 key 集合完全一致
 * 3) 报告未被 HTML 使用、但由 JS 动态取用的 key（白名单）
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const html = await readFile(join(root, "index.html"), "utf8");
const i18nSource = await readFile(join(root, "assets/js/i18n.js"), "utf8");

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(i18nSource, sandbox);
const dict = sandbox.window.SITE_I18N;

const htmlKeys = new Set();
for (const match of html.matchAll(/data-i18n="([^"]+)"/g)) htmlKeys.add(match[1]);
for (const match of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
  for (const pair of match[1].split(",")) {
    const key = pair.split(":")[1];
    if (key) htmlKeys.add(key.trim());
  }
}

const dynamicPrefixes = ["st.", "routes.r"];
const dynamicKeys = ["meta.title", "meta.desc", "track.error", "f.err.required", "f.err.contact"];
const dynamic = new Set(
  Object.keys(dict.zh).filter((key) => dynamicPrefixes.some((prefix) => key.startsWith(prefix)))
);
for (const key of dynamicKeys) dynamic.add(key);
const used = new Set([...htmlKeys, ...dynamic]);

const problems = [];
const zhKeys = new Set(Object.keys(dict.zh));
const ruKeys = new Set(Object.keys(dict.ru));

for (const key of zhKeys) if (!ruKeys.has(key)) problems.push(`ru 缺少词条: ${key}`);
for (const key of ruKeys) if (!zhKeys.has(key)) problems.push(`zh 缺少词条: ${key}`);
for (const key of used) {
  if (!dict.zh[key]) problems.push(`zh 缺少被使用的词条: ${key}`);
  if (!dict.ru[key]) problems.push(`ru 缺少被使用的词条: ${key}`);
}

const unused = [...zhKeys].filter((key) => !used.has(key));
const empty = [...zhKeys, ...ruKeys].filter((key) => !String(dict.zh[key] ?? dict.ru[key] ?? "").trim());

console.log(`词条数 zh=${zhKeys.size} ru=${ruKeys.size}；HTML 引用 ${htmlKeys.size} 个 key`);
if (unused.length) console.log(`未被引用的词条（${unused.length}）: ${unused.join(", ")}`);
if (empty.length) console.log(`空值词条: ${empty.join(", ")}`);

if (problems.length) {
  console.error("\n发现问题:");
  for (const problem of problems) console.error(" - " + problem);
  process.exitCode = 1;
} else {
  console.log("✓ 词条完整，双语键集合一致");
}
