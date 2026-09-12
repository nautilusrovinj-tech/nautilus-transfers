export type DriverRole =
  | "admin"
  | "driver"
  | "dispatcher";

export interface Driver {
  id: string;

  name: string;

  phone: string;

  email: string;

  languages: string;

  role: DriverRole;

  active: boolean;

  isNautilusDriver: boolean;

  baseLocation: string;

  maxPassengers: number;

  vehicleId: string;

  priority: number;
}