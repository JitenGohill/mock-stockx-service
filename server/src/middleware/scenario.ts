import type { Request, Response, NextFunction } from "express";

export type ScenarioMode = "happy" | "rate_limited" | "server_error" | "slow" | "not_found";

interface ScenarioState {
  mode: ScenarioMode;
  delayMs: number;
  /** Number of polls before operations transition to SUCCEEDED (default: 2) */
  operationDelay: number;
}

let state: ScenarioState = {
  mode: "happy",
  delayMs: 0,
  operationDelay: 2,
};

export function getScenario(): ScenarioState {
  return { ...state };
}

export function setScenario(partial: Partial<ScenarioState>): ScenarioState {
  if (partial.mode !== undefined) state.mode = partial.mode;
  if (partial.delayMs !== undefined) state.delayMs = partial.delayMs;
  if (partial.operationDelay !== undefined) state.operationDelay = partial.operationDelay;
  return { ...state };
}

export function resetScenario(): ScenarioState {
  state = { mode: "happy", delayMs: 0, operationDelay: 2 };
  return { ...state };
}

/**
 * Scenario middleware — intercepts API requests based on current mode.
 * Skips scenario/reset routes.
 */
export function scenarioMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Don't apply scenario logic to control routes
  if (req.path.startsWith("/__")) {
    next();
    return;
  }

  // Don't apply to non-API routes
  if (!req.path.startsWith("/v2") && !req.path.startsWith("/oauth")) {
    next();
    return;
  }

  switch (state.mode) {
    case "rate_limited":
      res.status(429).json({
        statusCode: 429,
        code: "RATE_LIMITED",
        message: "Rate limit exceeded. Please retry after a few seconds.",
      });
      return;

    case "server_error":
      res.status(500).json({
        statusCode: 500,
        code: "INTERNAL_ERROR",
        message: "Internal server error (scenario mode)",
      });
      return;

    case "not_found":
      res.status(404).json({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "Resource not found (scenario mode)",
      });
      return;

    case "slow":
      setTimeout(next, state.delayMs || 3000);
      return;

    default:
      next();
  }
}
