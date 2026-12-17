import { Component, Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { AuthenticationPort } from '../../../application/ports/authentication.port';
import { AUTHENTICATION_PORT } from '../../outbound/http/authentication.token';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
})
export class ResetPasswordComponent {
  readonly token: string;
  password = '';
  confirmation = '';
  passwordVisible = false;
  confirmationVisible = false;
  busy = false;
  completed = false;
  error = '';

  constructor(
    @Inject(AUTHENTICATION_PORT) private readonly authentication: AuthenticationPort,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
  ) {
    this.token = new URLSearchParams(this.route.snapshot.fragment ?? '').get('token') ?? '';
  }

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  toggleConfirmationVisibility(): void {
    this.confirmationVisible = !this.confirmationVisible;
  }

  async submit(): Promise<void> {
    if (this.busy || this.completed) return;
    this.error = '';
    if (!this.token) {
      this.error = 'Ce lien de réinitialisation est invalide ou incomplet.';
      return;
    }
    if (this.password !== this.confirmation) {
      this.error = 'Les deux mots de passe ne correspondent pas.';
      return;
    }

    this.busy = true;
    try {
      await this.authentication.completePasswordReset(this.token, this.password);
      this.completed = true;
      this.password = '';
      this.confirmation = '';
      void this.router.navigateByUrl('/reset-password', { replaceUrl: true });
    } catch {
      this.error = 'Ce lien est invalide ou expiré. Demandez un nouveau lien de réinitialisation.';
    } finally {
      this.busy = false;
    }
  }
}
