import { changeTickets } from "../models/ticket-changes.model.mjs";

export async function quoteTicketChanges(req, res) {
  const results = await changeTickets(req.params.orderId, req.body || {}, false);
  res.status(200).json({ results });
}

export async function confirmTicketChanges(req, res) {
  const results = await changeTickets(req.params.orderId, req.body || {}, true);
  res.status(201).json({ results });
}
