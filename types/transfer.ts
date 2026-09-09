export type TransferStatus =
  | "New"
  | "Confirmed"
  | "Assigned"
  | "In Progress"
  | "Completed"
  | "Cancelled";

export type TransferType =
  | "Arrival"
  | "Departure"
  | "Tour"
  | "Local";

export type PaymentMethod =
  | "Cash"
  | "Invoice";

export interface Transfer {
  id: string;

  transferNumber: string;

  transferType: TransferType;

  clientName: string;
  phone: string;
  email: string;

  date: string;
  time: string;

  pickup: string;
  destination: string;
  flight: string;

  adults: number;
  children: number;

  childSeats: number;
  babySeats: number;
  boosterSeats: number;

  /*
   * Legacy fields
   */
  driver: string;
  vehicle: string;
  partner: string;

  /*
   * Relational fields
   */
  driverId: string;
  vehicleId: string;
  partnerId: string;

  /*
   * Driver ownership
   *
   * true = transfer is operated by a Nautilus driver
   * false = transfer is operated by an external driver
   */
  isNautilusDriver: boolean;

  price: number;

  paymentMethod: PaymentMethod;

  status: TransferStatus;

  notes: string;

  /*
   * Driver completion information
   */
  actualKilometers: number | null;
  driverNote: string;

  fuelLiters: number | null;
  fuelCost: number | null;

  /*
   * Guest communication status
   *
   * These fields are stored in Supabase
   * so the notification status survives
   * page refreshes and new sessions.
   */
  guestWhatsappSent: boolean;
  guestWhatsappSentAt: string | null;

  guestEmailSent: boolean;
  guestEmailSentAt: string | null;
}