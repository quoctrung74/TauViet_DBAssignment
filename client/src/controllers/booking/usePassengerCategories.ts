import { useEffect, useState } from "react";
import { getPassengerTypes, type PassengerCategory } from "../../models/booking/bookingApi";

export function usePassengerCategories() {
  const [categories, setCategories] = useState<PassengerCategory[]>([]),
    [loadError, setLoadError] = useState("");
  useEffect(() => {
    getPassengerTypes()
      .then((r) => setCategories(r.types))
      .catch((e) => setLoadError(e.message));
  }, []);
  return { categories, loadError };
}
