import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { AuthenticatedUser, AuthenticationPort } from '../../../application/ports/authentication.port';

@Injectable()
export class HttpAuthenticationAdapter implements AuthenticationPort {
  constructor(private readonly http: HttpClient) {}

  login(email: string, password: string): Promise<AuthenticatedUser> {
    return firstValueFrom(this.http.post<AuthenticatedUser>(
      '/api/auth/login',
      { email, password },
      { withCredentials: true },
    ));
  }

  currentUser(): Promise<AuthenticatedUser> {
    return firstValueFrom(this.http.get<AuthenticatedUser>(
      '/api/auth/me',
      { withCredentials: true },
    ));
  }

  logout(): Promise<void> {
    return firstValueFrom(this.http.post<void>(
      '/api/auth/logout',
      {},
      { withCredentials: true },
    ));
  }

  requestPasswordReset(email: string): Promise<void> {
    return firstValueFrom(this.http.post<void>(
      '/api/auth/password-reset',
      { email },
    ));
  }

  completePasswordReset(token: string, password: string): Promise<void> {
    return firstValueFrom(this.http.post<void>(
      '/api/auth/password-reset/confirm',
      { token, password },
    ));
  }
}
