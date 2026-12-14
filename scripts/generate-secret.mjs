// Prints a new random secret for SESSION_SECRET (256 bits, URL-safe). Usage: npm run secret
import { randomBytes } from "node:crypto";

console.log(randomBytes(32).toString("base64url"));
