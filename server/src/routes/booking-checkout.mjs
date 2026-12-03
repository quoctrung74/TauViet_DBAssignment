import { getPassengerTypes, createOrder } from "../controllers/booking-checkout.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerBookingCheckoutRoutes(app) {
  app.get("/api/passenger-types", wrap(getPassengerTypes));
  app.post("/api/orders", wrap(createOrder));
}
