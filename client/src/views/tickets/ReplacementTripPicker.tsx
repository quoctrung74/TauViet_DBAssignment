import { Field, inputCls } from "../components/ui";
import { useReplacementTrip } from "../../controllers/tickets/useReplacementTrip";
import { todayISO } from "../../lib/format";
import type { OrderItem, ReplacementSeat } from "../../models/tickets/ticketModels";

export function ReplacementTripPicker({
  item,
  disabled,
  onChange,
}: {
  item: OrderItem;
  disabled: boolean;
  onChange: (target: ReplacementSeat | null) => void;
}) {
  const {
    date,
    trainId,
    seat,
    trips,
    seats,
    tripMessage,
    seatMessage,
    changeDate,
    changeTrain,
    changeSeat,
  } = useReplacementTrip(item, onChange);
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
            onChange={(e) => changeDate(e.target.value)}
          />
        </Field>
        <Field label="Chuyến thay thế">
          <select
            className={inputCls()}
            value={trainId}
            disabled={!trips.length}
            onChange={(e) => changeTrain(e.target.value)}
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
            onChange={(e) => changeSeat(e.target.value)}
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
