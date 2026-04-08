import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import db from "../db/connection.js";
import { getScenario, setScenario, resetScenario } from "../middleware/scenario.js";

const router = Router();

// =============================================================================
// GET /__scenario — Get current scenario state
// =============================================================================

router.get("/", (_req, res) => {
  res.json(getScenario());
});

// =============================================================================
// POST /__scenario — Set scenario mode
// Body: { mode, delayMs?, operationDelay? }
// =============================================================================

router.post("/", (req, res) => {
  const { mode, delayMs, operationDelay } = req.body;
  const updated = setScenario({ mode, delayMs, operationDelay });
  console.log(`[scenario] Mode set to: ${updated.mode} (delay: ${updated.delayMs}ms, opDelay: ${updated.operationDelay})`);
  res.json(updated);
});

// =============================================================================
// POST /__scenario/reset — Reset scenario and clear all data
// =============================================================================

router.post("/reset", (_req, res) => {
  const scenario = resetScenario();

  db.exec("DELETE FROM operations");
  db.exec("DELETE FROM listings");
  db.exec("DELETE FROM orders");
  db.exec("DELETE FROM product_variants");
  db.exec("DELETE FROM products");

  console.log("[scenario] Reset: all data cleared, scenario set to happy");
  res.json({ scenario, message: "All data cleared and scenario reset" });
});

// =============================================================================
// POST /__scenario/seed/product — Seed a product with variants
// Body: { productId, urlKey, title, brand, styleId?, colorway?, variants: [{ variantId, variantName, variantValue }] }
// =============================================================================

router.post("/seed/product", (req, res) => {
  const {
    productId = uuidv4(),
    urlKey,
    title,
    brand,
    styleId,
    productType = "sneakers",
    colorway,
    retailPrice,
    variants = [],
  } = req.body;

  if (!urlKey || !title) {
    res.status(400).json({ error: "Missing required fields: urlKey, title" });
    return;
  }

  const now = new Date().toISOString();

  db.prepare(`
    INSERT OR REPLACE INTO products (product_id, url_key, style_id, product_type, title, brand, colorway, retail_price, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(productId, urlKey, styleId ?? null, productType, title, brand ?? null, colorway ?? null, retailPrice ?? null, now);

  for (const v of variants as Array<{ variantId?: string; variantName?: string; variantValue?: string }>) {
    const variantId = v.variantId ?? uuidv4();
    db.prepare(`
      INSERT OR REPLACE INTO product_variants (variant_id, product_id, variant_name, variant_value, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(variantId, productId, v.variantName ?? null, v.variantValue ?? null, now);
  }

  console.log(`[seed] Created product ${productId} with ${(variants as unknown[]).length} variants`);
  res.status(201).json({ productId, title, variants: (variants as unknown[]).length });
});

// =============================================================================
// POST /__scenario/seed/order — Seed an order for testing detect-sales
// Body: { listing_id, amount, status?, product_id?, variant_id? }
// =============================================================================

router.post("/seed/order", (req, res) => {
  const {
    listing_id,
    amount,
    status = "CREATED",
    product_id,
    product_name,
    variant_id,
    variant_name,
    currency_code = "USD",
  } = req.body;

  if (!listing_id || !amount) {
    res.status(400).json({ error: "Missing required fields: listing_id, amount" });
    return;
  }

  const orderNumber = `ORD-${uuidv4().substring(0, 8).toUpperCase()}`;
  const now = new Date().toISOString();

  // Look up listing to get ask_id
  const listing = db
    .prepare("SELECT ask_id FROM listings WHERE listing_id = ?")
    .get(listing_id) as Record<string, unknown> | undefined;

  db.prepare(`
    INSERT INTO orders (
      order_number, listing_id, ask_id, amount, currency_code, status, inventory_type,
      product_id, product_name, variant_id, variant_name,
      payout_total, payout_sale_price, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'STANDARD', ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    orderNumber, listing_id, listing?.ask_id ?? null, amount, currency_code, status,
    product_id ?? null, product_name ?? null, variant_id ?? null, variant_name ?? null,
    amount, amount, now, now,
  );

  // Mark listing as MATCHED if it exists
  db.prepare("UPDATE listings SET status = 'MATCHED', updated_at = ? WHERE listing_id = ?").run(now, listing_id);

  console.log(`[seed] Created order ${orderNumber} for listing ${listing_id}`);
  res.status(201).json({ orderNumber, listing_id, status });
});

export default router;
