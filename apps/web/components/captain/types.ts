import type { TableStatusDto } from "@nodedr-restaurant/types";
import type { ServiceRequestType } from "@/hooks/use-service-requests";

export interface CaptainTable {
  id: string;
  number: string;
  name: string | null;
  capacity: number;
  status: TableStatusDto;
  statusSince: string | null;
  assignedWaiterId: string | null;
  waiter: string | null;
  orders: {
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    createdAt: string;
    cooking: number;
    ready: { id: string; ticketNumber: string; readyAt: string | null; items: { name: string; quantity: number }[] }[];
  }[];
}
export interface CaptainFloor {
  floors: { id: string; name: string; tables: CaptainTable[] }[];
  calls: { id: string; tableId: string; type: ServiceRequestType; createdAt: string }[];
}
