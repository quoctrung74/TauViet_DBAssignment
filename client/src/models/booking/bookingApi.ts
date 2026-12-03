import { api, qs, type ApiQuote } from "../api";
import type { Contact } from "./bookingModels";
import type { PaymentState } from "./bookingValidation";

type Route = { fromId: string; toId: string; fromName: string; toName: string };
type TripRow = {
  MaChuyenTau: string;
  MaMacTau: string;
  ThoiGianDiDuKien: string;
  ThoiGianDenDuKien: string;
  ThuTuGaLen: number;
  ThuTuGaXuong: number;
  TrangThai: string;
};
type SeatRow = {
  carNo: number;
  number: number;
  tier: string | null;
  carTypeId: string;
  carTypeName: string;
  available: boolean;
  price: number;
};
type SeatSelection = { carNo: number; seatNo: number };
type Segment = { from: string; to: string };
type HoldRequest = Segment & { trainId: string; seats: SeatSelection[] };
type QuoteRequest = Segment & SeatSelection & { trainId: string; passengerType: string };
type CheckoutRequest = {
  customer: Contact;
  holdId: string;
  paymentMethod: PaymentState["method"];
  passengers: (SeatSelection & { name: string; document: string; passengerType: string })[];
};
export type PassengerCategory = { id: string; name: string; rate: number };

export const getBookingConfig = () => api<{ firstDate: string | null; routes: Route[] }>("/config");
export const findTrips = (criteria: Segment & { date: string }) =>
  api<{ trips: TripRow[] }>(`/trips?${qs(criteria)}`);
export const getCarSummary = (trainId: string) =>
  api<{ cars: { TongSoCho: number | string }[] }>(`/trips/${encodeURIComponent(trainId)}/cars`);
export const getSeats = (trainId: string, segment: Segment) =>
  api<{ seats: SeatRow[] }>(`/trips/${encodeURIComponent(trainId)}/seats?${qs(segment)}`);
export const getFareQuote = (values: QuoteRequest) =>
  api<{ quote: ApiQuote }>(`/price?${qs(values)}`);
export const getPassengerTypes = () => api<{ types: PassengerCategory[] }>("/passenger-types");
export const reserveSeats = (request: HoldRequest) =>
  api<{ holdId: string; expiresAt: number }>("/holds", {
    method: "POST",
    body: JSON.stringify(request),
  });
export const cancelSeatHold = (holdId: string) => api(`/holds/${holdId}`, { method: "DELETE" });
export const checkoutOrder = (request: CheckoutRequest) =>
  api<{ orderId: string; total: number; status: string }>("/orders", {
    method: "POST",
    body: JSON.stringify(request),
  });
