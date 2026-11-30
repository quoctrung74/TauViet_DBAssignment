import { pool } from "../db/postgres.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerAdminCatalogRoutes(app) {
  app.get(
    "/api/admin/catalog",
    wrap(async (_req, res) => {
      const [trips, employees] = await Promise.all([
        pool.query(`SELECT c.machuyentau AS "trainId", c.mamactau AS "trainCode", c.trangthai AS status,
                         c.thoigiankhoihanhdukien AS departure, c.thoigianketthucdukien AS arrival,
                         first_stop.name AS "fromName", last_stop.name AS "toName",
                         c.thoigiankhoihanhdukien > (clock_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh') AS future,
                         EXISTS (SELECT 1 FROM public.phancongphucvu p
                                 WHERE p.machuyentau=c.machuyentau) AS "hasAssignments"
                  FROM public.chuyentau c
                  LEFT JOIN LATERAL (
                    SELECT n.tennhaga AS name FROM public.gatrongchuyen g JOIN public.nhaga n USING (manhaga)
                    WHERE g.machuyentau=c.machuyentau ORDER BY g.thutuga LIMIT 1
                  ) first_stop ON true
                  LEFT JOIN LATERAL (
                    SELECT n.tennhaga AS name FROM public.gatrongchuyen g JOIN public.nhaga n USING (manhaga)
                    WHERE g.machuyentau=c.machuyentau ORDER BY g.thutuga DESC LIMIT 1
                  ) last_stop ON true
                  ORDER BY c.thoigiankhoihanhdukien,c.machuyentau`),
        pool.query(`SELECT nv.cccd, concat_ws(' ',n.ho,n.tengiua,n.ten) AS "employeeName",
                         jsonb_agg(jsonb_build_object('id',v.mavaitro,'name',v.tenvaitro)
                           ORDER BY v.tenvaitro) AS roles
                  FROM public.nhanvien nv JOIN public.nguoidung n USING (cccd)
                  JOIN public.damnhan d USING (cccd) JOIN public.vaitronhanvien v USING (mavaitro)
                  GROUP BY nv.cccd,n.ho,n.tengiua,n.ten ORDER BY "employeeName",nv.cccd`),
      ]);
      res.json({ trips: trips.rows, employees: employees.rows });
    }),
  );
}
