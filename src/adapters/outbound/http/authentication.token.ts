import { InjectionToken } from '@angular/core';
import type { AuthenticationPort } from '../../../application/ports/authentication.port';

export const AUTHENTICATION_PORT = new InjectionToken<AuthenticationPort>('AUTHENTICATION_PORT');
