export interface ShopBarberSummary {
  barberId: string;
  barberName: string;
  joinSlug: string;
  isOpen: boolean;
  waitingCount: number;
  estimatedWaitMinutes: number;
}

export interface ShopStorefrontSummary {
  shopId: string;
  shopName: string;
  shopSlug: string;
  barbers: ShopBarberSummary[];
}
