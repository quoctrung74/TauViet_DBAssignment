import { createHold, deleteHold } from "../controllers/seat-reservations.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerSeatReservationRoutes(app) {
  app.post("/api/holds", wrap(createHold));
  app.delete("/api/holds/:holdId", deleteHold);
}
