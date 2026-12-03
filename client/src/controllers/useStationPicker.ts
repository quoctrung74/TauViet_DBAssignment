import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getStationCatalogue, stationById, subscribeStations } from "../models/stationCatalogue";
import { refreshStations } from "../models/stationApi";
import { normalize } from "../lib/format";

export function useStationPicker(
  value: string,
  exclude: string | undefined,
  onChange: (id: string) => void,
) {
  const stations = useSyncExternalStore(subscribeStations, getStationCatalogue);
  const station = stationById(value);
  const [open, setOpen] = useState(false),
    [q, setQ] = useState(""),
    [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", click);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const list = stations.filter(
    (s) =>
      s.id !== exclude &&
      (normalize(s.name).includes(normalize(q)) || normalize(s.region).includes(normalize(q))),
  );
  const toggle = () => {
    setOpen(!open);
    setQ("");
    setError("");
    void refreshStations().catch((e) => setError(e.message));
  };
  const selectStation = (id: string) => {
    onChange(id);
    setOpen(false);
  };
  return { station, open, q, setQ, error, ref, list, toggle, selectStation };
}
