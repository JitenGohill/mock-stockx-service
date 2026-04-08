import { Router } from "express";
import db from "../db/connection.js";
import type { StockXOrder, StockXListingProduct, StockXListingVariant, StockXPayout } from "../types.js";

const router = Router();

// =============================================================================
// Helper: build order response from DB row
// =============================================================================

function rowToOrder(row: Record<string, unknown>): StockXOrder {
  const product: StockXListingProduct | null = row.product_id
    ? {
        productId: row.product_id as string,
        productName: row.product_name as string | undefined,
        styleId: row.style_id as string | undefined,
        productType: row.product_type as string | undefined,
      }
    : null;

  const variant: StockXListingVariant | null = row.variant_id
    ? {
        variantId: row.variant_id as string,
        variantName: row.variant_name as string | undefined,
      }
    : null;

  const payout: StockXPayout | null = row.payout_total
    ? {
        totalPayout: row.payout_total as string,
        salePrice: row.payout_sale_price as string | undefined,
        currencyCode: row.currency_code as string | undefined,
      }
    : null;

  return {
    orderNumber: row.order_number as string,
    listingId: row.listing_id as string | null,
    askId: row.ask_id as string | undefined,
    amount: row.amount as string | undefined,
    currencyCode: row.currency_code as string,
    status: row.status as StockXOrder["status"],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    inventoryType: row.inventory_type as StockXOrder["inventoryType"],
    product,
    variant,
    authenticationDetails: null,
    payout,
    initiatedShipments: null,
  };
}

// =============================================================================
// GET /v2/selling/orders/active — List active orders (for detect-sales)
// =============================================================================

router.get("/active", (req, res) => {
  const pageSize = Math.min(parseInt(req.query.pageSize as string) || 100, 100);
  const pageNumber = parseInt(req.query.pageNumber as string) || 1;
  const offset = (pageNumber - 1) * pageSize;

  // Exclude historical/terminal statuses
  const excludedStatuses = ["CANCELED", "AUTHFAILED", "DIDNOTSHIP", "RETURNED", "UNKNOWN"];
  const placeholders = excludedStatuses.map(() => "?").join(",");

  const countRow = db
    .prepare(`SELECT COUNT(*) as count FROM orders WHERE status NOT IN (${placeholders})`)
    .get(...excludedStatuses) as Record<string, unknown>;
  const totalCount = countRow.count as number;

  const rows = db
    .prepare(`SELECT * FROM orders WHERE status NOT IN (${placeholders}) ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...excludedStatuses, pageSize, offset) as Record<string, unknown>[];

  const orders = rows.map(rowToOrder);

  res.json({
    orders,
    count: totalCount,
    pageSize,
    pageNumber,
    hasNextPage: offset + pageSize < totalCount,
  });
});

// =============================================================================
// GET /v2/selling/orders — List all orders
// =============================================================================

router.get("/", (req, res) => {
  const pageSize = Math.min(parseInt(req.query.pageSize as string) || 25, 100);
  const pageNumber = parseInt(req.query.pageNumber as string) || 1;
  const offset = (pageNumber - 1) * pageSize;

  const orderStatus = req.query.orderStatus as string | undefined;
  let whereClause = "";
  const params: unknown[] = [];

  if (orderStatus) {
    whereClause = "WHERE status = ?";
    params.push(orderStatus);
  }

  const countRow = db
    .prepare(`SELECT COUNT(*) as count FROM orders ${whereClause}`)
    .get(...params) as Record<string, unknown>;
  const totalCount = countRow.count as number;

  const rows = db
    .prepare(`SELECT * FROM orders ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, offset) as Record<string, unknown>[];

  const orders = rows.map(rowToOrder);

  res.json({
    orders,
    count: totalCount,
    pageSize,
    pageNumber,
    hasNextPage: offset + pageSize < totalCount,
  });
});

export default router;
