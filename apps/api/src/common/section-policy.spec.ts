import { ForbiddenException } from '@nestjs/common';
import { Section } from '@prisma/client';
import { requireSameSection } from './section-policy';

describe('requireSameSection', () => {
  it('allows access to the same section', () => {
    expect(() => requireSameSection(Section.WOMEN, Section.WOMEN)).not.toThrow();
  });

  it('rejects cross-section access', () => {
    expect(() => requireSameSection(Section.MEN, Section.WOMEN)).toThrow(ForbiddenException);
  });
});

