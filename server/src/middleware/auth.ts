import type { Request, Response, NextFunction } from "express";

/**
 * Mock auth middleware — accepts any Bearer token or x-api-key.
 * Logs the token for debugging but does not reject requests.
 */
export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const apiKey = req.headers["x-api-key"];

  if (!authHeader && !apiKey) {
    console.warn(`[auth] No auth on ${req.method} ${req.path}`);
  }

  next();
}
