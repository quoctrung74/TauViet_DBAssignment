import {
  quoteTicketChanges,
  confirmTicketChanges,
} from "../controllers/ticket-changes.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerTicketChangeRoutes(app) {
  app.post("/api/orders/:orderId/ticket-changes/quote", wrap(quoteTicketChanges));
  app.post("/api/orders/:orderId/ticket-changes", wrap(confirmTicketChanges));
}
