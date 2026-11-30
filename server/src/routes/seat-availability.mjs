import { bookingSeatKey, heldSeats } from "../booking/seat-holds.mjs";
import { routeNames } from "../booking/trip-segment.mjs";
import { pool } from "../db/postgres.mjs";
import { wrap } from "../http/api-handler.mjs";
import { paramsRequired } from "../http/input-validation.mjs";

export function registerSeatAvailabilityRoutes(app) {
  app.get(
    "/api/trips/:trainId/seats",
    wrap(async (req, res) => {
      const { trainId } = req.params,
        { from, to } = req.query;
      if (!paramsRequired(req.query, ["from", "to"]))
        return res.status(400).json({ error: "Thieu ga len/xuong" });
      const { a, b } = await routeNames(trainId, from, to);
      // Hai ham 2.4 duoc goi TREN TUNG CHO DUOC LUU TRONG Cho, KHONG sin h random.
      const { rows } = await pool.query(
        `SELECT c.stttoa AS "carNo", c.sttcho AS "number", c.vitritang AS "tier",
      c.trangthai AS "seatStatus", t.maloaitoa AS "carTypeId", lt.tenloaitoa AS "carTypeName",
      public.fn_kiem_tra_cho_theo_chang($1::varchar(30),c.stttoa,c.sttcho,$2::varchar(150),$3::varchar(150)) AS available,
      p.thanhtien::numeric AS "price"
    FROM public.cho c
    JOIN public.toatau t ON t.machuyentau=c.machuyentau AND t.stttoa=c.stttoa
    JOIN public.loaitoa lt ON lt.maloaitoa=t.maloaitoa
    CROSS JOIN LATERAL public.fn_tinh_gia_ve_du_kien($1::varchar,c.stttoa,c.sttcho,$2::varchar,$3::varchar,'DT01'::varchar) p
    WHERE c.machuyentau=$1 ORDER BY c.stttoa,c.sttcho`,
        [trainId, a.name, b.name],
      );
      const occupied = await heldSeats(trainId, a.id, b.id);
      res.json({
        source: "postgresql:Cho + 2 functions",
        seats: rows.map((r) => ({
          ...r,
          available:
            r.available && !occupied.has(bookingSeatKey({ carNo: r.carNo, seatNo: r.number })),
          price: Number(r.price),
        })),
      });
    }),
  );
}
