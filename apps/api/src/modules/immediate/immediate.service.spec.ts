import { NotFoundException } from '@nestjs/common';
import { Role, Section } from '@prisma/client';
import { ImmediateService } from './immediate.service';

describe('ImmediateService', () => {
  it('rejects an unavailable teacher', async () => {
    const prisma = {
      user: { findFirst: jest.fn().mockResolvedValue(null) },
      immediateRecitationRequest: { findFirst: jest.fn().mockResolvedValue(null) }
    };
    const service = new ImmediateService(prisma as never, {} as never);
    await expect(service.create({
      sub: 'student-1',
      phone: '+201000000000',
      section: Section.MEN,
      roles: [Role.STUDENT]
    }, { teacherId: 'teacher-1', surahNumber: 67, ayahFrom: 1, ayahTo: 10 }))
      .rejects.toBeInstanceOf(NotFoundException);
  });
});

