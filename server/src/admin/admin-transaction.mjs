import { pool } from "../db/postgres.mjs";

// Serialize assignment and timetable changes across API instances.
export async function writeAdmin(run) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL TIME ZONE 'Asia/Ho_Chi_Minh'");
    await client.query("SELECT pg_advisory_xact_lock(22761, 1)");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
