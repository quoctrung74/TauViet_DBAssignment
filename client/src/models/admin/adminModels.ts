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

export type Catalog = { trips: Trip[]; employees: Employee[] };
export type Assignment = { cccd: string; employeeName: string; roleId: string; roleName: string };
export type Schedule = {
  seq: number;
  stationId: string;
  station: string;
  arrival: string | null;
  departure: string | null;
};
