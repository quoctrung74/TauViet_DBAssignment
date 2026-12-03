import { IconArrowLeft } from "../components/icons";
import { useTicketChange } from "../../controllers/tickets/useTicketChange";
import { Button, SectionTitle } from "../components/ui";
import { vnd } from "../../lib/format";
import { ReplacementTripPicker } from "./ReplacementTripPicker";
import type { OrderItem } from "../../models/tickets/ticketModels";
import { card } from "./ticketStyles";

export function TicketChangeForm({
  orderId,
  items,
  onBack,
  onOpen,
}: {
  orderId: string;
  items: OrderItem[];
  onBack: () => void;
  onOpen: (id: string) => void;
}) {
  const {
    chosen,
    action,
    quote,
    done,
    busy,
    error,
    changed,
    selected,
    canQuote,
    submit,
    net,
    toggleTicket,
    chooseAction,
    chooseTarget,
  } = useTicketChange(orderId, items);
  return (
    <div className="animate-rise max-w-4xl space-y-5">
      <button
        type="button"
        disabled={busy}
        onClick={onBack}
        className="flex gap-2 items-center font-semibold text-muted"
      >
        <IconArrowLeft width={16} /> Tra cứu đặt chỗ khác
      </button>
      <SectionTitle
        eyebrow={`Mã đặt chỗ ${orderId}`}
        title="Đổi hoặc trả vé"
        desc={`Người đặt: ${items[0].customerName}`}
      />
      <section className={card}>
        <h2 className="text-lg font-bold mb-4">1. Chọn vé</h2>
        <div className="space-y-2">
          {items.map((item) => {
            const id = item.ticketId;
            const checked = !!id && chosen.includes(id);
            const cancelled = !!id && changed.includes(id);
            return (
              <label
                key={item.itemNo}
                className={`flex flex-wrap gap-3 items-center rounded-2xl p-4 border ${checked ? "border-ink bg-moss" : "border-line"}`}
              >
                <input
                  type="checkbox"
                  className="size-5 accent-signal"
                  checked={checked}
                  disabled={
                    busy || !item.eligible || cancelled || (!checked && chosen.length >= 10)
                  }
                  onChange={() => toggleTicket(id, checked)}
                />
                <div className="flex-1">
                  <div className="font-semibold">{item.passengerName}</div>
                  <div className="text-sm text-muted">
                    Tàu {item.trainCode} · {item.departure.slice(0, 16)} · Toa {item.carNo} · Chỗ{" "}
                    {item.seatNo}
                  </div>
                </div>
                <span className="font-semibold">{money(item.price)}</span>
                <span className="rounded-full bg-paper px-3 py-1 text-sm">
                  {cancelled
                    ? "Đã hủy"
                    : item.ticketStatus === "Có hiệu lực" && !item.eligible
                      ? "Không thể đổi/trả"
                      : item.ticketStatus || "Chưa phát hành"}
                </span>
              </label>
            );
          })}
        </div>
      </section>
      <section className={`${card} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">2. Chọn thao tác</h2>
          <div className="inline-flex gap-1 rounded-full bg-paper p-1">
            {(["return", "exchange"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={action === value}
                disabled={busy}
                onClick={() => chooseAction(value)}
                className={`rounded-full px-4 py-2 font-semibold ${action === value ? "bg-ink text-paper" : ""}`}
              >
                {value === "return" ? "Trả vé" : "Đổi chuyến"}
              </button>
            ))}
          </div>
        </div>
        {!selected.length && !done.length && (
          <p className="text-muted">Chọn vé còn đủ điều kiện để tiếp tục.</p>
        )}
        {action === "exchange" &&
          selected.map((item) => (
            <ReplacementTripPicker
              key={item.ticketId}
              item={item}
              disabled={busy}
              onChange={(target) => chooseTarget(item.ticketId!, target)}
            />
          ))}
        {error && (
          <p role="alert" className="text-signal">
            {error}
          </p>
        )}
        {!!quote.length && (
          <>
            <ul className="divide-y divide-line border-b border-line">
              {quote.map((r) => (
                <li key={r.ticketId} className="py-3 flex flex-wrap justify-between gap-2">
                  <span className="font-semibold">{r.passengerName}</span>
                  <span className="text-sm text-muted">
                    Vé cũ {money(r.oldPrice)} ·{" "}
                    {action === "exchange" && `Vé mới ${money(r.newPrice)} · `}
                    Phí 10% {money(r.fee)} · {settlementLabel(r.settlement)}{" "}
                    {money(Math.abs(r.settlement))}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div>
                <div className="text-sm text-muted">{settlementLabel(net)} (tổng ròng)</div>
                <div className="text-2xl font-bold">{money(Math.abs(net))}</div>
              </div>
              <Button disabled={busy} onClick={() => void submit(true)}>
                {busy
                  ? "Đang xử lý…"
                  : `Xác nhận ${action === "return" ? "trả" : "đổi"} ${quote.length} vé`}
              </Button>
            </div>
          </>
        )}
        {canQuote && !quote.length && (
          <Button disabled={busy} onClick={() => void submit(false)}>
            {busy ? "Đang tính…" : "Tính phí đổi/trả"}
          </Button>
        )}
        {!!done.length && (
          <div role="status" className="rounded-2xl bg-moss p-4">
            <p className="font-bold">Đã xử lý {done.length} vé</p>
            {done.map((r) => (
              <div key={r.requestId} className="text-sm mt-2">
                {r.passengerName} · Yêu cầu {r.requestId} · {settlementLabel(r.settlement)}{" "}
                {money(Math.abs(r.settlement))}
                {r.replacementOrderId && (
                  <button
                    className="ml-2 underline"
                    type="button"
                    onClick={() => onOpen(r.replacementOrderId!)}
                  >
                    Xem vé mới {r.replacementTicketId}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

const settlementLabel = (amount: number) =>
  amount < 0 ? "Hoàn tiền" : amount > 0 ? "Thu thêm" : "Không chênh lệch";
const money = (amount: number) =>
  Number.isInteger(amount)
    ? vnd(amount)
    : `${amount.toLocaleString("vi-VN", { minimumFractionDigits: 2 })} ₫`;
