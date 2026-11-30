import cors from "cors";
import express from "express";
import { pool } from "./db/postgres.mjs";
import { registerHealthRoutes } from "./routes/health.mjs";
import { registerTripSearchRoutes } from "./routes/trip-search.mjs";
import { registerSeatReservationRoutes } from "./routes/seat-reservations.mjs";
import { registerSeatAvailabilityRoutes } from "./routes/seat-availability.mjs";
import { registerFareQuoteRoutes } from "./routes/fare-quotes.mjs";
import { registerBookingCheckoutRoutes } from "./routes/booking-checkout.mjs";
import { registerTicketOrderRoutes } from "./routes/ticket-orders.mjs";
import { registerTicketChangeRoutes } from "./routes/ticket-changes.mjs";
import { registerAdminCatalogRoutes } from "./routes/admin-catalog.mjs";
import { registerCrewAssignmentRoutes } from "./routes/crew-assignments.mjs";
import { registerTrainScheduleRoutes } from "./routes/train-schedule.mjs";

const app = express();
app.use(
  cors({
    origin: (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map((s) => s.trim()),
  }),
);
app.use(express.json({ limit: "300kb" }));
app.disable("x-powered-by");
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

registerHealthRoutes(app);
registerTripSearchRoutes(app);
registerSeatReservationRoutes(app);
registerSeatAvailabilityRoutes(app);
registerFareQuoteRoutes(app);
registerBookingCheckoutRoutes(app);
registerTicketOrderRoutes(app);
registerTicketChangeRoutes(app);
registerAdminCatalogRoutes(app);
registerCrewAssignmentRoutes(app);
registerTrainScheduleRoutes(app);
app.use("/api", (_req, res) => res.status(404).json({ error: "API khong ton tai" }));

// Kiem tra ten CSDL truoc khi mo cong API, tranh ghi nham vao btl_tauhoa cu.
async function startServer() {
  const expected = (process.env.EXPECTED_DATABASE || "").trim();
  const result = await pool.query("SELECT current_database() AS name");
  const actual = result.rows[0].name;
  if (expected && actual !== expected)
    throw new Error(
      `Sai database: dang ket noi ${actual}, yeu cau ${expected}. Kiem tra server/.env.`,
    );
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () =>
    console.log(`TauViet API http://localhost:${port}/api | PostgreSQL: ${actual}`),
  );
}
startServer().catch((error) => {
  console.error("Khoi dong Backend that bai:", error.message);
  process.exit(1);
});
