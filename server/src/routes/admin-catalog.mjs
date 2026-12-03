import { getAdminCatalog } from "../controllers/admin-catalog.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerAdminCatalogRoutes(app) {
  app.get("/api/admin/catalog", wrap(getAdminCatalog));
}
