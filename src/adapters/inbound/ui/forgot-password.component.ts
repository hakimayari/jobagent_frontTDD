import { Component, Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { AuthenticationPort } from '../../../application/ports/authentication.port';
import { AUTHENTICATION_PORT } from '../../outbound/http/authentication.token';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
  email = '';
  busy = false;
  submitted = false;
  error = '';

  constructor(
    @Inject(AUTHENTICATION_PORT) private readonly authentication: AuthenticationPort,
  ) {}

  async submit(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      await this.authentication.requestPasswordReset(this.email.trim());
      this.submitted = true;
    } catch {
      this.error = 'Impossible de traiter la demande pour le moment. Réessayez.';
    } finally {
      this.busy = false;
    }
  }
}
