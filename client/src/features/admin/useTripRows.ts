import { useEffect, useState } from "react";
import { api, qs } from "../../lib/api";
import type { Trip } from "./adminShared";

export function useTripRows<T>(trip: Trip, revision: number, path: string, key: string) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { trainId } = trip;
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api<Record<string, T[]>>(`${path}?${qs({ trainId })}`)
      .then((data) => {
        if (active) setRows(data[key]);
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [trainId, revision, path, key]);
  return { rows, loading, error };
}
