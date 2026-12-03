import {
  getStations,
  getBookingConfig,
  getTrips,
  getCarSummary,
} from "../controllers/trip-search.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerTripSearchRoutes(app) {
  app.get("/api/stations", wrap(getStations));
  app.get("/api/config", wrap(getBookingConfig));
  app.get("/api/trips", wrap(getTrips));
  app.get("/api/trips/:trainId/cars", wrap(getCarSummary));
}
