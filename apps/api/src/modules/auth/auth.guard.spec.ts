import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Role, Section } from '@prisma/client';
import { AuthGuard } from './auth.guard';

function contextFor(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request
    })
  } as ExecutionContext;
}

describe('AuthGuard', () => {
  const tokenUser = {
    sub: 'user-1',
    phone: '+201000000001',
    section: Section.MEN,
    roles: [Role.ADMIN],
    tokenVersion: 0
  };

  it('replaces stale token claims with the current database identity', async () => {
    const request = { headers: { authorization: 'Bearer valid' } };
    const jwt = { verifyAsync: jest.fn().mockResolvedValue(tokenUser) };
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          ...tokenUser,
          id: tokenUser.sub,
          accountStatus: 'ACTIVE',
          roles: [Role.STUDENT],
          tokenVersion: 0
        })
      }
    };

    await expect(new AuthGuard(jwt as never, prisma as never).canActivate(contextFor(request)))
      .resolves.toBe(true);
    expect(request).toHaveProperty('user.roles', [Role.STUDENT]);
  });

  it('rejects a suspended account even when its token is valid', async () => {
    const request = { headers: { authorization: 'Bearer valid' } };
    const jwt = { verifyAsync: jest.fn().mockResolvedValue(tokenUser) };
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          ...tokenUser,
          id: tokenUser.sub,
          accountStatus: 'SUSPENDED',
          tokenVersion: 0
        })
      }
    };

    await expect(new AuthGuard(jwt as never, prisma as never).canActivate(contextFor(request)))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token invalidated by logout', async () => {
    const request = { headers: { authorization: 'Bearer old-session' } };
    const jwt = { verifyAsync: jest.fn().mockResolvedValue(tokenUser) };
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          ...tokenUser,
          id: tokenUser.sub,
          accountStatus: 'ACTIVE',
          tokenVersion: 1
        })
      }
    };

    await expect(new AuthGuard(jwt as never, prisma as never).canActivate(contextFor(request)))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });
});
