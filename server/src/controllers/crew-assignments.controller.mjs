import {
  listAssignments,
  insertAssignment,
  updateAssignment,
  removeAssignment,
} from "../models/crew-assignments.model.mjs";
import { bookingError } from "../models/domain-error.mjs";
import { validId } from "../models/input-validation.mjs";

const validCccd = (value) => typeof value === "string" && /^\d{12}$/.test(value);

export async function getCrewAssignments(req, res) {
  res.json({
    source: "postgresql",
    assignments: await listAssignments(String(req.query.trainId || "")),
  });
}

export async function addCrewAssignment(req, res) {
  const { cccd, trainId, roleId } = req.body || {};
  if (!validCccd(cccd) || !validId(trainId, 30) || !validId(roleId, 20))
    throw bookingError("Chọn chuyến, nhân viên và vai trò hợp lệ.");
  await insertAssignment(cccd, trainId, roleId);
  res.status(201).json({ ok: true, procedure: "sp_them_phan_cong" });
}

export async function editCrewAssignment(req, res) {
  const { oldCccd, newCccd, trainId, roleId } = req.body || {};
  if (!validCccd(oldCccd) || !validCccd(newCccd) || !validId(trainId, 30) || !validId(roleId, 20))
    throw bookingError("Chọn phân công, nhân viên và vai trò hợp lệ.");
  await updateAssignment(oldCccd, trainId, newCccd, roleId);
  res.json({ ok: true, procedure: "sp_sua_phan_cong" });
}

export async function deleteCrewAssignment(req, res) {
  const { cccd, trainId } = req.body || {};
  if (!validCccd(cccd) || !validId(trainId, 30)) throw bookingError("Chọn phân công cần xóa.");
  await removeAssignment(cccd, trainId);
  res.json({ ok: true, procedure: "sp_xoa_phan_cong" });
}
