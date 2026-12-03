import type { Trip } from "../../models/admin/adminModels";

export type Notice = { error?: boolean; text: string };

export type EditorProps = {
  trip: Trip;
  revision: number;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onSaved: () => void;
};
