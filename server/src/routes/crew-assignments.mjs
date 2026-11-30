import { writeAdmin } from "../admin/admin-transaction.mjs";
import { pool } from "../db/postgres.mjs";
import { bookingError, wrap } from "../http/api-handler.mjs";
import { validId } from "../http/input-validation.mjs";

const validCccd = (value) => typeof value === "string" && /^\d{12}$/.test(value);

export function registerCrewAssignmentRoutes(app) {
  app.get(
    "/api/assignments",
    wrap(async (req, res) => {
      const { rows } = await pool.query(
        `SELECT p.cccd, p.machuyentau AS "trainId", p.mavaitro AS "roleId", v.tenvaitro AS "roleName",
              concat_ws(' ',n.ho,n.tengiua,n.ten) AS "employeeName"
       FROM public.phancongphucvu p JOIN public.nguoidung n USING (cccd)
       JOIN public.vaitronhanvien v USING (mavaitro)
       WHERE ($1='' OR p.machuyentau=$1) ORDER BY p.machuyentau,p.cccd`,
        [String(req.query.trainId || "")],
      );
      res.json({ source: "postgresql", assignments: rows });
    }),
  );

  app.post(
    "/api/assignments",
    wrap(async (req, res) => {
      const { cccd, trainId, roleId } = req.body || {};
      if (!validCccd(cccd) || !validId(trainId, 30) || !validId(roleId, 20))
        throw bookingError("Chọn chuyến, nhân viên và vai trò hợp lệ.");
      await writeAdmin((db) =>
        db.query("CALL public.sp_them_phan_cong($1::char(12),$2::varchar(30),$3::varchar(20))", [
          cccd,
          trainId,
          roleId,
        ]),
      );
      res.status(201).json({ ok: true, procedure: "sp_them_phan_cong" });
    }),
  );
  app.put(
    "/api/assignments",
    wrap(async (req, res) => {
      const { oldCccd, newCccd, trainId, roleId } = req.body || {};
      if (
        !validCccd(oldCccd) ||
        !validCccd(newCccd) ||
        !validId(trainId, 30) ||
        !validId(roleId, 20)
      )
        throw bookingError("Chọn phân công, nhân viên và vai trò hợp lệ.");
      await writeAdmin((db) =>
        db.query(
          "CALL public.sp_sua_phan_cong($1::char(12),$2::varchar(30),$3::char(12),$4::varchar(20))",
          [oldCccd, trainId, newCccd, roleId],
        ),
      );
      res.json({ ok: true, procedure: "sp_sua_phan_cong" });
    }),
  );
  app.delete(
    "/api/assignments",
    wrap(async (req, res) => {
      const { cccd, trainId } = req.body || {};
      if (!validCccd(cccd) || !validId(trainId, 30)) throw bookingError("Chọn phân công cần xóa.");
      await writeAdmin((db) =>
        db.query("CALL public.sp_xoa_phan_cong($1::char(12),$2::varchar(30))", [cccd, trainId]),
      );
      res.json({ ok: true, procedure: "sp_xoa_phan_cong" });
    }),
  );
}
