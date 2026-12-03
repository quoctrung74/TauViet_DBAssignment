import { useState } from "react";
import { Button, Field, inputCls } from "../../components/ui";
import { api } from "../../lib/api";
import { Feedback, panel, type EditorProps, type Employee, type Notice } from "./adminShared";
import { useTripRows } from "./useTripRows";

type Assignment = { cccd: string; employeeName: string; roleId: string; roleName: string };

export function CrewAssignmentsPanel({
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
      await api("/assignments", {
        method,
        body: JSON.stringify({ ...payload, trainId: trip.trainId }),
      });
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
  return (
    <section className={`${panel} space-y-4`}>
      <h2 className="text-xl font-bold">Phân công phục vụ · {trip.trainId}</h2>
      {!editable && (
        <p className="text-sm text-muted">
          Có thể thêm hoặc sửa khi chuyến sẵn sàng và chưa khởi hành.
        </p>
      )}
      {loading && (
        <p role="status" className="text-muted">
          Đang tải phân công…
        </p>
      )}
      {error && <Feedback notice={{ error: true, text: error }} />}
      {!loading && !error && !rows.length && (
        <p className="text-muted">Chuyến chưa có phân công.</p>
      )}
      {!error && (
        <ul className="space-y-2">
          {rows.map((a) => (
            <li
              key={a.cccd}
              className="flex flex-wrap justify-between items-center gap-3 rounded-xl bg-paper p-3"
            >
              <div>
                <b>{a.employeeName}</b>
                <p className="text-sm text-muted">
                  {a.roleName} · {a.cccd}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  disabled={busy || loading || !editable}
                  onClick={() => {
                    setOriginal(a);
                    setCccd(a.cccd);
                    setRoleId(a.roleId);
                    setNotice(null);
                  }}
                >
                  Sửa
                </Button>
                <Button
                  variant="ghost"
                  disabled={busy || loading || !trip.future}
                  onClick={() => void save("DELETE", a)}
                >
                  Xóa
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Feedback notice={notice} />
      {editable && (
        <form
          className="border-t border-line pt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSave) void save(original ? "PUT" : "POST");
          }}
        >
          <h3 className="font-semibold">
            {original ? `Sửa phân công của ${original.employeeName}` : "Thêm phân công"}
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Vai trò phục vụ">
              <select
                className={inputCls()}
                required
                disabled={busy || !roles.length}
                value={roleId}
                onChange={(e) => {
                  const nextRoleId = e.target.value;
                  setRoleId(nextRoleId);
                  if (!selectedEmployee?.roles.some((role) => role.id === nextRoleId)) setCccd("");
                }}
              >
                <option value="">{roles.length ? "Chọn vai trò" : "Chưa có vai trò"}</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nhân viên">
              <select
                className={inputCls()}
                required
                disabled={busy || !eligibleEmployees.length}
                value={selectedEmployee?.cccd ?? ""}
                onChange={(e) => setCccd(e.target.value)}
              >
                <option value="">{roleId ? "Chọn nhân viên" : "Chọn vai trò trước"}</option>
                {eligibleEmployees.map((employee) => (
                  <option key={employee.cccd} value={employee.cccd}>
                    {employee.employeeName} · {employee.cccd}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!canSave}>
              {original ? "Lưu thay đổi" : "Thêm phân công"}
            </Button>
            {original && (
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  reset();
                  setNotice(null);
                }}
              >
                Hủy sửa
              </Button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
