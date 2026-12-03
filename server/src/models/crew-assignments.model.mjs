import { writeAdmin } from "../db/admin-transaction.mjs";
import { pool } from "../db/postgres.mjs";

export async function listAssignments(trainId) {
  const { rows } = await pool.query(
    `SELECT p.cccd, p.machuyentau AS "trainId", p.mavaitro AS "roleId", v.tenvaitro AS "roleName",
        concat_ws(' ',n.ho,n.tengiua,n.ten) AS "employeeName"
 FROM public.phancongphucvu p JOIN public.nguoidung n USING (cccd)
 JOIN public.vaitronhanvien v USING (mavaitro)
 WHERE ($1='' OR p.machuyentau=$1) ORDER BY p.machuyentau,p.cccd`,
    [trainId],
  );
  return rows;
}

export async function insertAssignment(cccd, trainId, roleId) {
  await writeAdmin((db) =>
    db.query("CALL public.sp_them_phan_cong($1::char(12),$2::varchar(30),$3::varchar(20))", [
      cccd,
      trainId,
      roleId,
    ]),
  );
}

export async function updateAssignment(oldCccd, trainId, newCccd, roleId) {
  await writeAdmin((db) =>
    db.query(
      "CALL public.sp_sua_phan_cong($1::char(12),$2::varchar(30),$3::char(12),$4::varchar(20))",
      [oldCccd, trainId, newCccd, roleId],
    ),
  );
}

export async function removeAssignment(cccd, trainId) {
  await writeAdmin((db) =>
    db.query("CALL public.sp_xoa_phan_cong($1::char(12),$2::varchar(30))", [cccd, trainId]),
  );
}
