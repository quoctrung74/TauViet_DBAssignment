import { pool } from "../../db/postgres.mjs";

export const routeNames = async (trainId, from, to, db = pool) => {
  const { rows } = await db.query(
    `SELECT g.manhaga AS "id", n.tennhaga AS "name", g.thutuga AS "seq"
      FROM public.gatrongchuyen g JOIN public.nhaga n ON n.manhaga=g.manhaga
      WHERE g.machuyentau=$1 AND g.manhaga = ANY($2::varchar[])`,
    [trainId, [from, to]],
  );
  const a = rows.find((r) => r.id === from),
    b = rows.find((r) => r.id === to);
  if (!a || !b || a.seq >= b.seq)
    throw Object.assign(new Error("Ga len va ga xuong khong thuoc chuyen hoac sai chieu."), {
      code: "P0001",
    });
  return { a, b };
};
