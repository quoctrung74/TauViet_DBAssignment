import { useEffect, useState } from "react";
import { getAdminCatalog } from "../../models/admin/adminApi";
import type { Catalog } from "../../models/admin/adminModels";

export function useAdminPage() {
  const [tab, setTab] = useState<"assignments" | "schedule">("assignments");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [revision, setRevision] = useState(0);
  const [trainId, setTrainId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminCatalog()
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
  return {
    tab,
    setTab,
    catalog,
    catalogError,
    revision,
    trainId,
    setTrainId,
    busy,
    setBusy,
    trips,
    trip,
    assignedTrips,
    reloadCatalog,
  };
}
