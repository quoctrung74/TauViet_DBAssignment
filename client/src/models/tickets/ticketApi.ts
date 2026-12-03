import { api } from "../api";
import type {
  Order,
  OrderItem,
  ReplacementSeat,
  TicketChangeAction,
  TicketChangeResult,
} from "./ticketModels";

type ChangeRequest = {
  action: TicketChangeAction;
  tickets: ({ ticketId: string | null } & Partial<ReplacementSeat>)[];
  expectedSettlements?: number[];
};

export const listOrders = (cccd: string) =>
  api<{ orders: Order[] }>(`/orders?customerCccd=${encodeURIComponent(cccd)}`);
export const getOrderItems = (orderId: string) =>
  api<{ items: OrderItem[] }>(`/orders/${encodeURIComponent(orderId)}`);
export const changeTickets = (orderId: string, confirm: boolean, request: ChangeRequest) =>
  api<{ results: TicketChangeResult[] }>(
    `/orders/${encodeURIComponent(orderId)}/ticket-changes${confirm ? "" : "/quote"}`,
    { method: "POST", body: JSON.stringify(request) },
  );
