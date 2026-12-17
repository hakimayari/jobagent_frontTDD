export interface AuthenticatedUser {
  id: number;
  email: string;
}

export interface AuthenticationPort {
  login(email: string, password: string): Promise<AuthenticatedUser>;
  currentUser(): Promise<AuthenticatedUser>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  completePasswordReset(token: string, password: string): Promise<void>;
}
