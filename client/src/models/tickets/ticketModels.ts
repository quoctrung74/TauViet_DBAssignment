export type OrderItem = {
  itemNo: number;
  passengerName: string;
  customerName: string;
  trainId: string;
  trainCode: string;
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  departure: string;
  carNo: number;
  seatNo: number;
  price: number;
  eligible: boolean;
  ticketId: string | null;
  ticketStatus: string | null;
};
export type ReplacementSeat = { trainId: string; carNo: number; seatNo: number };

export type TicketChangeResult = {
  ticketId: string;
  passengerName: string;
  oldPrice: number;
  newPrice: number;
  fee: number;
  settlement: number;
  requestId?: string;
  replacementTicketId?: string;
  replacementOrderId?: string;
};
export type TicketChangeAction = "return" | "exchange";
export type Order = { orderId: string; date: string; status: string; total: number; items: number };
