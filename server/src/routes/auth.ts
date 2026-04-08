import { Router } from "express";
import type { StockXTokenResponse } from "../types.js";

const router = Router();

// =============================================================================
// POST /oauth/token — Fake OAuth token endpoint
// The real StockX proxy calls accounts.stockx.com/oauth/token
// Our mock just returns a fake token immediately
// =============================================================================

router.post("/token", (_req, res) => {
  const response: StockXTokenResponse = {
    access_token: `mock-access-token-${Date.now()}`,
    expires_in: 86400,
    token_type: "Bearer",
    id_token: `mock-id-token-${Date.now()}`,
    scope: "openid",
  };

  console.log("[auth] Issued mock access token");
  res.json(response);
});

export default router;
