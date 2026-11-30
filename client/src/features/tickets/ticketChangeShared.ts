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

export const card = "rounded-3xl bg-card border border-line p-5 md:p-7";
