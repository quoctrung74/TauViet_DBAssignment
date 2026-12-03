import { quoteFare } from "../models/fare-quotes.model.mjs";
import { paramsRequired } from "../models/input-validation.mjs";

export async function getFareQuote(req, res) {
  if (!paramsRequired(req.query, ["trainId", "carNo", "seatNo", "from", "to", "passengerType"]))
    return res.status(400).json({ error: "Thieu tham so tinh gia" });
  res.json({ source: "fn_tinh_gia_ve_du_kien", quote: await quoteFare(req.query) });
}
