import { useState } from "react";
import { writeCrewAssignment } from "../../models/admin/adminApi";
import type { Assignment, Employee } from "../../models/admin/adminModels";
import type { EditorProps, Notice } from "./editorTypes";
import { useTripRows } from "./useTripRows";

export function useCrewAssignments({
  trip,
  employees,
  revision,
  busy,
  setBusy,
  onSaved,
}: EditorProps & { employees: Employee[] }) {
  const { rows, loading, error } = useTripRows<Assignment>(
    trip,
    revision,
    "/assignments",
    "assignments",
  );
  const [original, setOriginal] = useState<Assignment | null>(null);
  const [cccd, setCccd] = useState("");
  const [roleId, setRoleId] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const rolesById = new Map(
    employees.flatMap((employee) => employee.roles.map((role) => [role.id, role] as const)),
  );
  const roles = [...rolesById.values()].sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const eligibleEmployees = roleId
    ? employees.filter((employee) => employee.roles.some((role) => role.id === roleId))
    : [];
  const selectedEmployee = eligibleEmployees.find((employee) => employee.cccd === cccd);
  const canSave = !busy && !loading && !error && !!selectedEmployee;
  const editable = trip.future && trip.status === "Sẵn sàng";
  const reset = () => {
    setOriginal(null);
    setCccd("");
    setRoleId("");
  };
  const save = async (method: "POST" | "PUT" | "DELETE", target?: Assignment) => {
    if (
      method === "DELETE" &&
      (!target || !window.confirm(`Xóa phân công của ${target.employeeName} trên ${trip.trainId}?`))
    )
      return;
    const payload =
      method === "DELETE"
        ? { cccd: target?.cccd }
        : method === "PUT"
          ? { oldCccd: original?.cccd, newCccd: cccd, roleId }
          : { cccd, roleId };
    setNotice(null);
    setBusy(true);
    try {
      await writeCrewAssignment(method, { ...payload, trainId: trip.trainId });
      reset();
      onSaved();
      setNotice({
        text:
          method === "POST"
            ? "Đã thêm phân công."
            : method === "PUT"
              ? "Đã cập nhật phân công."
              : "Đã xóa phân công.",
      });
    } catch (e) {
      setNotice({ error: true, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const openEdit = (assignment: Assignment) => {
    setOriginal(assignment);
    setCccd(assignment.cccd);
    setRoleId(assignment.roleId);
    setNotice(null);
  };
  const selectRole = (nextRoleId: string) => {
    setRoleId(nextRoleId);
    if (!selectedEmployee?.roles.some((role) => role.id === nextRoleId)) setCccd("");
  };
  const submit = () => {
    if (canSave) void save(original ? "PUT" : "POST");
  };
  const cancelEdit = () => {
    reset();
    setNotice(null);
  };
  return {
    rows,
    loading,
    error,
    original,
    roleId,
    notice,
    roles,
    eligibleEmployees,
    selectedEmployee,
    canSave,
    editable,
    setCccd,
    save,
    openEdit,
    selectRole,
    submit,
    cancelEdit,
  };
}
