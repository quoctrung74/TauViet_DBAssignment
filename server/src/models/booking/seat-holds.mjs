import { pool } from "../../db/postgres.mjs";

export const holdDuration = 10 * 60 * 1000;
export const holds = new Map();
export const bookingSeatKey = ({ carNo, seatNo }) => `${carNo}:${seatNo}`;

export async function heldSeats(trainId, a, b, db = pool) {
  const occupied = new Set();
  const active = [...holds.values()].filter(
    (hold) => hold.trainId === trainId && (hold.processing || hold.expiresAt > Date.now()),
  );
  if (!active.length) return occupied;

  // Thứ tự có thể đổi khi điều hành chèn ga. So sánh theo lịch hiện tại và mã ga.
  const { rows } = await db.query(
    `SELECT manhaga AS id, thutuga AS seq
     FROM public.gatrongchuyen WHERE machuyentau=$1 AND manhaga=ANY($2::varchar[])`,
    [trainId, [a, b, ...active.flatMap((hold) => [hold.a.id, hold.b.id])]],
  );
  const positions = new Map(rows.map(({ id, seq }) => [id, seq]));
  const start = positions.get(a);
  const finish = positions.get(b);
  for (const hold of active) {
    if (positions.get(hold.a.id) < finish && start < positions.get(hold.b.id)) {
      for (const key of hold.keys) occupied.add(key);
    }
  }
  return occupied;
}
