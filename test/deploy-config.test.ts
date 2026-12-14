import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { deployConfigProblems } from "../scripts/check-deploy-config.mjs";

describe("check-deploy-config", () => {
  it("rejects the placeholder and malformed D1 ids, accepts a real one", () => {
    expect(deployConfigProblems('"database_id": "00000000-0000-0000-0000-000000000000"')[0]).toMatch(/DEPLOY\.md/);
    expect(deployConfigProblems('"database_id": "abc"')).toHaveLength(1);
    expect(deployConfigProblems('"database_id": "3f2b9c1e-8d4a-4f6b-9e21-7c5d0a1b2c3d"')).toEqual([]);
  });

  it("the committed wrangler.jsonc still has the placeholder (the real id is the owner's to fill in)", () => {
    expect(deployConfigProblems(fs.readFileSync("wrangler.jsonc", "utf8"))).toHaveLength(1);
  });

  it("every real deploy script runs the check first", () => {
    const { scripts } = JSON.parse(fs.readFileSync("package.json", "utf8"));
    for (const k of ["deploy", "deploy:ci", "upload"]) expect(scripts[k]).toMatch(/^node scripts\/check-deploy-config\.mjs && /);
  });
});
