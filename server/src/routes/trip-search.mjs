import { pool } from "../db/postgres.mjs";
import { wrap } from "../http/api-handler.mjs";
import { dayIsValid, paramsRequired } from "../http/input-validation.mjs";

export function registerTripSearchRoutes(app) {
  app.get(
    "/api/stations",
    wrap(async (_req, res) => {
      const { rows } = await pool.query(
        `SELECT manhaga AS "id", tennhaga AS "name", tinhtp AS "region", trangthai AS "status" FROM public.nhaga ORDER BY tennhaga, manhaga`,
      );
      res.json({ source: "postgresql", stations: rows });
    }),
  );
  app.get(
    "/api/config",
    wrap(async (_req, res) => {
      const [{ rows: dates }, { rows: routes }] = await Promise.all([
        pool.query(
          `SELECT min(thoigiandidukien)::date AS "firstDate", max(thoigiandidukien)::date AS "lastDate" FROM public.gatrongchuyen`,
        ),
        pool.query(`WITH endpoints AS (
      SELECT g.machuyentau, min(g.thutuga) minstt, max(g.thutuga) maxstt FROM public.gatrongchuyen g GROUP BY g.machuyentau
    ) SELECT DISTINCT di.manhaga AS "fromId", den.manhaga AS "toId",
      ndi.tennhaga AS "fromName", nden.tennhaga AS "toName"
      FROM endpoints e
      JOIN public.gatrongchuyen di ON di.machuyentau=e.machuyentau AND di.thutuga=e.minstt
      JOIN public.gatrongchuyen den ON den.machuyentau=e.machuyentau AND den.thutuga=e.maxstt
      JOIN public.nhaga ndi ON ndi.manhaga=di.manhaga
      JOIN public.nhaga nden ON nden.manhaga=den.manhaga
      ORDER BY "fromName", "toName" LIMIT 8`),
      ]);
      res.json({
        source: "postgresql",
        firstDate: dates[0].firstDate,
        lastDate: dates[0].lastDate,
        routes: routes,
      });
    }),
  );

  // Chi doc du lieu tu PostgreSQL. CALL procedure voi refcursor PHAI cung mot connection + transaction.
  app.get(
    "/api/trips",
    wrap(async (req, res) => {
      const { from, to, date } = req.query;
      if (!paramsRequired(req.query, ["from", "to", "date"]) || !dayIsValid(date))
        return res.status(400).json({ error: "Can from, to, date=YYYY-MM-DD" });
      const nextDate = new Date(`${date}T00:00:00Z`);
      nextDate.setUTCDate(nextDate.getUTCDate() + 1);
      const following = nextDate.toISOString().slice(0, 10);
      const client = await pool.connect();
      try {
        const st = await client.query(
          `SELECT manhaga, tennhaga FROM public.nhaga WHERE manhaga = ANY($1::varchar[])`,
          [[from, to]],
        );
        const a = st.rows.find((s) => s.manhaga === from),
          b = st.rows.find((s) => s.manhaga === to);
        if (!a || !b) return res.status(400).json({ error: "Ga di/den khong ton tai trong NhaGa" });
        if (from === to) return res.status(400).json({ error: "Ga di phai khac ga den" });
        await client.query("BEGIN");
        await client.query(
          `CALL public.sp_tim_chuyen_tau($1::varchar(150),$2::varchar(150),$3::timestamp,$4::timestamp,$5::refcursor)`,
          [
            a.tennhaga,
            b.tennhaga,
            `${date} 00:00:00`,
            `${following} 00:00:00`,
            "tauviet_trip_cursor",
          ],
        );
        const cursorResult = await client.query("FETCH ALL FROM tauviet_trip_cursor");
        await client.query("COMMIT");
        res.json({ source: "sp_tim_chuyen_tau", trips: cursorResult.rows });
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }),
  );

  // Duy tri ket qua procedure 2.3.2 cho tung toa, nhung KHONG coi Cho.TrangThai la con trong theo chang.
  app.get(
    "/api/trips/:trainId/cars",
    wrap(async (req, res) => {
      const { trainId } = req.params;
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(`CALL public.sp_tong_hop_cho_theo_toa($1::varchar(30),$2::refcursor)`, [
          trainId,
          "tauviet_car_cursor",
        ]);
        const summary = await client.query("FETCH ALL FROM tauviet_car_cursor");
        await client.query("COMMIT");
        res.json({ source: "sp_tong_hop_cho_theo_toa", cars: summary.rows });
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    }),
  );
}
