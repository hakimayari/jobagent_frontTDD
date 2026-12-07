import { DecimalPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { Job } from '../../../domain/job';
import type { Search } from '../../../domain/search';
import { calculateDashboardStats, type DashboardStats } from './dashboard-stats';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  @Input() searches: Search[] = [];
  @Input() jobs: Job[] = [];
  @Input() loading = false;
  @Input() error = '';

  @Output() refreshRequested = new EventEmitter<void>();

  private statsCache: {
    searches: Search[];
    jobs: Job[];
    stats: DashboardStats;
  } | null = null;

  get stats(): DashboardStats {
    if (
      !this.statsCache
      || this.statsCache.searches !== this.searches
      || this.statsCache.jobs !== this.jobs
    ) {
      this.statsCache = {
        searches: this.searches,
        jobs: this.jobs,
        stats: calculateDashboardStats(this.searches, this.jobs),
      };
    }
    return this.statsCache.stats;
  }

  get statusRows() {
    return [
      { label: 'À postuler', value: this.stats.notAppliedOffers, color: '#94a3b8' },
      { label: 'En attente de réponse', value: this.stats.waitingOffers, color: '#28708b' },
      { label: 'Refusées', value: this.stats.rejectedOffers, color: '#dc2626' },
    ];
  }

  get maxSearchOffers(): number {
    return Math.max(1, ...this.stats.bySearch.map((search) => search.totalOffers));
  }
}
