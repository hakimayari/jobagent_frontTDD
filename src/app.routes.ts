import type { Routes } from '@angular/router';
import { AppComponent } from './adapters/inbound/ui/app.component';

export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'search' },
  { path: ':page', component: AppComponent },
  { path: '**', redirectTo: 'search' },
];
