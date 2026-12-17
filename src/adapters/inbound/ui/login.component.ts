import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Inject, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { AuthenticatedUser, AuthenticationPort } from '../../../application/ports/authentication.port';
import { AUTHENTICATION_PORT } from '../../outbound/http/authentication.token';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  @Output() authenticated = new EventEmitter<AuthenticatedUser>();

  email = '';
  password = '';
  passwordVisible = false;
  busy = false;
  error = '';

  constructor(@Inject(AUTHENTICATION_PORT) private readonly authentication: AuthenticationPort) {}

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  async submit(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      const user = await this.authentication.login(this.email.trim(), this.password);
      this.password = '';
      this.authenticated.emit(user);
    } catch (error) {
      this.error = error instanceof HttpErrorResponse && error.status === 0
        ? 'Impossible de joindre le serveur. Réessayez.'
        : 'Adresse e-mail ou mot de passe incorrect.';
    } finally {
      this.busy = false;
    }
  }
}
