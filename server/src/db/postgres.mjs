import "dotenv/config";
import pg from "pg";

// PostgreSQL TIMESTAMP WITHOUT TIME ZONE: giu nguyen chuoi ngay-gio tai VN.
pg.types.setTypeParser(1114, (value) => value);
pg.types.setTypeParser(1082, (value) => value);
if (!process.env.DATABASE_URL) {
  console.error("Thieu server/.env: DATABASE_URL");
  process.exit(1);
}
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  max: Number(process.env.DB_POOL_MAX || 10),
  connectionTimeoutMillis: 5000,
});
