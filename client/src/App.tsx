import { NavBar } from "./components/NavBar";
import { IconArrowLeft, IconArrowRight } from "./components/icons";
import { Button } from "./components/ui";
import { AdminPage } from "./features/admin/AdminPage";
import { BookingProgress } from "./features/booking/BookingProgress";
import { HoldTimer, BookingSummary } from "./features/booking/BookingSummary";
import { TripSearchPage } from "./features/booking/TripSearchPage";
import { paymentReady } from "./features/booking/bookingValidation";
import { BookingSuccessStep } from "./features/booking/steps/BookingSuccessStep";
import { ChooseSeatStep } from "./features/booking/steps/ChooseSeatStep";
import { ChooseTrainStep } from "./features/booking/steps/ChooseTrainStep";
import { PassengerDetailsStep } from "./features/booking/steps/PassengerDetailsStep";
import { PaymentStep } from "./features/booking/steps/PaymentStep";
import { useBookingFlow } from "./features/booking/useBookingFlow";
import { TicketChangesPage } from "./features/tickets/TicketChangesPage";
import { TicketOrdersPage } from "./features/tickets/TicketOrdersPage";
import { vnd } from "./lib/format";

export default function App() {
  const {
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
  } = useBookingFlow();

  const action =
    step === 2
      ? {
          label: seats.length ? `Tiếp tục với ${seats.length} chỗ` : "Chọn ít nhất 1 chỗ",
          disabled: !seats.length || priceLoading || processing,
          onClick: goPassengers,
        }
      : step === 3
        ? {
            label: priceLoading ? "Đang tính giá từ PostgreSQL..." : "Tiếp tục xác nhận",
            disabled: priceLoading,
            onClick: goPayment,
          }
        : step === 4
          ? {
              label: `Thanh toán · ${vnd(total)}`,
              disabled: !paymentReady(pay) || processing || priceLoading,
              onClick: doSubmit,
            }
          : null;
  const actionBtn = action && (
    <div className="space-y-2">
      <Button className="w-full" disabled={action.disabled} onClick={action.onClick}>
        {action.label}
        {!processing && <IconArrowRight width={18} />}
      </Button>
      {step === 4 && (
        <Button className="w-full" variant="ghost" disabled={processing} onClick={failPayment}>
          Thanh toán thất bại
        </Button>
      )}
    </div>
  );
  const inFlow = view === "book" && !done;
  return (
    <div className={`min-h-screen ${inFlow && actionBtn ? "pb-40 lg:pb-16" : "pb-16"}`}>
      <header className="no-print sticky top-0 z-40 bg-paper/85 backdrop-blur-md border-b border-line/70">
        <NavBar view={view} onNavigate={navigate} ticketCount={0} />
        {inFlow && (
          <div className="border-t border-line/70">
            <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-2.5">
              <BookingProgress step={step} onJump={jump} />
            </div>
          </div>
        )}
      </header>
      <main className="max-w-[1200px] mx-auto px-4 md:px-6 pt-6 md:pt-10">
        {flowError && (
          <div className="mb-5 rounded-2xl bg-signal/10 text-signal px-5 py-3.5 text-[14px] font-medium">
            {flowError}
          </div>
        )}
        {view === "home" && (
          <TripSearchPage
            fromId={fromId}
            toId={toId}
            date={date}
            setFrom={setFromId}
            setTo={setToId}
            setDate={setDate}
            onSearch={startSearch}
          />
        )}
        {view === "mine" && (
          <TicketOrdersPage onManage={openOrder} onBook={() => navigate("home")} />
        )}
        {view === "manage" && <TicketChangesPage orderId={manageCode} onOpen={setManageCode} />}
        {view === "admin" && <AdminPage />}
        {view === "book" &&
          (done && trip ? (
            <BookingSuccessStep
              code={code}
              trip={trip}
              seats={seats}
              passengers={passengers}
              contact={contact}
              total={paidTotal}
              onNew={resetFlow}
              onViewMine={() => navigate("mine")}
            />
          ) : (
            <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">
              <div className="min-w-0">
                <button
                  onClick={() => jump(step - 1)}
                  className="no-print inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted hover:text-ink mb-5"
                >
                  <IconArrowLeft width={16} /> Quay lại
                </button>
                {step === 1 && (
                  <ChooseTrainStep
                    fromId={fromId}
                    toId={toId}
                    date={date}
                    setFrom={setFromId}
                    setTo={setToId}
                    setDate={setDate}
                    selected={trip}
                    onSelect={selectTrip}
                  />
                )}
                {step === 2 && trip && (
                  <ChooseSeatStep trip={trip} selected={seats} onToggle={toggleSeat} />
                )}
                {step === 3 && trip && (
                  <PassengerDetailsStep
                    seats={seats}
                    passengers={passengers}
                    setPassenger={setPassenger}
                    contact={contact}
                    setContact={setContact}
                    date={trip.date}
                    showErrors={showErrors}
                  />
                )}
                {step === 4 && <PaymentStep pay={pay} setPay={setPay} total={total} />}
              </div>
              <div className="lg:sticky lg:top-40">
                <BookingSummary
                  trip={step >= 2 ? trip : null}
                  seats={seats}
                  passengers={passengers}
                  onRemoveSeat={step === 2 ? toggleSeat : undefined}
                  hold={hold && <HoldTimer until={hold.expiresAt} />}
                  action={actionBtn}
                />
              </div>
            </div>
          ))}
      </main>
      {inFlow && actionBtn && (
        <div className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur border-t border-line px-4 py-3 flex items-center gap-4">
          <div className="shrink-0">
            <div className="text-[11px] text-muted">Tổng dự kiến</div>
            <div className="font-bold tabular-nums">{vnd(total)}</div>
          </div>
          <div className="flex-1">{actionBtn}</div>
        </div>
      )}
      {processing && (
        <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm grid place-items-center">
          <div className="rounded-3xl bg-card px-10 py-8 text-center">
            <div className="font-semibold">{step === 2 ? "Đang giữ chỗ…" : "Đang thanh toán…"}</div>
          </div>
        </div>
      )}
    </div>
  );
}
