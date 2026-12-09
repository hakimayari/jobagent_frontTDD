export interface DashboardSearchStats {
  searchId: number;
  title: string;
  location: string;
  totalOffers: number;
  appliedOffers: number;
  rejectedOffers: number;
  waitingOffers: number;
  notAppliedOffers: number;
}

export interface DashboardStats {
  totalOffers: number;
  appliedOffers: number;
  rejectedOffers: number;
  waitingOffers: number;
  notAppliedOffers: number;
  rejectionRate: number;
  bySearch: DashboardSearchStats[];
}
