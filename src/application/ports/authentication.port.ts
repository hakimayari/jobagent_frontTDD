export interface AuthenticatedUser {
  id: number;
  email: string;
}

export interface AuthenticationPort {
  login(email: string, password: string): Promise<AuthenticatedUser>;
  currentUser(): Promise<AuthenticatedUser>;
  logout(): Promise<void>;
}
