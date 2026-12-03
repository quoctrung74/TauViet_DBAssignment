import { StationPicker } from "../../components/StationPicker";
import { useTrainSearch } from "../../../controllers/booking/useTrainSearch";
import { IconArrowRight, IconCalendar, IconSwap } from "../../components/icons";
import { SectionTitle } from "../../components/ui";
import type { Trip } from "../../../models/booking/bookingModels";
import { shortDate } from "../../../lib/format";
const displayTime = (date: string) => (date ? date.slice(11, 16) : "--:--");
export function ChooseTrainStep({
  fromId,
  toId,
  date,
  setFrom,
  setTo,
  setDate,
  selected,
  onSelect,
}: {
  fromId: string;
  toId: string;
  date: string;
  setFrom: (v: string) => void;
  setTo: (v: string) => void;
  setDate: (v: string) => void;
  selected: Trip | null;
  onSelect: (t: Trip) => void;
}) {
  const { trips, error, loading, counts, from, to, days } = useTrainSearch(fromId, toId, date);
  return (
    <div className="animate-rise">
      <SectionTitle
        eyebrow="Bước 2 · Chọn chuyến"
        title={`${from.name} → ${to.name}`}
        desc={`${trips.length} chuyến tàu · ${date}`}
      />
      <div className="grid sm:grid-cols-[1fr_auto_1fr_1fr] items-center gap-1 rounded-3xl bg-card border border-line p-2 mb-4">
        <StationPicker compact label="Ga đi" value={fromId} exclude={toId} onChange={setFrom} />
        <button
          onClick={() => {
            setFrom(toId);
            setTo(fromId);
          }}
          aria-label="Đổi chiều"
          className="justify-self-center grid place-items-center size-9 rounded-full border border-line hover:bg-moss transition rotate-90 sm:rotate-0"
        >
          <IconSwap width={16} />
        </button>
        <StationPicker compact label="Ga đến" value={toId} exclude={fromId} onChange={setTo} />
        <label className="block rounded-2xl px-4 py-2.5 hover:bg-ink/[0.03] cursor-pointer sm:border-l sm:border-line">
          <div className="text-[11px] font-bold tracking-[0.16em] uppercase text-muted">
            Ngày đi
          </div>
          <div className="flex gap-2">
            <IconCalendar width={17} className="text-signal" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-transparent outline-none text-lg font-bold w-full"
            />
          </div>
        </label>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
        {days.map((d) => {
          const x = shortDate(d);
          return (
            <button
              key={d}
              onClick={() => setDate(d)}
              className={`shrink-0 w-[76px] py-2.5 rounded-2xl border text-center ${date === d ? "bg-ink text-paper border-ink" : "bg-card border-line"}`}
            >
              <div className="text-[11px]">{x.wd}</div>
              <div className="font-bold">{x.dm}</div>
            </button>
          );
        })}
      </div>
      {loading && (
        <div className="rounded-3xl bg-card border border-line p-6">
          Đang gọi procedure sp_tim_chuyen_tau...
        </div>
      )}
      {error && (
        <div className="rounded-3xl bg-card border border-signal p-6 text-signal">{error}</div>
      )}
      {!loading && !error && trips.length === 0 && (
        <div className="rounded-3xl bg-card border border-line p-6 text-muted">
          Chưa có chuyến cho ngày và cặp ga đã chọn.
        </div>
      )}
      <div className="space-y-3">
        {trips.map((t, i) => {
          const past = new Date(t.departAt).getTime() <= Date.now();
          return (
            <div
              key={t.key}
              style={{ animationDelay: `${i * 50}ms` }}
              className={`animate-rise rounded-3xl border bg-card ${selected?.key === t.key ? "border-ink ring-4 ring-ink/10" : "border-line"} ${past ? "opacity-75" : ""}`}
            >
              <div className="p-5 md:p-6 grid md:grid-cols-[110px_1fr_auto] gap-5 items-center">
                <div>
                  <div className="font-mono font-bold text-2xl">{t.trainCode}</div>
                  <div className="text-[12px] text-muted">{t.trainId}</div>
                </div>
                <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4">
                  <div>
                    <div className="text-[28px] font-bold tabular-nums">
                      {displayTime(t.departAt)}
                    </div>
                    <div className="text-[13px] text-muted">{t.from.name}</div>
                  </div>
                  <div className="h-px bg-line">
                    <div className="text-center text-[11px] text-muted -mt-6">{t.date}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[28px] font-bold tabular-nums">
                      {displayTime(t.arriveAt)}
                    </div>
                    <div className="text-[13px] text-muted">{t.to.name}</div>
                  </div>
                </div>
                <button
                  onClick={() => onSelect(t)}
                  className="h-12 px-5 rounded-full bg-ink text-paper font-semibold flex items-center justify-center gap-2 hover:bg-signal transition"
                >
                  {past ? "Xem dữ liệu chuyến" : "Chọn chuyến"}
                  <IconArrowRight width={17} />
                </button>
              </div>
              <div className="px-6 py-3 border-t border-line text-[13px] text-muted">
                {counts[t.trainId]
                  ? `${counts[t.trainId].cars} toa · ${counts[t.trainId].seats} chỗ`
                  : "Đang lấy dữ liệu toa bằng sp_tong_hop_cho_theo_toa..."}
                {past ? " · Chuyến thuộc dữ liệu lịch sử" : ""}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
