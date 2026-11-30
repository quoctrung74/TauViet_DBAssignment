import { useEffect, useState } from "react";
import { Button, Field, SectionTitle, inputCls } from "../../components/ui";
import { api } from "../../lib/api";
import { CrewAssignmentsPanel } from "./CrewAssignmentsPanel";
import { TrainSchedulePanel } from "./TrainSchedulePanel";
import { Feedback, displayTime, panel, type Employee, type Trip } from "./adminShared";

type Catalog = { trips: Trip[]; employees: Employee[] };

const tripLabel = (trip: Trip) =>
  `${trip.trainId} · ${trip.trainCode} · ${trip.departure.slice(0, 10)} · ${trip.fromName ?? "—"} → ${trip.toName ?? "—"}`;

export function AdminPage() {
  const [tab, setTab] = useState<"assignments" | "schedule">("assignments");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [revision, setRevision] = useState(0);
  const [trainId, setTrainId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api<Catalog>("/admin/catalog")
      .then((data) => {
        if (!active) return;
        setCatalog(data);
        setTrainId((current) =>
          data.trips.some((t) => t.trainId === current) ? current : data.trips[0]?.trainId || "",
        );
        setCatalogError("");
      })
      .catch((e: Error) => {
        if (active) setCatalogError(e.message);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  const trips = catalog?.trips ?? [];
  const trip = trips.find((t) => t.trainId === trainId);
  const assignedTrips = trips.filter((t) => t.hasAssignments);
  const reloadCatalog = () => setRevision((n) => n + 1);
  return (
    <div className="animate-rise space-y-5">
      <SectionTitle eyebrow="Quản trị" title="Điều hành chuyến tàu" />
      <nav aria-label="Nghiệp vụ quản trị" className="flex flex-wrap gap-2">
        {(["assignments", "schedule"] as const).map((value) => (
          <Button
            key={value}
            disabled={busy}
            variant={tab === value ? "dark" : "ghost"}
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
          >
            {value === "assignments" ? "Phân công phục vụ" : "Điều chỉnh lịch ga"}
          </Button>
        ))}
      </nav>
      {catalogError && <Feedback notice={{ error: true, text: catalogError }} />}
      {!catalog && !catalogError && (
        <p role="status" className="text-muted">
          Đang tải danh mục…
        </p>
      )}
      <section className={`${panel} space-y-4`}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Chuyến tàu">
            <select
              className={inputCls()}
              value={trainId}
              disabled={busy || !trips.length}
              onChange={(e) => setTrainId(e.target.value)}
            >
              {!trips.length && <option value="">Chưa có chuyến</option>}
              {trips.map((t) => (
                <option key={t.trainId} value={t.trainId}>
                  {tripLabel(t)}
                </option>
              ))}
            </select>
          </Field>
          {tab === "assignments" && (
            <Field label="Chuyến đã phân công">
              <select
                aria-label="Chuyến đã phân công"
                className={inputCls()}
                value={trip?.hasAssignments ? trainId : ""}
                disabled={busy || !assignedTrips.length}
                onChange={(e) => setTrainId(e.target.value)}
              >
                <option value="" disabled>
                  {!catalog
                    ? "Đang tải danh mục…"
                    : assignedTrips.length
                      ? "Chọn chuyến đã phân công"
                      : "Chưa có chuyến được phân công"}
                </option>
                {assignedTrips.map((t) => (
                  <option key={t.trainId} value={t.trainId}>
                    {tripLabel(t)}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        {trip && (
          <p className="text-sm text-muted">
            {trip.status} · {trip.future ? "Chưa khởi hành" : "Đã đến giờ khởi hành"} ·{" "}
            {displayTime(trip.departure)} → {displayTime(trip.arrival)}
          </p>
        )}
        <Button variant="ghost" disabled={busy} onClick={reloadCatalog}>
          Tải lại
        </Button>
      </section>
      {trip &&
        catalog &&
        (tab === "assignments" ? (
          <CrewAssignmentsPanel
            key={trip.trainId}
            trip={trip}
            employees={catalog.employees}
            revision={revision}
            busy={busy}
            setBusy={setBusy}
            onSaved={reloadCatalog}
          />
        ) : (
          <TrainSchedulePanel
            key={trip.trainId}
            trip={trip}
            revision={revision}
            busy={busy}
            setBusy={setBusy}
            onSaved={reloadCatalog}
          />
        ))}
    </div>
  );
}
