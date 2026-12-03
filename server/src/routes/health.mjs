import { getHealth } from "../controllers/health.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerHealthRoutes(app) {
  app.get(["/api", "/api/health"], wrap(getHealth));
}
