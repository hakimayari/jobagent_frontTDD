import { DecimalPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { DashboardStats } from '../../../domain/dashboard-stats';

const EMPTY_STATS: DashboardStats = {
  totalOffers: 0,
  appliedOffers: 0,
  rejectedOffers: 0,
  waitingOffers: 0,
  notAppliedOffers: 0,
  rejectionRate: 0,
  bySearch: [],
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  @Input() stats: DashboardStats = EMPTY_STATS;
  @Input() loading = false;
  @Input() error = '';

  @Output() refreshRequested = new EventEmitter<void>();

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
