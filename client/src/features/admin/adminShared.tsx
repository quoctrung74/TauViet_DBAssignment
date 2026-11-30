export type Trip = {
  trainId: string;
  trainCode: string;
  status: string;
  departure: string;
  arrival: string;
  fromName: string | null;
  toName: string | null;
  future: boolean;
  hasAssignments: boolean;
};
export type Employee = {
  cccd: string;
  employeeName: string;
  roles: { id: string; name: string }[];
};
export type Notice = { error?: boolean; text: string };

export const panel = "rounded-3xl bg-card border border-line p-5 md:p-7";
export const displayTime = (value: string | null) => value?.replace("T", " ").slice(0, 19) || "—";

export type EditorProps = {
  trip: Trip;
  revision: number;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onSaved: () => void;
};

export function Feedback({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return (
    <p
      role={notice.error ? "alert" : "status"}
      className={`rounded-xl px-4 py-3 text-sm ${notice.error ? "bg-signal/10 text-signal" : "bg-moss"}`}
    >
      {notice.text}
    </p>
  );
}
