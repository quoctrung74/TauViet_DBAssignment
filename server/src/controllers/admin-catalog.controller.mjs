import { readAdminCatalog } from "../models/admin-catalog.model.mjs";

export async function getAdminCatalog(_req, res) {
  res.json(await readAdminCatalog());
}
