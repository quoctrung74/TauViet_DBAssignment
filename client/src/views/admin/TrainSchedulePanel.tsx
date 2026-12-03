import { useTrainSchedule } from "../../controllers/admin/useTrainSchedule";
import { Button, Field, inputCls } from "../components/ui";
import { Feedback, displayTime, panel } from "./adminShared";
import type { EditorProps } from "../../controllers/admin/editorTypes";

export function TrainSchedulePanel(props: EditorProps) {
  const { trip, busy } = props;
  const {
    rows,
    loading,
    error,
    editor,
    stationId,
    setStationId,
    stationName,
    setStationName,
    position,
    setPosition,
    stationError,
    arrival,
    setArrival,
    departure,
    setDeparture,
    notice,
    formRef,
    adding,
    selected,
    newStation,
    availableStations,
    first,
    last,
    previous,
    next,
    validNewStop,
    openAdd,
    save,
    openEdit,
    submit,
    cancelEdit,
  } = useTrainSchedule(props);
  return (
    <section className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Điều chỉnh lịch ga · {trip.trainId}</h2>
        <Button variant="dark" disabled={busy || loading || !!error} onClick={openAdd}>
          Thêm ga
        </Button>
      </div>
      {loading && (
        <p role="status" className="text-muted">
          Đang tải lịch ga…
        </p>
      )}
      {error && <Feedback notice={{ error: true, text: error }} />}
      {!loading && !error && !rows.length && <p className="text-muted">Chuyến chưa có lịch ga.</p>}
      {!!rows.length && !error && (
        <div className="overflow-auto max-h-[28rem]">
          <table className="w-full min-w-[560px] text-sm text-left">
            <thead className="sticky top-0 bg-paper">
              <tr>
                {["Ga", "Đến dự kiến", "Đi dự kiến", "Thao tác"].map((title) => (
                  <th key={title} scope="col" className="p-3">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((s) => (
                <tr key={s.seq} className={selected?.seq === s.seq ? "bg-moss" : ""}>
                  <th scope="row" className="p-3">
                    {s.seq}. {s.station}
                  </th>
                  <td className="p-3 whitespace-nowrap">{displayTime(s.arrival)}</td>
                  <td className="p-3 whitespace-nowrap">{displayTime(s.departure)}</td>
                  <td className="p-3">
                    <div className="flex gap-2 whitespace-nowrap">
                      <Button
                        variant="ghost"
                        disabled={busy || loading}
                        onClick={() => openEdit(s)}
                      >
                        Sửa giờ
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-signal"
                        disabled={busy || loading}
                        aria-label={`Xóa ga ${s.station}`}
                        onClick={() => void save("DELETE", s)}
                      >
                        Xóa
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Feedback notice={notice} />
      {editor && (
        <form
          ref={formRef}
          className="scroll-mt-24 border-t border-line pt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <h3 className="font-semibold">
            {adding
              ? "Thêm ga vào lịch chuyến"
              : selected && `${selected.seq}. ${selected.station}`}
          </h3>
          {adding && (
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Nhà ga" error={stationError}>
                <select
                  className={inputCls(!!stationError)}
                  required
                  disabled={busy}
                  value={stationId}
                  onChange={(e) => setStationId(e.target.value)}
                >
                  <option value="">Chọn nhà ga</option>
                  {availableStations.map((station) => (
                    <option key={station.id} value={station.id}>
                      {station.name} · {station.id}
                    </option>
                  ))}
                  <option value="new-station">Nhập tên ga mới…</option>
                </select>
              </Field>
              <Field
                label="Vị trí thêm"
                hint="Khi chèn vào trước một ga, các ga phía sau sẽ tăng thứ tự thêm 1."
              >
                <select
                  className={inputCls()}
                  disabled={busy}
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                >
                  {rows.map((stop, i) => (
                    <option key={stop.seq} value={stop.stationId}>
                      {i === 0 ? "Đầu chuyến · trước" : "Trước"} {stop.station}
                    </option>
                  ))}
                  <option value="end">{rows.length ? "Cuối chuyến" : "Ga đầu tiên"}</option>
                </select>
              </Field>
              {newStation && (
                <Field label="Tên ga mới">
                  <input
                    className={inputCls()}
                    required
                    maxLength={150}
                    disabled={busy}
                    value={stationName}
                    onChange={(e) => setStationName(e.target.value)}
                  />
                </Field>
              )}
            </div>
          )}
          <div className="text-sm text-muted">
            {previous && (
              <p>
                Ga trước · {previous.station} rời lúc{" "}
                {displayTime(
                  adding && last ? (previous.departure ?? previous.arrival) : previous.departure,
                )}
              </p>
            )}
            {next && (
              <p>
                Ga sau · {next.station} đến lúc{" "}
                {displayTime(adding && first ? (next.arrival ?? next.departure) : next.arrival)}
              </p>
            )}
            {adding && rows.length > 0 && (first || last) ? (
              <p>
                Thêm ở đầu hoặc cuối sẽ cập nhật khung giờ chuyến và giờ dự kiến tại ga liền kề.
              </p>
            ) : (
              (first || last) && (
                <p>Lưu giờ tại ga đầu hoặc ga cuối sẽ cập nhật khung giờ của cả chuyến.</p>
              )
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Đến dự kiến (giờ Việt Nam)">
              {first ? (
                <p className="text-sm text-muted">Ga đầu không có giờ đến.</p>
              ) : (
                <input
                  className={inputCls()}
                  type="datetime-local"
                  step={1}
                  required
                  disabled={busy}
                  value={arrival}
                  onChange={(e) => setArrival(e.target.value)}
                />
              )}
            </Field>
            <Field label="Đi dự kiến (giờ Việt Nam)">
              {last ? (
                <p className="text-sm text-muted">Ga cuối không có giờ đi.</p>
              ) : (
                <input
                  className={inputCls()}
                  type="datetime-local"
                  step={1}
                  required
                  disabled={busy}
                  value={departure}
                  onChange={(e) => setDeparture(e.target.value)}
                />
              )}
            </Field>
          </div>
          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={busy || loading || !!error || (adding && !validNewStop)}
            >
              {adding ? "Lưu ga mới" : "Lưu lịch ga"}
            </Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={cancelEdit}>
              Hủy
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
