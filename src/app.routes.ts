import type { Routes } from '@angular/router';
import { AppComponent } from './adapters/inbound/ui/app.component';
import { ForgotPasswordComponent } from './adapters/inbound/ui/forgot-password.component';
import { ResetPasswordComponent } from './adapters/inbound/ui/reset-password.component';

export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'search' },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: ':page', component: AppComponent },
  { path: '**', redirectTo: 'search' },
];
