import { reserveSeats, releaseSeatHold } from "../models/seat-reservations.model.mjs";

export async function createHold(req, res) {
  const hold = await reserveSeats(req.body || {});
  res.status(201).json(hold);
}

export function deleteHold(req, res) {
  releaseSeatHold(req.params.holdId);
  res.sendStatus(204);
}
