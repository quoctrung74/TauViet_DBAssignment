import { listSeats } from "../models/seat-availability.model.mjs";
import { paramsRequired } from "../models/input-validation.mjs";

export async function getSeats(req, res) {
  const { trainId } = req.params,
    { from, to } = req.query;
  if (!paramsRequired(req.query, ["from", "to"]))
    return res.status(400).json({ error: "Thieu ga len/xuong" });
  res.json({ source: "postgresql:Cho + 2 functions", seats: await listSeats(trainId, from, to) });
}
