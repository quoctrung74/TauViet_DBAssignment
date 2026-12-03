import { getOrders, getOrder } from "../controllers/ticket-orders.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerTicketOrderRoutes(app) {
  app.get("/api/orders", wrap(getOrders));
  app.get("/api/orders/:orderId", wrap(getOrder));
}
