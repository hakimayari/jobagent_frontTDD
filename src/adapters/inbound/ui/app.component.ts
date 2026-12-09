import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, interval } from 'rxjs';
import { JobAgentUseCases } from '../../../application/job-agent.use-cases';
import type { DashboardStats } from '../../../domain/dashboard-stats';
import type { Job } from '../../../domain/job';
import type { Search } from '../../../domain/search';
import { DashboardComponent } from './dashboard.component';
import { JobCardsComponent } from './job-cards.component';
import { isSearchRunComplete } from './search-run-state';

interface PendingSearchRun {
  lastRunAt: string | null;
  observedRunning: boolean;
}

const EMPTY_DASHBOARD_STATS: DashboardStats = {
  totalOffers: 0,
  appliedOffers: 0,
  rejectedOffers: 0,
  waitingOffers: 0,
  notAppliedOffers: 0,
  rejectionRate: 0,
  bySearch: [],
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule, DatePipe, DashboardComponent, JobCardsComponent],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly useCases = inject(JobAgentUseCases);
  private poll?: Subscription;
  private readonly pendingRuns = new Map<number, PendingSearchRun>();
  private readonly offersPageSize = 30;
  private jobsRequestId = 0;
  private dashboardRequestId = 0;
  title = 'développeur web';
  location = 'Lyon';
  busy = false;
  error = '';
  offersError = '';
  searches: Search[] = [];
  jobs: Job[] = [];
  allJobs: Job[] = [];
  allJobsLoading = false;
  offersTotal = 0;
  appliedTotal = 0;
  dashboardStats = EMPTY_DASHBOARD_STATS;
  dashboardLoading = false;
  dashboardError = '';
  selectedId: number | null = null;
  expandedJobId: number | null = null;
  offersPage = 1;
  activeTab: 'search' | 'offers' | 'applied' | 'dashboard' = 'search';
  updatingApplication = new Set<number>();
  updatingRejection = new Set<number>();

  get selected(): Search | undefined {
    return this.searches.find((search) => search.id === this.selectedId);
  }

  get appliedJobs(): Job[] {
    return this.allJobs.filter((job) => job.appliedAt !== null);
  }

  get visibleJobs(): Job[] {
    return this.activeTab === 'applied' ? this.appliedJobs : this.allJobs;
  }

  get visibleJobsTotal(): number {
    return this.activeTab === 'applied' ? this.appliedTotal : this.offersTotal;
  }

  get paginatedJobs(): Job[] {
    return this.visibleJobs;
  }

  get offersPageCount(): number {
    return Math.max(1, Math.ceil(this.visibleJobsTotal / this.offersPageSize));
  }

  ngOnInit(): void {
    void this.refresh(true);
    this.poll = interval(4000).subscribe(() => {
      if (this.pendingRuns.size || this.searches.some((search) => search.status === 'running')) {
        void this.refresh().then(() => this.reloadActiveTab());
      }
    });
  }

  ngOnDestroy(): void {
    this.poll?.unsubscribe();
  }

  private async refresh(first = false): Promise<void> {
    const wasRunning = this.selected?.status === 'running';
    try {
      this.searches = await this.useCases.listSearches();
      if (first && this.searches.length && this.selectedId === null) {
        this.selectedId = this.searches[0].id;
      }
      if (this.selectedId !== null && !this.searches.some((search) => search.id === this.selectedId)) {
        this.selectedId = this.searches[0]?.id ?? null;
      }
      const completedRuns = new Set<number>();
      for (const [id, pending] of this.pendingRuns) {
        const search = this.searches.find((item) => item.id === id);
        if (search?.status === 'running') pending.observedRunning = true;
        if (isSearchRunComplete(search, pending.lastRunAt, pending.observedRunning)) {
          this.pendingRuns.delete(id);
          completedRuns.add(id);
        }
      }
      const running = this.selected?.status === 'running';
      const selectedPending = this.selectedId !== null && this.pendingRuns.has(this.selectedId);
      const selectedCompleted = this.selectedId !== null && completedRuns.has(this.selectedId);
      if (first || wasRunning || running || selectedPending || selectedCompleted) await this.loadJobs();
    } catch {
      this.error = 'Impossible de joindre le serveur. Vérifiez que le backend est lancé.';
    }
  }

  private async loadJobs(): Promise<void> {
    if (this.selectedId === null) {
      this.jobs = [];
      this.expandedJobId = null;
      return;
    }
    try {
      this.jobs = await this.useCases.listJobs(this.selectedId);
      if (!this.jobs.some((job) => job.id === this.expandedJobId)) this.expandedJobId = null;
    } catch {
      this.error = 'Impossible de charger les offres. Réessayez.';
    }
  }

  async launch(): Promise<void> {
    this.busy = true;
    this.error = '';
    try {
      const search = await this.useCases.createSearch(this.title, this.location);
      this.selectedId = search.id;
      this.trackSearchRun(search.id);
      await this.refresh();
      await this.loadJobs();
    } catch {
      this.error = 'Le lancement a échoué. Réessayez.';
    } finally {
      this.busy = false;
    }
  }

  async rerun(search: Search): Promise<void> {
    this.trackSearchRun(search.id);
    try {
      await this.useCases.runSearch(search.id);
      await this.refresh();
    } catch {
      this.pendingRuns.delete(search.id);
      this.error = 'Le lancement a échoué. Réessayez.';
    }
  }

  isRunning(search: Search): boolean {
    return search.status === 'running' || this.pendingRuns.has(search.id);
  }

  select(id: number): void {
    this.selectedId = id;
    this.expandedJobId = null;
    void this.loadJobs();
  }

  async toggleApplication(job: Job): Promise<void> {
    if (this.updatingApplication.has(job.id)) return;
    this.updatingApplication.add(job.id);
    this.error = '';
    this.offersError = '';
    try {
      const updated = await this.useCases.setJobApplicationStatus(job.id, job.appliedAt === null);
      this.jobs = this.jobs.map((item) => item.id === updated.id ? updated : item);
      if (this.activeTab === 'applied' && updated.appliedAt === null) {
        this.allJobs = this.allJobs.filter((item) => item.id !== updated.id);
        this.appliedTotal = Math.max(0, this.appliedTotal - 1);
        void this.loadAllJobs(this.offersPage);
      } else {
        this.allJobs = this.allJobs.map((item) => item.id === updated.id ? updated : item);
      }
    } catch {
      const message = 'Impossible de modifier le statut de candidature. Réessayez.';
      if (this.activeTab === 'search') this.error = message;
      else this.offersError = message;
    } finally {
      this.updatingApplication.delete(job.id);
    }
  }

  async toggleRejection(job: Job): Promise<void> {
    if (job.appliedAt === null || this.updatingRejection.has(job.id)) return;
    this.updatingRejection.add(job.id);
    this.offersError = '';
    try {
      const updated = await this.useCases.setJobRejectionStatus(job.id, job.rejectedAt === null);
      this.jobs = this.jobs.map((item) => item.id === updated.id ? updated : item);
      this.allJobs = this.allJobs.map((item) => item.id === updated.id ? updated : item);
    } catch {
      this.offersError = 'Impossible de modifier le statut de refus. Réessayez.';
    } finally {
      this.updatingRejection.delete(job.id);
    }
  }

  selectTab(tab: 'search' | 'offers' | 'applied' | 'dashboard'): void {
    this.activeTab = tab;
    this.expandedJobId = null;
    if (tab === 'dashboard') {
      void this.loadDashboardStats();
    } else if (tab !== 'search') {
      this.offersPage = 1;
      void this.loadAllJobs(1);
    }
  }

  async goToOffersPage(page: number): Promise<void> {
    if (!Number.isInteger(page) || page < 1 || page > this.offersPageCount) return;
    if (page === this.offersPage || this.allJobsLoading) return;
    this.expandedJobId = null;
    await this.loadAllJobs(page);
  }

  async loadAllJobs(page = this.offersPage): Promise<void> {
    if (this.activeTab !== 'offers' && this.activeTab !== 'applied') return;
    const requestId = ++this.jobsRequestId;
    const appliedOnly = this.activeTab === 'applied';
    this.allJobsLoading = true;
    this.offersError = '';
    try {
      let result = await this.useCases.listAllJobs(page, this.offersPageSize, appliedOnly);
      if (requestId !== this.jobsRequestId) return;
      if (result.totalPages !== null && page > result.totalPages) {
        result = await this.useCases.listAllJobs(result.totalPages, this.offersPageSize, appliedOnly);
      } else if (page > 1 && result.items.length === 0 && result.totalPages === null) {
        const firstPage = await this.useCases.listAllJobs(1, this.offersPageSize, appliedOnly);
        if (requestId !== this.jobsRequestId) return;
        if (firstPage.total !== null) {
          if (appliedOnly) this.appliedTotal = firstPage.total;
          else this.offersTotal = firstPage.total;
        }
        if (firstPage.totalPages !== null && page > firstPage.totalPages) {
          result = await this.useCases.listAllJobs(firstPage.totalPages, this.offersPageSize, appliedOnly);
        }
      }
      if (requestId !== this.jobsRequestId) return;
      this.allJobs = result.items;
      this.offersPage = result.page;
      if (result.total !== null) {
        if (appliedOnly) this.appliedTotal = result.total;
        else this.offersTotal = result.total;
      }
      if (!this.allJobs.some((job) => job.id === this.expandedJobId)) this.expandedJobId = null;
    } catch {
      if (requestId === this.jobsRequestId) {
        this.offersError = 'Impossible de charger les offres. Réessayez.';
      }
    } finally {
      if (requestId === this.jobsRequestId) this.allJobsLoading = false;
    }
  }

  async loadDashboardStats(): Promise<void> {
    const requestId = ++this.dashboardRequestId;
    this.dashboardLoading = true;
    this.dashboardError = '';
    try {
      const stats = await this.useCases.getDashboardStats();
      if (requestId === this.dashboardRequestId) this.dashboardStats = stats;
    } catch {
      if (requestId === this.dashboardRequestId) {
        this.dashboardError = 'Impossible de charger les statistiques. Réessayez.';
      }
    } finally {
      if (requestId === this.dashboardRequestId) this.dashboardLoading = false;
    }
  }

  async remove(search: Search): Promise<void> {
    if (!confirm(`Supprimer « ${search.title}, ${search.location} » et ses offres ?`)) return;
    try {
      await this.useCases.deleteSearch(search.id);
      this.pendingRuns.delete(search.id);
      await this.refresh(true);
    } catch {
      this.error = 'La suppression a échoué. Réessayez.';
    }
  }

  private trackSearchRun(searchId: number): void {
    const search = this.searches.find((item) => item.id === searchId);
    this.pendingRuns.set(searchId, {
      lastRunAt: search?.lastRunAt ?? null,
      observedRunning: search?.status === 'running',
    });
  }

  private reloadActiveTab(): void {
    if (this.activeTab === 'dashboard') {
      void this.loadDashboardStats();
    } else if (this.activeTab !== 'search') {
      void this.loadAllJobs();
    }
  }
}
