import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, Field, inputCls } from "../../components/ui";
import { api } from "../../lib/api";
import { refreshStations } from "../../lib/stationApi";
import { getStationCatalogue, subscribeStations } from "../../lib/stationCatalogue";
import { Feedback, displayTime, panel, type EditorProps, type Notice } from "./adminShared";
import { useTripRows } from "./useTripRows";

type Schedule = {
  seq: number;
  stationId: string;
  station: string;
  arrival: string | null;
  departure: string | null;
};

const inputTime = (value: string | null) => value?.replace(" ", "T").slice(0, 19) || "";

export function TrainSchedulePanel({ trip, revision, busy, setBusy, onSaved }: EditorProps) {
  const { rows, loading, error } = useTripRows<Schedule>(trip, revision, "/schedule", "schedule");
  const stations = useSyncExternalStore(subscribeStations, getStationCatalogue);
  const [editor, setEditor] = useState<Schedule | "add" | null>(null);
  const [stationId, setStationId] = useState("");
  const [stationName, setStationName] = useState("");
  const [position, setPosition] = useState("end");
  const [stationError, setStationError] = useState("");
  const [arrival, setArrival] = useState("");
  const [departure, setDeparture] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (editor) formRef.current?.scrollIntoView({ block: "nearest" });
  }, [editor]);
  const adding = editor === "add";
  const selected = adding ? null : editor;
  const newStation = stationId === "new-station";
  const index =
    adding && position === "end"
      ? rows.length
      : rows.findIndex((s) => (adding ? s.stationId === position : s.seq === selected?.seq));
  const seq = adding
    ? position === "end"
      ? (rows[rows.length - 1]?.seq ?? 0) + 1
      : rows[index]?.seq
    : selected?.seq;
  const availableStations = stations.filter(
    (station) =>
      !rows.some(
        (stop) => stop.stationId === station.id || stop.station.trim() === station.name.trim(),
      ),
  );
  const first = index === 0;
  const last = adding
    ? rows.length > 0 && index === rows.length
    : rows.length > 1 && index === rows.length - 1;
  const previous = rows[index - 1];
  const next = rows[adding ? index : index + 1];
  const validNewStop =
    !!stationId &&
    !!seq &&
    seq <= 2147483647 &&
    index >= 0 &&
    (!newStation || !!stationName.trim());

  const openAdd = () => {
    setEditor("add");
    setStationId("");
    setStationName("");
    setPosition("end");
    setArrival("");
    setDeparture("");
    setNotice(null);
    setStationError("");
    void refreshStations().catch((e: Error) => setStationError(e.message));
  };

  const save = async (method: "POST" | "PATCH" | "DELETE", stop?: Schedule) => {
    if (
      method === "DELETE" &&
      !window.confirm(`Xóa ga ${stop?.station} khỏi chuyến ${trip.trainId}?`)
    )
      return;
    const stopData = { arrival: first ? null : arrival, departure: last ? null : departure };
    const payload =
      method === "POST"
        ? {
            ...stopData,
            seq,
            beforeStationId: next?.stationId ?? null,
            ...(newStation ? { stationName } : { stationId }),
          }
        : {
            ...(method === "PATCH" ? stopData : {}),
            seq: stop?.seq,
            previous: {
              stationId: stop?.stationId,
              arrival: stop?.arrival,
              departure: stop?.departure,
            },
          };
    setNotice(null);
    setBusy(true);
    try {
      await api("/schedule", {
        method,
        body: JSON.stringify({ ...payload, trainId: trip.trainId }),
      });
      setEditor(null);
      onSaved();
      setNotice({
        text:
          method === "POST"
            ? "Đã thêm ga vào chuyến."
            : method === "DELETE"
              ? "Đã xóa ga khỏi chuyến."
              : "Đã cập nhật lịch ga.",
      });
    } catch (e) {
      setNotice({ error: true, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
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
                        onClick={() => {
                          setEditor(s);
                          setArrival(inputTime(s.arrival));
                          setDeparture(inputTime(s.departure));
                          setNotice(null);
                        }}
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
            if (adding && validNewStop) void save("POST");
            if (selected && rows[index]?.seq === selected.seq) void save("PATCH", selected);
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
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setEditor(null);
                setNotice(null);
              }}
            >
              Hủy
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
