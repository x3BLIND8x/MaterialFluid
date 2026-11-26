import { build } from "esbuild";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Recipes consume the same TypeScript models and ?raw templates as the showcase.
// Bundle the runner so Node resolves those imports without browser globals or a server.
const runner = resolve(".cache/example-recipes.mjs");
await mkdir(resolve(".cache"), { recursive: true });
await build({
  entryPoints: ["scripts/example-recipes.mjs"],
  outfile: runner,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  packages: "external",
  plugins: [{
    name: "showcase-raw-templates",
    setup(builder) {
      builder.onResolve({ filter: /\?raw$/ }, args => ({
        path: resolve(args.resolveDir, args.path.slice(0, -4)),
        namespace: "raw-template",
      }));
      builder.onLoad({ filter: /.*/, namespace: "raw-template" }, async args => ({
        contents: await readFile(args.path, "utf8"),
        loader: "text",
      }));
    },
  }],
});
await import(pathToFileURL(runner).href);
