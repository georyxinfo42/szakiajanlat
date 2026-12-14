// Runs before every real deploy (npm run deploy, and `npm run deploy:ci` in Cloudflare Workers Builds).
// Catches the placeholder D1 id early, with a message a non-developer can act on (DEPLOY.md, 3. lépés).
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const PLACEHOLDER = "00000000-0000-0000-0000-000000000000";

/** Problems with wrangler.jsonc for a real deploy; empty when fine. */
export function deployConfigProblems(text) {
  const problems = [];
  const id = /"database_id"\s*:\s*"([^"]*)"/.exec(text)?.[1];
  if (!id || id === PLACEHOLDER) {
    problems.push(
      "A wrangler.jsonc-ben még a minta D1 azonosító (database_id) szerepel. Másold be a Cloudflare-en létrehozott " +
        "D1 adatbázis „Database ID”-ját (DEPLOY.md, 3. lépés), mentsd el, és indítsd újra.",
    );
  } else if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    problems.push(`A wrangler.jsonc database_id értéke („${id}”) nem úgy néz ki, mint egy D1 azonosító (8-4-4-4-12 karakter).`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = deployConfigProblems(fs.readFileSync("wrangler.jsonc", "utf8"));
  if (problems.length) {
    for (const p of problems) console.error(`HIBA: ${p}`);
    process.exit(1);
  }
  console.log("check-deploy-config: a wrangler.jsonc kész az élesítésre.");
}
