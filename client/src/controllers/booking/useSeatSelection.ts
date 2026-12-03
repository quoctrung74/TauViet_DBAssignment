import { useEffect, useMemo, useState } from "react";
import { getSeats } from "../../models/booking/bookingApi";
import { seatKey, type Car, type Seat, type Trip } from "../../models/booking/bookingModels";

const MAX_SEATS = 10;

export function useSeatSelection(trip: Trip, selected: Seat[], onToggle: (s: Seat) => void) {
  const [cars, setCars] = useState<Car[]>([]),
    [carNo, setCarNo] = useState(1),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [warning, setWarning] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getSeats(trip.trainId, { from: trip.from.id, to: trip.to.id })
      .then((result) => {
        if (!active) return;
        const grouped = new Map<number, Car>();
        result.seats.forEach((item) => {
          const type =
            item.carTypeId === "LT01"
              ? "seat"
              : item.carTypeId === "LT02"
                ? "k4"
                : item.carTypeId === "LT03"
                  ? "k6"
                  : "other";
          const s: Seat = {
            carNo: item.carNo,
            number: item.number,
            carType: type,
            carTypeName: item.carTypeName,
            tier: item.tier ? Number(item.tier) : undefined,
            price: item.price,
            taken: !item.available,
          };
          if (!grouped.has(item.carNo))
            grouped.set(item.carNo, {
              no: item.carNo,
              type,
              name: item.carTypeName,
              seats: [],
              free: 0,
            });
          const car = grouped.get(item.carNo)!;
          car.seats.push(s);
          if (!s.taken) car.free++;
        });
        const list = [...grouped.values()].sort((a, b) => a.no - b.no);
        setCars(list);
        setCarNo(list[0]?.no ?? 1);
      })
      .catch((e) => {
        if (active) {
          setCars([]);
          setError(e.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [trip.trainId, trip.from.id, trip.to.id]);
  const car = useMemo(() => cars.find((c) => c.no === carNo), [cars, carNo]);
  const keys = new Set(selected.map(seatKey));
  const toggle = (s: Seat) => {
    if (s.taken) return;
    if (!keys.has(seatKey(s)) && selected.length >= MAX_SEATS) {
      setWarning("Mỗi lần đặt tối đa 10 chỗ");
      return;
    }
    setWarning("");
    onToggle(s);
  };
  return { cars, carNo, setCarNo, loading, error, warning, car, keys, toggle };
}
