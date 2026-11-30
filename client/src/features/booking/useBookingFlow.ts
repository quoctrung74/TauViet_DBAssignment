import { useCallback, useEffect, useMemo, useState } from "react";
import type { View } from "../../components/NavBar";
import { api, qs, type ApiQuote } from "../../lib/api";
import { todayISO } from "../../lib/format";
import { refreshStations } from "../../lib/stationApi";
import {
  orderTotal,
  seatKey,
  type Contact,
  type Passenger,
  type Seat,
  type Trip,
} from "./bookingModels";
import {
  paymentReady,
  validateContact,
  validatePassenger,
  type PaymentState,
} from "./bookingValidation";

const emptyPax = (): Passenger => ({
  fullName: "",
  type: "DT01",
  typeName: "Người lớn",
  idNumber: "",
  birthDate: "",
});
const emptyContact = (): Contact => ({
  fullName: "",
  phone: "",
  email: "",
  cccd: "",
  birthDate: "",
  gender: "",
});
const emptyPay = (): PaymentState => ({
  method: "qr",
  card: { number: "", name: "", exp: "", cvc: "" },
  bank: "",
  agree: false,
});

export function useBookingFlow() {
  const [view, setView] = useState<View>("home"),
    [step, setStep] = useState(1);
  const [fromId, setFromId] = useState(""),
    [toId, setToId] = useState(""),
    [date, setDate] = useState(todayISO());
  const [trip, setTrip] = useState<Trip | null>(null),
    [seats, setSeats] = useState<Seat[]>([]),
    [passengers, setPassengers] = useState<Passenger[]>([]);
  const [contact, setContact] = useState<Contact>(emptyContact),
    [showErrors, setShowErrors] = useState(false);
  const [pay, setPay] = useState<PaymentState>(emptyPay),
    [code, setCode] = useState("");
  const [processing, setProcessing] = useState(false),
    [priceLoading, setPriceLoading] = useState(false),
    [flowError, setFlowError] = useState("");
  const [done, setDone] = useState(false),
    [manageCode, setManageCode] = useState<string | null>(null);
  const [hold, setHold] = useState<{ holdId: string; expiresAt: number } | null>(null);
  const [paidTotal, setPaidTotal] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      refreshStations(),
      api<{ firstDate: string | null; routes: { fromId: string; toId: string }[] }>("/config"),
    ])
      .then(([, config]) => {
        if (!active) return;
        if (config.routes[0]) {
          setFromId(config.routes[0].fromId);
          setToId(config.routes[0].toId);
        }
        if (config.firstDate) setDate(config.firstDate);
      })
      .catch((e) => {
        if (active) setFlowError(`Kết nối PostgreSQL: ${e.message}`);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view, step, done]);
  useEffect(() => {
    setPassengers((prev) => seats.map((_, i) => prev[i] || emptyPax()));
  }, [seats.map(seatKey).join("|")]);
  const seatIds = seats.map(seatKey).join("|"),
    types = passengers.map((p) => p.type).join("|");
  useEffect(() => {
    if (!trip || !seats.length) {
      setPriceLoading(false);
      return;
    }
    let active = true;
    setPriceLoading(true);
    setFlowError("");
    Promise.all(
      seats.map(async (s, i) => {
        const type = passengers[i]?.type || "DT01";
        const result = await api<{ quote: ApiQuote }>(
          `/price?${qs({ trainId: trip.trainId, carNo: s.carNo, seatNo: s.number, from: trip.from.id, to: trip.to.id, passengerType: type })}`,
        );
        return { key: seatKey(s), amount: result.quote.total };
      }),
    )
      .then((quotes) => {
        if (active)
          setSeats((prev) =>
            prev.map((s) => {
              const quote = quotes.find((q) => q.key === seatKey(s));
              return quote ? { ...s, price: quote.amount } : s;
            }),
          );
      })
      .catch((e) => {
        if (active) setFlowError(e.message);
      })
      .finally(() => {
        if (active) setPriceLoading(false);
      });
    return () => {
      active = false;
    };
  }, [trip?.key, trip?.from.id, trip?.to.id, seatIds, types]);
  const total = useMemo(() => orderTotal(seats, passengers), [seats, passengers]);
  const toggleSeat = (s: Seat) =>
    setSeats((prev) =>
      prev.some((x) => seatKey(x) === seatKey(s))
        ? prev.filter((x) => seatKey(x) !== seatKey(s))
        : [...prev, s],
    );
  const selectTrip = (t: Trip) => {
    setTrip(t);
    setSeats([]);
    setPassengers([]);
    setFlowError("");
    setStep(2);
  };
  const goPassengers = async () => {
    if (!trip || !seats.length || processing) return;
    setShowErrors(false);
    setFlowError("");
    setProcessing(true);
    try {
      const reservation = await api<{ holdId: string; expiresAt: number }>("/holds", {
        method: "POST",
        body: JSON.stringify({
          trainId: trip.trainId,
          from: trip.from.id,
          to: trip.to.id,
          seats: seats.map((s) => ({ carNo: s.carNo, seatNo: s.number })),
        }),
      });
      setHold(reservation);
      setStep(3);
    } catch (e) {
      setFlowError((e as Error).message);
    } finally {
      setProcessing(false);
    }
  };
  const goPayment = () => {
    const errors =
      passengers.some((p) => Object.keys(validatePassenger(p, trip?.date || date)).length) ||
      Object.keys(validateContact(contact)).length;
    if (errors) {
      setShowErrors(true);
      setFlowError("Vui lòng nhập đủ thông tin hợp lệ trước khi tiếp tục.");
      return;
    }
    setFlowError("");
    setStep(4);
  };
  const doSubmit = async () => {
    if (!hold || hold.expiresAt <= Date.now() || !paymentReady(pay) || !seats.length || processing)
      return;
    setProcessing(true);
    setFlowError("");
    try {
      const order = await api<{ orderId: string; total: number; status: string }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          customer: { ...contact, phone: contact.phone.trim(), email: contact.email.trim() },
          holdId: hold.holdId,
          paymentMethod: pay.method,
          passengers: seats.map((s, i) => ({
            carNo: s.carNo,
            seatNo: s.number,
            name: passengers[i].fullName,
            document: passengers[i].idNumber,
            passengerType: passengers[i].type,
          })),
        }),
      });
      setCode(order.orderId);
      setPaidTotal(order.total);
      setPay(emptyPay());
      setHold(null);
      setDone(true);
    } catch (e) {
      setFlowError((e as Error).message);
    } finally {
      setProcessing(false);
    }
  };
  const releaseHold = useCallback(() => {
    if (hold) void api(`/holds/${hold.holdId}`, { method: "DELETE" }).catch(() => {});
    setHold(null);
  }, [hold]);
  const resetFlow = useCallback(() => {
    releaseHold();
    setStep(1);
    setTrip(null);
    setSeats([]);
    setPassengers([]);
    setContact(emptyContact());
    setPay(emptyPay());
    setCode("");
    setDone(false);
    setFlowError("");
  }, [releaseHold]);
  useEffect(() => {
    if (!hold || processing) return;
    const timeout = window.setTimeout(
      () => {
        resetFlow();
        setView("home");
        window.alert("Đã hết 10 phút giữ chỗ. Bạn vui lòng chọn lại chuyến.");
      },
      Math.max(0, hold.expiresAt - Date.now()),
    );
    return () => window.clearTimeout(timeout);
  }, [hold, processing, resetFlow]);
  const failPayment = () => {
    resetFlow();
    setView("home");
    window.alert("Thanh toán thất bại. Không có đơn đặt vé nào được ghi nhận.");
  };
  const navigate = (v: View) => {
    if (processing) return;
    if (done || (view === "book" && v !== "book")) resetFlow();
    if (v === "manage") setManageCode(null);
    setView(v);
  };
  const jump = (i: number) => {
    if (processing) return;
    if (i === 0) return navigate("home");
    if (i <= 2) releaseHold();
    setFlowError("");
    setStep(i);
  };

  const startSearch = () => {
    setFlowError("");
    setStep(1);
    setView("book");
  };
  const openOrder = (orderId: string) => {
    setManageCode(orderId);
    setView("manage");
  };
  const setPassenger = (index: number, passenger: Passenger) => {
    setPassengers((prev) => prev.map((current, i) => (i === index ? passenger : current)));
  };

  return {
    view,
    step,
    fromId,
    setFromId,
    toId,
    setToId,
    date,
    setDate,
    trip,
    seats,
    passengers,
    setPassenger,
    contact,
    setContact,
    showErrors,
    pay,
    setPay,
    code,
    processing,
    priceLoading,
    flowError,
    done,
    manageCode,
    setManageCode,
    hold,
    paidTotal,
    total,
    startSearch,
    openOrder,
    toggleSeat,
    selectTrip,
    goPassengers,
    goPayment,
    doSubmit,
    resetFlow,
    failPayment,
    navigate,
    jump,
  };
}
