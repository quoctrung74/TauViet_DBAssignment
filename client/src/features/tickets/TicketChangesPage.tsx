import { useEffect, useState } from "react";
import { Button, Field, SectionTitle, inputCls } from "../../components/ui";
import { api } from "../../lib/api";
import { TicketChangeForm } from "./TicketChangeForm";
import { card, type OrderItem } from "./ticketChangeShared";

export function TicketChangesPage({
  orderId,
  onOpen,
}: {
  orderId: string | null;
  onOpen: (v: string) => void;
}) {
  const [input, setInput] = useState("");
  const [id, setId] = useState(orderId || "");
  const [loaded, setLoaded] = useState<{ id: string; items: OrderItem[]; error: string } | null>(
    null,
  );
  useEffect(() => {
    setId(orderId || "");
  }, [orderId]);
  useEffect(() => {
    if (!id) return;
    let active = true;
    api<{ items: OrderItem[] }>(`/orders/${encodeURIComponent(id)}`)
      .then(({ items }) => {
        if (active)
          setLoaded({ id, items, error: items.length ? "" : "Không tìm thấy vé cho mã đơn này." });
      })
      .catch((e: Error) => {
        if (active) setLoaded({ id, items: [], error: e.message });
      });
    return () => {
      active = false;
    };
  }, [id]);
  if (id && loaded?.id === id && loaded.items.length)
    return (
      <TicketChangeForm
        key={id}
        orderId={id}
        items={loaded.items}
        onOpen={(next) => {
          setId(next);
          onOpen(next);
        }}
        onBack={() => {
          setId("");
          setLoaded(null);
          setInput("");
          onOpen("");
        }}
      />
    );
  return (
    <div className="animate-rise max-w-4xl">
      <SectionTitle eyebrow="Đổi / Trả vé" title="Tra cứu đơn đặt vé" />
      <form
        className={`${card} flex flex-wrap items-end gap-3`}
        onSubmit={(e) => {
          e.preventDefault();
          const next = input.trim().toUpperCase();
          if (next) {
            setId(next);
            onOpen(next);
          }
        }}
      >
        <div className="flex-1">
          <Field label="Mã đơn đặt vé">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className={inputCls()}
              placeholder="DD001"
              required
              maxLength={30}
            />
          </Field>
        </div>
        <Button type="submit" disabled={!!id && loaded?.id !== id}>
          Tra cứu
        </Button>
      </form>
      {id && loaded?.id !== id && <p className="text-muted mt-4">Đang tra cứu đơn…</p>}
      {id && loaded?.id === id && loaded.error && (
        <p role="alert" className="text-signal mt-4">
          {loaded.error}
        </p>
      )}
    </div>
  );
}
