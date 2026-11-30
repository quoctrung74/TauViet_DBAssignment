export type Station = { id: string; name: string; region: string; status?: string };
let stations: Station[] = [];
const listeners = new Set<() => void>();
export const getStationCatalogue = () => stations;
export const subscribeStations = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
export const setStationCatalogue = (s: Station[]) => {
  stations = s;
  listeners.forEach((fn) => fn());
};
export const stationById = (id: string) =>
  stations.find((s) => s.id === id) || { id, name: "Chọn ga", region: "" };
