import { listCustomerOrders, listOrderItems } from "../models/ticket-orders.model.mjs";

export async function getOrders(req, res) {
  const cccd = String(req.query.customerCccd || "");
  if (!/^\d{12}$/.test(cccd))
    return res.status(400).json({ error: "Nhap CCCD khach hang (12 chu so)" });
  res.json({ source: "postgresql", orders: await listCustomerOrders(cccd) });
}

export async function getOrder(req, res) {
  res.json({ source: "postgresql", items: await listOrderItems(req.params.orderId) });
}
