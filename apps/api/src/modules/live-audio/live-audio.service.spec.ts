import { NotFoundException } from '@nestjs/common';
import { Role, Section } from '@prisma/client';
import { LiveAudioService } from './live-audio.service';

describe('LiveAudioService', () => {
  it('does not create a room for a booking owned by another user', async () => {
    const prisma = {
      booking: { findFirst: jest.fn().mockResolvedValue(null) }
    };
    const service = new LiveAudioService(prisma as never);

    await expect(service.joinBooking({
      sub: 'student-1',
      phone: '+201000000001',
      section: Section.MEN,
      roles: [Role.STUDENT]
    }, 'booking-1')).rejects.toBeInstanceOf(NotFoundException);
  });
});
