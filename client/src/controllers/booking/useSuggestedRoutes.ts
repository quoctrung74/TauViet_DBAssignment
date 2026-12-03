import { useEffect, useState } from "react";
import { getBookingConfig } from "../../models/booking/bookingApi";

export function useSuggestedRoutes() {
  const [routes, setRoutes] = useState<Awaited<ReturnType<typeof getBookingConfig>>["routes"]>([]);
  useEffect(() => {
    getBookingConfig()
      .then((r) => setRoutes(r.routes))
      .catch(() => setRoutes([]));
  }, []);
  return { routes };
}
