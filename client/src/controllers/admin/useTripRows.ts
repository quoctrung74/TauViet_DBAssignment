import { useEffect, useState } from "react";
import { readTripRows } from "../../models/admin/adminApi";
import type { Trip } from "../../models/admin/adminModels";

export function useTripRows<T>(trip: Trip, revision: number, path: string, key: string) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { trainId } = trip;
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    readTripRows<T>(trainId, path, key)
      .then((data) => {
        if (active) setRows(data);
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
