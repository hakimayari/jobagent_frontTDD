import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { Job } from '../../../domain/job';
import { toggleExpandedJob } from './job-card-state';

@Component({
  selector: 'app-job-cards',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './job-cards.component.html',
})
export class JobCardsComponent {
  @Input() offers: Job[] = [];
  @Input() expandedJobId: number | null = null;
  @Input() showRejectionAction = false;
  @Input() updatingApplication: ReadonlySet<number> = new Set<number>();
  @Input() updatingRejection: ReadonlySet<number> = new Set<number>();

  @Output() expandedJobIdChange = new EventEmitter<number | null>();
  @Output() applicationStatusChange = new EventEmitter<Job>();
  @Output() rejectionStatusChange = new EventEmitter<Job>();

  toggleJob(id: number): void {
    this.expandedJobIdChange.emit(toggleExpandedJob(this.expandedJobId, id));
  }

  isNew(job: Job): boolean {
    return Date.now() - new Date(job.foundAt).getTime() < 24 * 3600 * 1000;
  }
}
