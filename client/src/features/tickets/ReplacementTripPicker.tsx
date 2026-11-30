import { useEffect, useState } from "react";
import { Field, inputCls } from "../../components/ui";
import { api, qs } from "../../lib/api";
import { todayISO } from "../../lib/format";
import type { OrderItem, ReplacementSeat } from "./ticketChangeShared";

type TripOption = { MaChuyenTau: string; MaMacTau: string; ThoiGianDiDuKien: string };
type SeatOption = { carNo: number; number: number; carTypeName: string; available: boolean };

export function ReplacementTripPicker({
  item,
  disabled,
  onChange,
}: {
  item: OrderItem;
  disabled: boolean;
  onChange: (target: ReplacementSeat | null) => void;
}) {
  const [date, setDate] = useState(item.departure.slice(0, 10));
  const [trainId, setTrainId] = useState("");
  const [seat, setSeat] = useState("");
  const [trips, setTrips] = useState<TripOption[]>([]);
  const [seats, setSeats] = useState<SeatOption[]>([]);
  const [tripMessage, setTripMessage] = useState("");
  const [seatMessage, setSeatMessage] = useState("");
  const { fromId: from, toId: to } = item;
  useEffect(() => {
    if (!date) return;
    let active = true;
    setTripMessage("Đang tìm chuyến…");
    api<{ trips: TripOption[] }>(`/trips?${qs({ from, to, date })}`)
      .then(({ trips }) => {
        if (!active) return;
        const future = trips.filter(
          (t) => new Date(t.ThoiGianDiDuKien.replace(" ", "T") + "+07:00").getTime() > Date.now(),
        );
        setTrips(future);
        setTripMessage(future.length ? "" : "Không có chuyến phù hợp trong ngày này.");
      })
      .catch((e: Error) => {
        if (active) setTripMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, [date, from, to]);
  useEffect(() => {
    if (!trainId) return;
    let active = true;
    setSeatMessage("Đang tìm chỗ trống…");
    api<{ seats: SeatOption[] }>(`/trips/${encodeURIComponent(trainId)}/seats?${qs({ from, to })}`)
      .then(({ seats }) => {
        if (!active) return;
        const available = seats.filter(
          (s) =>
            s.available &&
            !(trainId === item.trainId && s.carNo === item.carNo && s.number === item.seatNo),
        );
        setSeats(available);
        setSeatMessage(available.length ? "" : "Chuyến này không còn chỗ phù hợp.");
      })
      .catch((e: Error) => {
        if (active) setSeatMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, [trainId, from, to, item.trainId, item.carNo, item.seatNo]);
  return (
    <fieldset disabled={disabled} className="rounded-2xl border border-line p-4">
      <legend className="px-2 font-semibold">
        {item.passengerName} · {item.ticketId}
      </legend>
      <p className="text-sm text-muted mb-3">
        {item.fromName} → {item.toName}
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Ngày đi mới">
          <input
            className={inputCls()}
            type="date"
            min={todayISO()}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setTrips([]);
              setTripMessage("");
              setTrainId("");
              setSeats([]);
              setSeatMessage("");
              setSeat("");
              onChange(null);
            }}
          />
        </Field>
        <Field label="Chuyến thay thế">
          <select
            className={inputCls()}
            value={trainId}
            disabled={!trips.length}
            onChange={(e) => {
              setTrainId(e.target.value);
              setSeats([]);
              setSeatMessage("");
              setSeat("");
              onChange(null);
            }}
          >
            <option value="">Chọn chuyến</option>
            {trips.map((t) => (
              <option key={t.MaChuyenTau} value={t.MaChuyenTau}>
                {t.MaMacTau} · {t.ThoiGianDiDuKien.slice(11, 16)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Chỗ thay thế">
          <select
            className={inputCls()}
            value={seat}
            disabled={!seats.length}
            onChange={(e) => {
              setSeat(e.target.value);
              const choice = seats.find((s) => `${s.carNo}:${s.number}` === e.target.value);
              onChange(choice ? { trainId, carNo: choice.carNo, seatNo: choice.number } : null);
            }}
          >
            <option value="">Chọn chỗ</option>
            {seats.map((s) => (
              <option key={`${s.carNo}:${s.number}`} value={`${s.carNo}:${s.number}`}>
                Toa {s.carNo} · Chỗ {s.number} · {s.carTypeName}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {(tripMessage || seatMessage) && (
        <p className="text-sm text-muted mt-2">{tripMessage || seatMessage}</p>
      )}
    </fieldset>
  );
}
