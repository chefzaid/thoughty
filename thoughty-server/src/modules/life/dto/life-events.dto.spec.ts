import { invalidPropertiesLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { SetLifeEventDto } from './life-events.dto';

const invalid = (body: object) => invalidPropertiesLikeApi(SetLifeEventDto, body);

describe('life event DTO', () => {
  it('takes an impact from -2 to 2 and an area or none', async () => {
    await expect(invalid({ impact: 2, areaId: 4 })).resolves.toEqual([]);
    await expect(invalid({ impact: -2 })).resolves.toEqual([]);
    await expect(invalid({ impact: 0, areaId: null })).resolves.toEqual([]);
  });

  it.each([
    ['impact', 3],
    ['impact', 1.5],
    ['areaId', 0],
  ])('refuses an invalid %s (%p)', async (property, value) => {
    await expect(invalid({ impact: 1, [property]: value })).resolves.toEqual([property]);
  });

  it('needs an impact', async () => {
    await expect(invalid({ areaId: 4 })).resolves.toEqual(['impact']);
  });
});
