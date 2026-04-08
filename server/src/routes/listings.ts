import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import db from "../db/connection.js";
import { getScenario } from "../middleware/scenario.js";
import type {
  StockXListing,
  StockXListingProduct,
  StockXListingVariant,
  StockXListingAsk,
  StockXCreateListingInput,
} from "../types.js";

const router = Router();

// =============================================================================
// Helper: build listing response from DB row
// =============================================================================

function rowToListing(row: Record<string, unknown>): StockXListing {
  // Look up product info if product_id exists
  let product: StockXListingProduct | null = null;
  let variant: StockXListingVariant | null = null;

  if (row.product_id) {
    const productRow = db
      .prepare("SELECT product_id, title, style_id, product_type FROM products WHERE product_id = ?")
      .get(row.product_id as string) as Record<string, unknown> | undefined;
    if (productRow) {
      product = {
        productId: productRow.product_id as string,
        productName: productRow.title as string | undefined,
        styleId: productRow.style_id as string | undefined,
        productType: productRow.product_type as string | undefined,
      };
    }

    const variantRow = db
      .prepare("SELECT variant_id, variant_name FROM product_variants WHERE variant_id = ?")
      .get(row.variant_id as string) as Record<string, unknown> | undefined;
    if (variantRow) {
      variant = {
        variantId: variantRow.variant_id as string,
        variantName: variantRow.variant_name as string | undefined,
      };
    }
  }

  const ask: StockXListingAsk | null = row.ask_id
    ? { askId: row.ask_id as string, amount: row.ask_amount as string | undefined }
    : null;

  return {
    listingId: row.listing_id as string,
    status: row.status as StockXListing["status"],
    amount: row.amount as string | null,
    currencyCode: row.currency_code as string,
    inventoryType: row.inventory_type as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    batch: null,
    ask,
    order: null,
    product,
    variant,
    authenticationDetails: null,
  };
}

// =============================================================================
// Helper: Transition operation to SUCCEEDED after delay
// =============================================================================

function scheduleOperationCompletion(operationId: string, listingId: string): void {
  const scenario = getScenario();
  const delayPolls = scenario.operationDelay;
  // We'll set a poll counter on the operation; each GET increments it
  // For simplicity, use a timeout to auto-transition after (delayPolls * 1100)ms
  const timeoutMs = delayPolls * 1100; // slightly more than poll interval

  setTimeout(() => {
    const op = db
      .prepare("SELECT status FROM operations WHERE id = ?")
      .get(operationId) as Record<string, unknown> | undefined;

    if (op && op.status === "PENDING") {
      const now = new Date().toISOString();
      db.prepare("UPDATE operations SET status = 'SUCCEEDED', updated_at = ? WHERE id = ?").run(now, operationId);
      console.log(`[operation] ${operationId} -> SUCCEEDED for listing ${listingId}`);
    }
  }, timeoutMs);
}

// =============================================================================
// POST /v2/selling/listings — Create listing (async)
// =============================================================================

