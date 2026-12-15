import { ForbiddenException } from '@nestjs/common';
import { Section } from '@prisma/client';

export function requireSameSection(actorSection: Section, resourceSection: Section): void {
  if (actorSection !== resourceSection) {
    throw new ForbiddenException('لا تملك صلاحية الوصول إلى بيانات هذا القسم');
  }
}

