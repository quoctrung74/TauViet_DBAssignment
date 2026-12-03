import { useEffect, useState } from "react";
import { getOrderItems } from "../../models/tickets/ticketApi";
import type { OrderItem } from "../../models/tickets/ticketModels";

export function useTicketLookup(orderId: string | null, onOpen: (v: string) => void) {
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
    getOrderItems(id)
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
  const openOrder = (next: string) => {
    setId(next);
    onOpen(next);
  };
  const resetLookup = () => {
    setId("");
    setLoaded(null);
    setInput("");
    onOpen("");
  };
  const search = () => {
    const next = input.trim().toUpperCase();
    if (next) openOrder(next);
  };
  return { input, setInput, id, loaded, openOrder, resetLookup, search };
}