router.post("/", (req, res) => {
  const body = req.body as StockXCreateListingInput;

  if (!body.variantId || !body.amount) {
    res.status(400).json({
      statusCode: 400,
      code: "INVALID_INPUT",
      message: "variantId and amount are required",
    });
    return;
  }

  const listingId = uuidv4();
  const operationId = uuidv4();
  const askId = uuidv4();
  const now = new Date().toISOString();
  const status = body.active !== false ? "ACTIVE" : "INACTIVE";

  // Look up product from variant
  const variantRow = db
    .prepare("SELECT product_id FROM product_variants WHERE variant_id = ?")
    .get(body.variantId) as Record<string, unknown> | undefined;
  const productId = variantRow?.product_id as string | null ?? null;

  // Insert listing
  db.prepare(`
    INSERT INTO listings (listing_id, variant_id, product_id, amount, currency_code, status, ask_id, ask_amount, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(listingId, body.variantId, productId, body.amount, body.currencyCode ?? "USD", status, askId, body.amount, now, now);

  // Insert operation
  db.prepare(`
    INSERT INTO operations (id, listing_id, type, status, created_at, updated_at)
    VALUES (?, ?, 'CREATE', 'PENDING', ?, ?)
  `).run(operationId, listingId, now, now);

  console.log(`[listings] Created listing ${listingId} (op: ${operationId}) for variant ${body.variantId} at $${body.amount}`);

  // Schedule operation completion
  scheduleOperationCompletion(operationId, listingId);

  // Response matches what the adapter expects: { listingId, operationId }
  res.status(200).json({
    listingId,
    operationId,
    operationStatus: "PENDING" as const,
    operationType: "CREATE" as const,
  });
});

// =============================================================================
// GET /v2/selling/listings — List listings (with flat pagination)
// =============================================================================

router.get("/", (req, res) => {
  const pageSize = Math.min(parseInt(req.query.pageSize as string) || 25, 100);
  const pageNumber = parseInt(req.query.pageNumber as string) || 1;
  const offset = (pageNumber - 1) * pageSize;

  const productId = req.query.productId as string | undefined;
  const variantId = req.query.variantId as string | undefined;

  let whereClause = "WHERE status != 'DELETED'";
  const params: unknown[] = [];

  if (productId) {
    whereClause += " AND product_id = ?";
    params.push(productId);
  }
  if (variantId) {
    whereClause += " AND variant_id = ?";
    params.push(variantId);
  }

  const countRow = db
    .prepare(`SELECT COUNT(*) as count FROM listings ${whereClause}`)
    .get(...params) as Record<string, unknown>;
  const totalCount = countRow.count as number;

  const rows = db
    .prepare(`SELECT * FROM listings ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, offset) as Record<string, unknown>[];

  const listings = rows.map(rowToListing);

  res.json({
    listings,
    count: totalCount,
    pageSize,
    pageNumber,
    hasNextPage: offset + pageSize < totalCount,
  });
});

// =============================================================================
// GET /v2/selling/listings/:listingId — Get single listing
// =============================================================================

router.get("/:listingId", (req, res) => {
  const { listingId } = req.params;

  const row = db
    .prepare("SELECT * FROM listings WHERE listing_id = ?")
    .get(listingId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({
      statusCode: 404,
      code: "NOT_FOUND",
      message: `Listing ${listingId} not found`,
    });
    return;
  }

  res.json({ listing: rowToListing(row) });
});

// =============================================================================
// GET /v2/selling/listings/:listingId/operations/:operationId — Poll operation
// =============================================================================

router.get("/:listingId/operations/:operationId", (req, res) => {
  const { listingId, operationId } = req.params;

  const row = db
    .prepare("SELECT * FROM operations WHERE id = ? AND listing_id = ?")
    .get(operationId, listingId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({
      statusCode: 404,
      code: "NOT_FOUND",
      message: `Operation ${operationId} not found for listing ${listingId}`,
    });
    return;
  }

  res.json({
    id: row.id,
    listingId: row.listing_id,
    type: row.type,
    status: row.status,
    errors: row.errors ? JSON.parse(row.errors as string) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
});

// =============================================================================
// DELETE /v2/selling/listings/:listingId — Delete listing (async)
// =============================================================================

router.delete("/:listingId", (req, res) => {
  const { listingId } = req.params;

  const existing = db
    .prepare("SELECT * FROM listings WHERE listing_id = ?")
    .get(listingId) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({
      statusCode: 404,
      code: "NOT_FOUND",
      message: `Listing ${listingId} not found`,
    });
    return;
  }

  const operationId = uuidv4();
  const now = new Date().toISOString();

  // Mark listing as DELETED
  db.prepare("UPDATE listings SET status = 'DELETED', updated_at = ? WHERE listing_id = ?").run(now, listingId);

  // Insert delete operation
  db.prepare(`
    INSERT INTO operations (id, listing_id, type, status, created_at, updated_at)
    VALUES (?, ?, 'DELETE', 'PENDING', ?, ?)
  `).run(operationId, listingId, now, now);

  console.log(`[listings] Deleted listing ${listingId} (op: ${operationId})`);

  // Schedule operation completion
  scheduleOperationCompletion(operationId, listingId);

  res.status(200).json({
    operationId,
    operationStatus: "PENDING" as const,
    operationType: "DELETE" as const,
    listingId,
  });
});

export default router;
