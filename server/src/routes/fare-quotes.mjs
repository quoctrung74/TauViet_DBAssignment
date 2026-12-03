import { getFareQuote } from "../controllers/fare-quotes.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerFareQuoteRoutes(app) {
  app.get("/api/price", wrap(getFareQuote));
}
