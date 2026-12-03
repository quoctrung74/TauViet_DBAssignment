import { readHealth } from "../models/health.model.mjs";

export async function getHealth(_req, res) {
  res.json(await readHealth());
}
