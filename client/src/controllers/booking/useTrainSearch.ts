import { useEffect, useState } from "react";
import { addDays } from "../../lib/format";
import { findTrips, getCarSummary } from "../../models/booking/bookingApi";
import type { Trip } from "../../models/booking/bookingModels";
import { stationById } from "../../models/stationCatalogue";

const minute = (date: string) => {
  const d = new Date(date);
  return d.getHours() * 60 + d.getMinutes();
};

export function useTrainSearch(fromId: string, toId: string, date: string) {
  const [trips, setTrips] = useState<Trip[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const [counts, setCounts] = useState<Record<string, { cars: number; seats: number }>>({});
  const from = stationById(fromId),
    to = stationById(toId);
  useEffect(() => {
    if (!fromId || !toId || !date) {
      setTrips([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    setCounts({});
    findTrips({ from: fromId, to: toId, date })
      .then((data) => {
        if (!active) return;
        const next: Trip[] = data.trips.map((row) => {
          const departAt = String(row.ThoiGianDiDuKien).replace(" ", "T"),
            arriveAt = String(row.ThoiGianDenDuKien).replace(" ", "T");
          const t: Trip = {
            key: row.MaChuyenTau,
            trainId: row.MaChuyenTau,
            trainCode: row.MaMacTau,
            from,
            to,
            date: departAt.slice(0, 10),
            departAt,
            arriveAt,
            depMin: minute(departAt),
            arrMin: minute(arriveAt),
            fromSeq: row.ThuTuGaLen,
            toSeq: row.ThuTuGaXuong,
            status: row.TrangThai,
          };
          return t;
        });
        setTrips(next);
        for (const t of next)
          getCarSummary(t.trainId)
            .then((r) => {
              if (active)
                setCounts((prev) => ({
                  ...prev,
                  [t.trainId]: {
                    cars: r.cars.length,
                    seats: r.cars.reduce((s, c) => s + Number(c.TongSoCho), 0),
                  },
                }));
            })
            .catch(() => {});
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setTrips([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fromId, toId, date]);
  const days = Array.from({ length: 7 }, (_, i) => addDays(date, i - 3));
  return { trips, error, loading, counts, from, to, days };
}
