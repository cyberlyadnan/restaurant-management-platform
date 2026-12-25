import type { MenuItem } from "@/hooks/use-menu";

export interface GuestDish extends Pick<MenuItem, "id" | "name" | "modifierGroups"> {
  description: string | null;
  imageUrl: string | null;
  price: string;
  isVeg: boolean;
  isVegan: boolean;
  spiceLevel: string;
  allergens: string[];
  calories: number | null;
}
export interface GuestMenu {
  orderingEnabled: boolean;
  restaurantName: string;
  logoUrl: string | null;
  branchName: string;
  tableName: string;
  tableSessionToken: string;
  categories: { id: string; name: string; items: GuestDish[] }[];
}
export interface GuestCartLine {
  key: string;
  dish: GuestDish;
  quantity: number;
  modifierIds: string[];
  modifierLabel: string;
  unitPrice: number;
}
export interface GuestOrderingProps {
  qrToken: string;
  menu: GuestMenu;
  cart: GuestCartLine[];
  onCartChange: (cart: GuestCartLine[]) => void;
}
