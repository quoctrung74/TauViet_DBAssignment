import { useState } from "react";
import { listOrders } from "../../models/tickets/ticketApi";
import type { Order } from "../../models/tickets/ticketModels";

export function useTicketOrders() {
  const [cccd, setCccd] = useState(""),
    [orders, setOrders] = useState<Order[]>([]),
    [error, setError] = useState(""),
    [loaded, setLoaded] = useState(false);
  const search = async () => {
    setError("");
    setLoaded(false);
    try {
      const r = await listOrders(cccd);
      setOrders(r.orders);
      setLoaded(true);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return { cccd, setCccd, orders, error, loaded, search };
}
