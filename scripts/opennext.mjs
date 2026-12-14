// Runs the `opennextjs-cloudflare` CLI with the given arguments.
//
// On Windows, OpenNext re-creates the symlinks Next.js makes for server externals
// (e.g. `.next/node_modules/@prisma/client-<hash>`). Plain symlinks need admin rights or
// Developer Mode there, so we create directory junctions instead, which any user may create.
// Elsewhere (Linux / macOS, Cloudflare's build servers) this is a plain pass-through.
import fs from "node:fs";
import path from "node:path";
import { syncBuiltinESMExports } from "node:module";
import { pathToFileURL } from "node:url";

if (process.platform === "win32") {
  const original = fs.symlinkSync;
  fs.symlinkSync = (target, linkPath, type) => {
    try {
      return original(target, linkPath, type);
    } catch (e) {
      if (e?.code !== "EPERM") throw e;
      const absolute = path.resolve(path.dirname(String(linkPath)), String(target));
      if (!fs.statSync(absolute).isDirectory()) throw e;
      return original(absolute, linkPath, "junction");
    }
  };
  syncBuiltinESMExports();
}

// by file path: the package `exports` map does not expose the CLI entry
const cli = path.resolve(import.meta.dirname, "../node_modules/@opennextjs/cloudflare/dist/cli/index.js");
await import(pathToFileURL(cli).href);
