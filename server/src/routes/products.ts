import { Router } from "express";
import db from "../db/connection.js";
import type { StockXProduct, StockXProductVariant, StockXProductAttributes } from "../types.js";

const router = Router();

// =============================================================================
// GET /v2/catalog/search — Search products
// =============================================================================

router.get("/search", (req, res) => {
  const query = (req.query.query as string) ?? "";
  const pageSize = Math.min(parseInt(req.query.pageSize as string) || 25, 100);
  const pageNumber = parseInt(req.query.pageNumber as string) || 1;
  const offset = (pageNumber - 1) * pageSize;

  let whereClause = "";
  const params: unknown[] = [];

  if (query) {
    whereClause = "WHERE title LIKE ? OR brand LIKE ? OR style_id LIKE ?";
    const q = `%${query}%`;
    params.push(q, q, q);
  }

  const countRow = db
    .prepare(`SELECT COUNT(*) as count FROM products ${whereClause}`)
    .get(...params) as Record<string, unknown>;
  const totalCount = countRow.count as number;

  const rows = db
    .prepare(`SELECT * FROM products ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, offset) as Record<string, unknown>[];

  const products = rows.map((row) => rowToProduct(row));

  res.json({
    products,
    count: totalCount,
    pageSize,
    pageNumber,
    hasNextPage: offset + pageSize < totalCount,
  });
});

// =============================================================================
// GET /v2/catalog/:productId — Get product
// =============================================================================

router.get("/:productId", (req, res) => {
  const { productId } = req.params;

  const row = db
    .prepare("SELECT * FROM products WHERE product_id = ?")
    .get(productId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({
      statusCode: 404,
      code: "NOT_FOUND",
      message: `Product ${productId} not found`,
    });
    return;
  }

  const product = rowToProduct(row);

  // Fetch variants
  const variantRows = db
    .prepare("SELECT * FROM product_variants WHERE product_id = ?")
    .all(productId) as Record<string, unknown>[];

  product.variants = variantRows.map((v) => ({
    variantId: v.variant_id as string,
    variantName: v.variant_name as string | undefined,
    variantValue: v.variant_value as string | undefined,
  }));

  res.json({ product });
});

// =============================================================================
// GET /v2/catalog/:productId/variants — Get product variants
// =============================================================================

router.get("/:productId/variants", (req, res) => {
  const { productId } = req.params;

  const variantRows = db
    .prepare("SELECT * FROM product_variants WHERE product_id = ?")
    .all(productId) as Record<string, unknown>[];

  const variants: StockXProductVariant[] = variantRows.map((v) => ({
    variantId: v.variant_id as string,
    variantName: v.variant_name as string | undefined,
    variantValue: v.variant_value as string | undefined,
  }));

  res.json({ variants });
});

// =============================================================================
// Helper: row to product
// =============================================================================

function rowToProduct(row: Record<string, unknown>): StockXProduct {
  const attributes: StockXProductAttributes = {
    gender: row.gender as string | null,
    season: row.season as string | null,
    releaseDate: row.release_date as string | null,
    retailPrice: row.retail_price as number | null,
    colorway: row.colorway as string | null,
    color: row.color as string | null,
  };

  return {
    productId: row.product_id as string,
    urlKey: row.url_key as string,
    styleId: row.style_id as string | null,
    productType: row.product_type as string,
    title: row.title as string | null,
    brand: row.brand as string | null,
    productAttributes: attributes,
  };
}

export default router;
