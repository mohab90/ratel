import { Test } from '@nestjs/testing';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('reports a healthy process', async () => {
    const module = await Test.createTestingModule({ controllers: [HealthController] }).compile();
    const controller = module.get(HealthController);
    expect(controller.getHealth()).toEqual({ status: 'ok' });
  });
});

