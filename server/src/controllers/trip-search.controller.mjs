import {
  listStations,
  readBookingConfig,
  findTrips,
  summarizeCars,
} from "../models/trip-search.model.mjs";
import { dayIsValid, paramsRequired } from "../models/input-validation.mjs";

export async function getStations(_req, res) {
  res.json({ source: "postgresql", stations: await listStations() });
}

export async function getBookingConfig(_req, res) {
  res.json(await readBookingConfig());
}

export async function getTrips(req, res) {
  const { from, to, date } = req.query;
  if (!paramsRequired(req.query, ["from", "to", "date"]) || !dayIsValid(date))
    return res.status(400).json({ error: "Can from, to, date=YYYY-MM-DD" });
  const result = await findTrips(from, to, date);
  if (result.problem) return res.status(400).json({ error: result.problem });
  res.json({ source: "sp_tim_chuyen_tau", trips: result.trips });
}

export async function getCarSummary(req, res) {
  res.json({ source: "sp_tong_hop_cho_theo_toa", cars: await summarizeCars(req.params.trainId) });
}
