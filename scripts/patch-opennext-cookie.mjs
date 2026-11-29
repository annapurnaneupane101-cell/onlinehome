import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const openNextDir = path.resolve(__dirname, "../apps/web/.open-next");

const targets = [
  path.join(openNextDir, "middleware/handler.mjs"),
  path.join(openNextDir, "server-functions/default/apps/web/handler.mjs"),
];

let patchedCount = 0;

for (const file of targets) {
  if (!fs.existsSync(file)) continue;
  const original = fs.readFileSync(file, "utf8");
  const updated = original
    .replaceAll(
      "import_cookie.default.parse(",
      "(import_cookie.default?.parse??import_cookie.parse)(",
    )
    .replaceAll(
      "import_cookie.default.serialize(",
      "(import_cookie.default?.serialize??import_cookie.serialize)(",
    );

  if (updated !== original) {
    fs.writeFileSync(file, updated, "utf8");
    patchedCount++;
    console.log(`Patched cookie ESM interop in ${path.relative(process.cwd(), file)}`);
  }
}

console.log(`OpenNext cookie patch complete (${patchedCount} file(s) updated).`);
