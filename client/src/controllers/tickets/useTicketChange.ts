import { useState } from "react";
import { changeTickets } from "../../models/tickets/ticketApi";
import type {
  OrderItem,
  ReplacementSeat,
  TicketChangeAction,
  TicketChangeResult,
} from "../../models/tickets/ticketModels";

export function useTicketChange(orderId: string, items: OrderItem[]) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [action, setAction] = useState<TicketChangeAction>("return");
  const [targets, setTargets] = useState<Record<string, ReplacementSeat | null>>({});
  const [quote, setQuote] = useState<TicketChangeResult[]>([]);
  const [done, setDone] = useState<TicketChangeResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [changed, setChanged] = useState<string[]>([]);
  const selected = items.filter((item) => item.ticketId && chosen.includes(item.ticketId));
  const canQuote =
    selected.length > 0 &&
    (action === "return" || selected.every((item) => targets[item.ticketId!]));
  const invalidate = () => {
    setQuote([]);
    setError("");
    setDone([]);
  };
  const submit = async (confirm: boolean) => {
    setBusy(true);
    setError("");
    try {
      const data = await changeTickets(orderId, confirm, {
        action,
        tickets: selected.map(({ ticketId }) => ({
          ticketId,
          ...(action === "exchange" && targets[ticketId!]),
        })),
        expectedSettlements: confirm ? quote.map((r) => r.settlement) : undefined,
      });
      if (confirm) {
        setDone(data.results);
        setChanged((prev) => [...prev, ...data.results.map((r) => r.ticketId)]);
        setChosen([]);
        setQuote([]);
        setTargets({});
      } else setQuote(data.results);
    } catch (e) {
      setQuote([]);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const net = quote.reduce((sum, row) => sum + Math.round(row.settlement * 100), 0) / 100;
  const toggleTicket = (id: string | null, checked: boolean) => {
    if (!id) return;
    invalidate();
    setChosen((prev) => (checked ? prev.filter((x) => x !== id) : [...prev, id]));
    setTargets((prev) => ({ ...prev, [id]: null }));
  };
  const chooseAction = (value: TicketChangeAction) => {
    if (action !== value) {
      setAction(value);
      setTargets({});
      invalidate();
    }
  };
  const chooseTarget = (id: string, target: ReplacementSeat | null) => {
    setTargets((prev) => ({ ...prev, [id]: target }));
    invalidate();
  };
  return {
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
  };
}
