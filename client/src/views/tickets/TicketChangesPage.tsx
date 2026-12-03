import { Button, Field, SectionTitle, inputCls } from "../components/ui";
import { useTicketLookup } from "../../controllers/tickets/useTicketLookup";
import { TicketChangeForm } from "./TicketChangeForm";
import { card } from "./ticketStyles";

export function TicketChangesPage({
  orderId,
  onOpen,
}: {
  orderId: string | null;
  onOpen: (v: string) => void;
}) {
  const { input, setInput, id, loaded, openOrder, resetLookup, search } = useTicketLookup(
    orderId,
    onOpen,
  );
  if (id && loaded?.id === id && loaded.items.length)
    return (
      <TicketChangeForm
        key={id}
        orderId={id}
        items={loaded.items}
        onOpen={openOrder}
        onBack={resetLookup}
      />
    );
  return (
    <div className="animate-rise max-w-4xl">
      <SectionTitle eyebrow="Đổi / Trả vé" title="Tra cứu đơn đặt vé" />
      <form
        className={`${card} flex flex-wrap items-end gap-3`}
        onSubmit={(e) => {
          e.preventDefault();
          search();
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
