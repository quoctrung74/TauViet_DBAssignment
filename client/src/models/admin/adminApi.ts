import { api, qs } from "../api";
import type { Catalog } from "./adminModels";

export const getAdminCatalog = () => api<Catalog>("/admin/catalog");

export async function readTripRows<T>(trainId: string, path: string, key: string) {
  const data = await api<Record<string, T[]>>(`${path}?${qs({ trainId })}`);
  return data[key];
}

export const writeCrewAssignment = (method: "POST" | "PUT" | "DELETE", values: object) =>
  api("/assignments", { method, body: JSON.stringify(values) });

export const writeSchedule = (method: "POST" | "PATCH" | "DELETE", values: object) =>
  api("/schedule", { method, body: JSON.stringify(values) });
