import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, Role, Section } from '@prisma/client';
import { MessagesService } from './messages.service';

describe('MessagesService', () => {
  it('rejects a teacher from the other section', async () => {
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(null)
      }
    };
    const service = new MessagesService(prisma as never, {} as never);
    await expect(service.createConversation({
      sub: 'student-1',
      phone: '+201000000000',
      section: Section.MEN,
      roles: [Role.STUDENT]
    }, { teacherId: 'female-teacher' })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not let a teacher start a student conversation', async () => {
    const service = new MessagesService({} as never, {} as never);
    await expect(service.createConversation({
      sub: 'teacher-1',
      phone: '+201000000001',
      section: Section.MEN,
      roles: [Role.TEACHER]
    }, { teacherId: 'teacher-2' })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('accepts an approved teacher in the same section', async () => {
    const conversation = { id: 'conversation-1' };
    const prisma = {
      user: { findFirst: jest.fn().mockResolvedValue({ id: 'teacher-1' }) },
      conversation: { upsert: jest.fn().mockResolvedValue(conversation) }
    };
    const service = new MessagesService(prisma as never, {} as never);
    await expect(service.createConversation({
      sub: 'student-1',
      phone: '+201000000000',
      section: Section.MEN,
      roles: [Role.STUDENT]
    }, { teacherId: 'teacher-1' })).resolves.toEqual(conversation);
    expect(prisma.user.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        section: Section.MEN,
        teacherProfile: { approvalStatus: ApplicationStatus.APPROVED }
      })
    }));
  });
});

