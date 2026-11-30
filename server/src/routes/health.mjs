import { pool } from "../db/postgres.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerHealthRoutes(app) {
  app.get(
    ["/api", "/api/health"],
    wrap(async (_req, res) => {
      const [dbResult, routinesResult, triggersResult] = await Promise.all([
        pool.query(`SELECT current_database() AS db, (SELECT count(*)::int FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE') AS tables,
      (SELECT count(*)::int FROM public.chuyentau) AS trips,
      (SELECT count(*)::int FROM public.toatau) AS cars,
      (SELECT count(*)::int FROM public.cho) AS seats`),
        pool.query(
          `SELECT proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND proname=ANY($1::text[])`,
          [
            [
              "sp_tim_chuyen_tau",
              "sp_tong_hop_cho_theo_toa",
              "sp_them_phan_cong",
              "sp_sua_phan_cong",
              "sp_xoa_phan_cong",
              "fn_tinh_gia_ve_du_kien",
              "fn_kiem_tra_cho_theo_chang",
            ],
          ],
        ),
        pool.query(
          `SELECT tgname FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND NOT t.tgisinternal AND t.tgenabled<>'D' AND tgname=ANY($1::text[])`,
          [["trg_gtc_kiem_tra_lien_tuc_thoi_gian", "trigger_order_total"]],
        ),
      ]);
      const { db, tables, trips, cars, seats } = dbResult.rows[0];
      res.json({
        ok: true,
        source: "postgresql",
        database: db,
        tables,
        trips,
        cars,
        seats,
        installedRoutines: routinesResult.rows.map((r) => r.proname).sort(),
        enabledTriggers: triggersResult.rows.map((r) => r.tgname).sort(),
      });
    }),
  );
}
