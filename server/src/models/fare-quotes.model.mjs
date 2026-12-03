import { routeNames } from "./booking/trip-segment.mjs";
import { pool } from "../db/postgres.mjs";

export async function quoteFare({ trainId, carNo, seatNo, from, to, passengerType }) {
  const { a, b } = await routeNames(trainId, from, to);
  const { rows } = await pool.query(
    `SELECT sodoan AS "segments", giacoso::numeric AS "base", giamdoituong::numeric AS "discount", thanhtien::numeric AS "total" FROM public.fn_tinh_gia_ve_du_kien($1::varchar,$2::integer,$3::integer,$4::varchar,$5::varchar,$6::varchar)`,
    [trainId, carNo, seatNo, a.name, b.name, passengerType],
  );
  return rows.length
    ? Object.fromEntries(Object.entries(rows[0]).map(([k, v]) => [k, Number(v)]))
    : null;
}
