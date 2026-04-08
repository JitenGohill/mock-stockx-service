import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";

import db from "./db/connection.js";
import { initializeSchema } from "./db/schema.js";
import { authMiddleware } from "./middleware/auth.js";
import { scenarioMiddleware, resetScenario } from "./middleware/scenario.js";
import listingsRouter from "./routes/listings.js";
import ordersRouter from "./routes/orders.js";
import productsRouter from "./routes/products.js";
import authRouter from "./routes/auth.js";
import scenarioRouter from "./routes/scenario.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize database
initializeSchema();

const app = express();
const PORT = parseInt(process.env.PORT ?? "4002", 10);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // For OAuth token endpoint

// Scenario middleware
app.use(scenarioMiddleware);

// Auth middleware for API routes
app.use("/v2", authMiddleware);

// API routes (matching real StockX API path structure)
app.use("/v2/selling/listings", listingsRouter);
app.use("/v2/selling/orders", ordersRouter);
app.use("/v2/catalog", productsRouter);

// OAuth token endpoint
app.use("/oauth", authRouter);

// Health check
app.get("/v2/health", (_req, res) => {
  res.json({ status: "ok", service: "mock-stockx", timestamp: new Date().toISOString() });
});

// Scenario controller routes
app.use("/__scenario", scenarioRouter);

// Convenience alias: POST /__reset
app.post("/__reset", (_req, res) => {
  const scenario = resetScenario();
  db.exec("DELETE FROM operations");
  db.exec("DELETE FROM listings");
  db.exec("DELETE FROM orders");
  db.exec("DELETE FROM product_variants");
  db.exec("DELETE FROM products");
  console.log("[scenario] Reset: all data cleared, scenario set to happy");
  res.json({ scenario, message: "All data cleared and scenario reset" });
});

// Serve React UI in production (built files)
const uiDistPath = path.resolve(__dirname, "../../ui/dist");
app.use(express.static(uiDistPath));
app.get("{*path}", (req, res, next) => {
  if (req.path.startsWith("/v2") || req.path.startsWith("/oauth") || req.path.startsWith("/__")) {
    next();
    return;
  }
  res.sendFile(path.join(uiDistPath, "index.html"), (err) => {
    if (err) {
      res.status(200).send(`
        <html>
          <body style="font-family: monospace; padding: 40px;">
            <h1>Mock StockX Storefront</h1>
            <p>UI not built yet. Run <code>cd ui && npm run build</code> to build the storefront.</p>
            <p>API is running at <a href="/v2/health">/v2/health</a></p>
          </body>
        </html>
      `);
    }
  });
});

app.listen(PORT, () => {
  console.log(`\n  Mock StockX Service running on http://localhost:${PORT}`);
  console.log(`  API:        http://localhost:${PORT}/v2`);
  console.log(`  OAuth:      http://localhost:${PORT}/oauth/token`);
  console.log(`  Storefront: http://localhost:${PORT}`);
  console.log(`  Scenario:   http://localhost:${PORT}/__scenario\n`);
});
