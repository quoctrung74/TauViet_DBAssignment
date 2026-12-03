import { useEffect, useState } from "react";
import { findTrips, getSeats } from "../../models/booking/bookingApi";
import type { OrderItem, ReplacementSeat } from "../../models/tickets/ticketModels";

export function useReplacementTrip(
  item: OrderItem,
  onChange: (target: ReplacementSeat | null) => void,
) {
  const [date, setDate] = useState(item.departure.slice(0, 10));
  const [trainId, setTrainId] = useState("");
  const [seat, setSeat] = useState("");
  const [trips, setTrips] = useState<Awaited<ReturnType<typeof findTrips>>["trips"]>([]);
  const [seats, setSeats] = useState<Awaited<ReturnType<typeof getSeats>>["seats"]>([]);
  const [tripMessage, setTripMessage] = useState("");
  const [seatMessage, setSeatMessage] = useState("");
  const { fromId: from, toId: to } = item;
  useEffect(() => {
    if (!date) return;
    let active = true;
    setTripMessage("Đang tìm chuyến…");
    findTrips({ from, to, date })
      .then(({ trips }) => {
        if (!active) return;
        const future = trips.filter(
          (t) => new Date(t.ThoiGianDiDuKien.replace(" ", "T") + "+07:00").getTime() > Date.now(),
        );
        setTrips(future);
        setTripMessage(future.length ? "" : "Không có chuyến phù hợp trong ngày này.");
      })
      .catch((e: Error) => {
        if (active) setTripMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, [date, from, to]);
  useEffect(() => {
    if (!trainId) return;
    let active = true;
    setSeatMessage("Đang tìm chỗ trống…");
    getSeats(trainId, { from, to })
      .then(({ seats }) => {
        if (!active) return;
        const available = seats.filter(
          (s) =>
            s.available &&
            !(trainId === item.trainId && s.carNo === item.carNo && s.number === item.seatNo),
        );
        setSeats(available);
        setSeatMessage(available.length ? "" : "Chuyến này không còn chỗ phù hợp.");
      })
      .catch((e: Error) => {
        if (active) setSeatMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, [trainId, from, to, item.trainId, item.carNo, item.seatNo]);
  const changeDate = (value: string) => {
    setDate(value);
    setTrips([]);
    setTripMessage("");
    setTrainId("");
    setSeats([]);
    setSeatMessage("");
    setSeat("");
    onChange(null);
  };
  const changeTrain = (value: string) => {
    setTrainId(value);
    setSeats([]);
    setSeatMessage("");
    setSeat("");
    onChange(null);
  };
  const changeSeat = (value: string) => {
    setSeat(value);
    const choice = seats.find((s) => `${s.carNo}:${s.number}` === value);
    onChange(choice ? { trainId, carNo: choice.carNo, seatNo: choice.number } : null);
  };
  return {
    date,
    trainId,
    seat,
    trips,
    seats,
    tripMessage,
    seatMessage,
    changeDate,
    changeTrain,
    changeSeat,
  };
}
