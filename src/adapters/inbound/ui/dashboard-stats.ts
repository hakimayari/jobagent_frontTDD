import type { Job } from '../../../domain/job';
import type { Search } from '../../../domain/search';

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

export function calculateDashboardStats(
  searches: Pick<Search, 'id' | 'title' | 'location'>[],
  jobs: Job[],
): DashboardStats {
  const grouped = new Map<number, DashboardSearchStats>();

  for (const search of searches) {
    grouped.set(search.id, {
      searchId: search.id,
      title: search.title,
      location: search.location,
      totalOffers: 0,
      appliedOffers: 0,
      rejectedOffers: 0,
      waitingOffers: 0,
      notAppliedOffers: 0,
    });
  }

  let appliedOffers = 0;
  let rejectedOffers = 0;

  for (const job of jobs) {
    const searchIds = [...new Set(job.searchIds?.length ? job.searchIds : [job.searchId])];
    for (const searchId of searchIds) {
      let searchStats = grouped.get(searchId);
      if (!searchStats) {
        searchStats = {
          searchId,
          title: `Recherche ${searchId}`,
          location: '',
          totalOffers: 0,
          appliedOffers: 0,
          rejectedOffers: 0,
          waitingOffers: 0,
          notAppliedOffers: 0,
        };
        grouped.set(searchId, searchStats);
      }

      searchStats.totalOffers += 1;
      if (job.appliedAt !== null) {
        searchStats.appliedOffers += 1;
        if (job.rejectedAt !== null) searchStats.rejectedOffers += 1;
      }
    }

    if (job.appliedAt !== null) {
      appliedOffers += 1;
      if (job.rejectedAt !== null) {
        rejectedOffers += 1;
      }
    }
  }

  for (const searchStats of grouped.values()) {
    searchStats.waitingOffers = searchStats.appliedOffers - searchStats.rejectedOffers;
    searchStats.notAppliedOffers = searchStats.totalOffers - searchStats.appliedOffers;
  }

  return {
    totalOffers: jobs.length,
    appliedOffers,
    rejectedOffers,
    waitingOffers: appliedOffers - rejectedOffers,
    notAppliedOffers: jobs.length - appliedOffers,
    rejectionRate: appliedOffers === 0 ? 0 : Math.round((rejectedOffers / appliedOffers) * 100),
    bySearch: [...grouped.values()].sort((first, second) => second.totalOffers - first.totalOffers),
  };
}
