// Guards against committing secrets or databases: they must be ignored by git and never tracked.
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" });

const MUST_BE_IGNORED = [
  ".env",
  ".env.local",
  ".env.production",
  ".dev.vars",
  ".dev.vars.production",
  "dev.db",
  "dev.db-journal",
  "test.db",
  "test.db-journal",
  ".wrangler/state/v3/d1/db.sqlite",
  ".wrangler/seed-d1.sql",
  ".data/uploads/logos/u/0123456789.png",
  "key.pem",
];
const SENSITIVE = /(^|\/)(\.env(?!\.example$)[^/]*|\.dev\.vars(?!\.example$)[^/]*|[^/]+\.(db|sqlite|pem)(-journal)?)$/;

describe("secrets stay out of git", () => {
  it.each(MUST_BE_IGNORED)("%s is ignored", (path) => {
    // check-ignore exits non-zero (throws) when the path is NOT ignored
    expect(git("check-ignore", "--no-index", path).trim()).toBe(path);
  });

  it("the example files stay committable", () => {
    for (const path of [".env.example", ".dev.vars.example"]) {
      expect(() => git("check-ignore", "--no-index", path)).toThrow();
    }
  });

  it("no env file, database or key is tracked", () => {
    const tracked = git("ls-files").split("\n").filter(Boolean);
    expect(tracked.filter((f) => SENSITIVE.test(f))).toEqual([]);
  });
});
