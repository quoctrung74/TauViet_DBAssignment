import { listPassengerTypes, checkoutOrder } from "../models/booking-checkout.model.mjs";

const checkoutErrorStatuses = { invalid: 400, conflict: 409, expired: 410 };

export async function getPassengerTypes(_req, res) {
  res.json({ source: "postgresql", types: await listPassengerTypes() });
}

export async function createOrder(req, res) {
  const result = await checkoutOrder(req.body || {});
  if (result.problem) {
    return res.status(checkoutErrorStatuses[result.problem]).json({ error: result.error });
  }
  res.status(201).json(result.order);
}
