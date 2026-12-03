import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { writeSchedule } from "../../models/admin/adminApi";
import type { Schedule } from "../../models/admin/adminModels";
import { refreshStations } from "../../models/stationApi";
import { getStationCatalogue, subscribeStations } from "../../models/stationCatalogue";
import type { EditorProps, Notice } from "./editorTypes";
import { useTripRows } from "./useTripRows";

const inputTime = (value: string | null) => value?.replace(" ", "T").slice(0, 19) || "";

export function useTrainSchedule({ trip, revision, setBusy, onSaved }: EditorProps) {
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
      await writeSchedule(method, { ...payload, trainId: trip.trainId });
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
  const openEdit = (stop: Schedule) => {
    setEditor(stop);
    setArrival(inputTime(stop.arrival));
    setDeparture(inputTime(stop.departure));
    setNotice(null);
  };
  const submit = () => {
    if (adding && validNewStop) void save("POST");
    if (selected && rows[index]?.seq === selected.seq) void save("PATCH", selected);
  };
  const cancelEdit = () => {
    setEditor(null);
    setNotice(null);
  };
  return {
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
  };
}
