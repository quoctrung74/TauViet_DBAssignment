import { bookingSeatKey, heldSeats, holdDuration, holds } from "../booking/seat-holds.mjs";
import { routeNames } from "../booking/trip-segment.mjs";
import { pool } from "../db/postgres.mjs";
import { randId } from "../db/random-id.mjs";
import { bookingError, wrap } from "../http/api-handler.mjs";
import { paramsRequired } from "../http/input-validation.mjs";

export function registerSeatReservationRoutes(app) {
  app.post(
    "/api/holds",
    wrap(async (req, res) => {
      const { trainId, from, to, seats } = req.body || {};
      if (
        !paramsRequired(req.body || {}, ["trainId", "from", "to"]) ||
        !Array.isArray(seats) ||
        seats.length < 1 ||
        seats.length > 10 ||
        !seats.every(
          (s) =>
            Number.isSafeInteger(s?.carNo) &&
            s.carNo > 0 &&
            Number.isSafeInteger(s?.seatNo) &&
            s.seatNo > 0,
        )
      )
        throw bookingError("Cần chọn chuyến, chặng và từ 1 đến 10 chỗ hợp lệ.");
      const keys = new Set(seats.map(bookingSeatKey));
      if (keys.size !== seats.length) throw bookingError("Có chỗ được chọn nhiều lần.");
      const client = await pool.connect();
      const holdId = randId("DDW", 13);
      let hold;
      try {
        await client.query("BEGIN");
        await client.query("SELECT 1 FROM public.chuyentau WHERE machuyentau=$1 FOR KEY SHARE", [
          trainId,
        ]);
        const { a, b } = await routeNames(trainId, from, to, client);
        const { rows } = await client.query(
          `SELECT g.thoigiandidukien > (clock_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh') AS future,
                c.trangthai = 'Sẵn sàng' AS ready
         FROM public.gatrongchuyen g JOIN public.chuyentau c USING (machuyentau)
         WHERE g.machuyentau=$1 AND g.thutuga=$2`,
          [trainId, a.seq],
        );
        if (!rows[0]?.future || !rows[0].ready)
          throw bookingError("Chuyến này hiện không thể đặt.");
        for (const key of [...keys].sort())
          await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`${trainId}:${key}`]);
        const occupied = await heldSeats(trainId, a.id, b.id, client);
        for (const seat of seats) {
          const { rows } = await client.query(
            "SELECT public.fn_kiem_tra_cho_theo_chang($1,$2,$3,$4,$5) AS ok",
            [trainId, seat.carNo, seat.seatNo, a.name, b.name],
          );
          if (!rows[0].ok || occupied.has(bookingSeatKey(seat)))
            throw bookingError("Một hoặc nhiều chỗ đã được giữ hoặc đã có vé. Vui lòng chọn lại.");
        }
        hold = { trainId, a, b, keys, expiresAt: Date.now() + holdDuration, processing: false };
        holds.set(holdId, hold);
        await client.query("COMMIT");
      } catch (e) {
        holds.delete(holdId);
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
      setTimeout(() => {
        if (!hold.processing) holds.delete(holdId);
      }, holdDuration).unref();
      res.status(201).json({ holdId, expiresAt: hold.expiresAt });
    }),
  );
  app.delete("/api/holds/:holdId", (req, res) => {
    if (!holds.get(req.params.holdId)?.processing) holds.delete(req.params.holdId);
    res.sendStatus(204);
  });
}
