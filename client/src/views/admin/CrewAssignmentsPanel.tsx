import { useCrewAssignments } from "../../controllers/admin/useCrewAssignments";
import { Button, Field, inputCls } from "../components/ui";
import { Feedback, panel } from "./adminShared";
import type { EditorProps } from "../../controllers/admin/editorTypes";
import type { Employee } from "../../models/admin/adminModels";

export function CrewAssignmentsPanel(props: EditorProps & { employees: Employee[] }) {
  const { trip, busy } = props;
  const {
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
  } = useCrewAssignments(props);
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
                  onClick={() => openEdit(a)}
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
            submit();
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
                onChange={(e) => selectRole(e.target.value)}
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
              <Button type="button" variant="ghost" disabled={busy} onClick={cancelEdit}>
                Hủy sửa
              </Button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
