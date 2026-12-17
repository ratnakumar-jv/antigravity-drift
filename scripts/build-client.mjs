import { build } from "esbuild";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");

await build({
  entryPoints: [path.join(root, "web", "firebase-client.js")],
  bundle: true,
  format: "iife",
  globalName: "AntigravityCloud",
  platform: "browser",
  target: ["es2020"],
  minify: true,
  sourcemap: false,
  outfile: path.join(root, "docs", "firebase-bundle.js"),
});

console.log("Built docs/firebase-bundle.js");
