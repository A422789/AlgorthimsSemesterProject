import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
function revision() {
  const digest = createHash("sha256");
  function visit(folder: string) {
    for (const entry of readdirSync(folder, { withFileTypes: true }).sort(
      (a, b) => a.name.localeCompare(b.name, "en"),
    )) {
      const name = join(folder, entry.name);
      if (entry.isDirectory()) visit(name);
      else digest.update(name.replaceAll("\\", "/")).update(readFileSync(name));
    }
  }
  visit("src");
  digest.update(readFileSync("package-lock.json"));
  return digest.digest("hex").slice(0, 16);
}
export default defineConfig({
  plugins: [react()],
  define: { __SOURCE_REVISION__: JSON.stringify(revision()) },
});
