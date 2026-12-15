import { Role, Section } from '@prisma/client';

export interface AuthenticatedUser {
  sub: string;
  phone: string;
  section: Section;
  roles: Role[];
  tokenVersion?: number;
}

export interface AuthRequest {
  user: AuthenticatedUser;
}

