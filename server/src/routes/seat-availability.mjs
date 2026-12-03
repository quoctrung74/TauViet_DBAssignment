import { getSeats } from "../controllers/seat-availability.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerSeatAvailabilityRoutes(app) {
  app.get("/api/trips/:trainId/seats", wrap(getSeats));
}
