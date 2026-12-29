export interface HouseAccount {
  id: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  gstin: string | null;
  address: string | null;
  creditLimit: number | null;
  isActive: boolean;
  balance: number;
  ageing: { days30: number; days60: number; older: number };
  lastPaidAt: string | null;
}
