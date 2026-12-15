// One-off (re-runnable) Stripe setup: npm run stripe:setup
// Creates or updates, idempotently:
//  - the product "szakiajanlat",
//  - one monthly HUF price per plan, found by lookup_key (src/lib/plans.ts); when a price in plans.ts
//    changes, a new Stripe price takes over the lookup_key and the old one is archived
//    (existing subscribers keep their old price until moved; Stripe prices cannot be edited),
//  - the default Customer Portal configuration: card change, cancel at the end of the period,
//    invoice history; plan switching in the portal is OFF (the app does it, without proration).
// Needs STRIPE_SECRET_KEY (test key sk_test_... first) in .env. Runs with tsx to import plans.ts.
import "dotenv/config";
import Stripe from "stripe";
import { PLAN_IDS, PLANS, planGrossHuf } from "../src/lib/plans.ts";
import { hufToStripe } from "../src/lib/billing/money.ts";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Hiányzik a STRIPE_SECRET_KEY a .env fájlból (Stripe, Developers, API keys).");
  process.exit(1);
}
const stripe = new Stripe(key, { apiVersion: "2026-11-18.endive" });
const PRODUCT_ID = "szakiajanlat";
const appUrl = (process.env.APP_URL ?? "").replace(/\/$/, "");

console.log(key.startsWith("sk_live_") ? "ÉLES Stripe fiók" : "Teszt Stripe fiók");

let product;
try {
  product = await stripe.products.retrieve(PRODUCT_ID);
  console.log(`Termék megvan: ${product.id}`);
} catch (e) {
  if (e?.code !== "resource_missing") throw e;
  product = await stripe.products.create({ id: PRODUCT_ID, name: "SzakiAjánlat előfizetés" });
  console.log(`Termék létrehozva: ${product.id}`);
}

for (const id of PLAN_IDS) {
  const plan = PLANS[id];
  const amount = hufToStripe(planGrossHuf(id));
  const { data } = await stripe.prices.list({ lookup_keys: [plan.lookupKey], limit: 1 });
  const old = data[0];
  const same =
    old && old.active && old.currency === "huf" && old.unit_amount === amount && old.recurring?.interval === "month" && old.product === product.id;
  if (same) {
    console.log(`${plan.name}: ár megvan (${old.id}, ${amount / 100} Ft/hó)`);
    continue;
  }
  const price = await stripe.prices.create({
    product: product.id,
    currency: "huf",
    unit_amount: amount,
    recurring: { interval: "month" },
    lookup_key: plan.lookupKey,
    transfer_lookup_key: true,
    nickname: plan.name,
  });
  if (old?.active) await stripe.prices.update(old.id, { active: false });
  console.log(`${plan.name}: új ár ${price.id} (${amount / 100} Ft/hó)${old ? `, a régi (${old.id}) archiválva` : ""}`);
}

const features = {
  payment_method_update: { enabled: true },
  invoice_history: { enabled: true },
  customer_update: { enabled: false },
  subscription_cancel: { enabled: true, mode: "at_period_end", proration_behavior: "none" },
  subscription_update: { enabled: false },
};
const business_profile = appUrl
  ? { privacy_policy_url: `${appUrl}/adatkezeles`, terms_of_service_url: `${appUrl}/aszf` }
  : undefined;
const { data: configs } = await stripe.billingPortal.configurations.list({ is_default: true, limit: 1 });
if (configs[0]) {
  await stripe.billingPortal.configurations.update(configs[0].id, { features, ...(business_profile ? { business_profile } : {}) });
  console.log(`Ügyfélportál beállítva: ${configs[0].id}`);
} else {
  const c = await stripe.billingPortal.configurations.create({ features, ...(business_profile ? { business_profile } : {}) });
  console.log(`Ügyfélportál létrehozva: ${c.id}`);
}
if (!appUrl) console.log("Tipp: APP_URL megadásával a portál az ÁSZF-re és az adatkezelésre is linkel.");
console.log("Kész.");
