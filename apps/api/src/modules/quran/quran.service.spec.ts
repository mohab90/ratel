import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { QuranService } from './quran.service';

describe('QuranService', () => {
  const originalEnvironment = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnvironment };
  });

  it('rejects unconfigured Quran content instead of fabricating text', async () => {
    delete process.env.QURAN_SOURCE_ID;
    delete process.env.QURAN_SOURCE_URL;

    await expect(new QuranService().surahs())
      .rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('rejects a Quran surah outside the canonical range', () => {
    process.env.QURAN_SOURCE_ID = 'source';
    process.env.QURAN_SOURCE_VERSION = '1';
    process.env.QURAN_SOURCE_LICENSE = 'approved';
    process.env.QURAN_SOURCE_URL = 'https://quran.example';

    expect(() => new QuranService().ayahs('115'))
      .toThrow(BadRequestException);
  });

  it('adapts the free AlQuran Cloud demo response to app ayahs', async () => {
    process.env.QURAN_SOURCE_PROVIDER = 'alquran-cloud';
    process.env.QURAN_SOURCE_ID = 'alquran-cloud';
    process.env.QURAN_SOURCE_VERSION = 'quran-uthmani';
    process.env.QURAN_SOURCE_LICENSE = 'https://alquran.cloud/terms-and-conditions';
    process.env.QURAN_SOURCE_URL = 'https://api.alquran.cloud/v1';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { ayahs: [{ numberInSurah: 1, text: 'verified text' }] }
      })
    } as Response);

    await expect(new QuranService().ayahs('1')).resolves.toEqual([
      { numberInSurah: 1, text: 'verified text' }
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.alquran.cloud/v1/surah/1/quran-uthmani',
      expect.any(Object)
    );
    fetchMock.mockRestore();
  });

  it('adapts the GitHub-backed Quran JSON Uthmani text', async () => {
    process.env.QURAN_SOURCE_PROVIDER = 'quran-json';
    process.env.QURAN_SOURCE_ID = 'risan/quran-json';
    process.env.QURAN_SOURCE_VERSION = 'uthmani';
    process.env.QURAN_SOURCE_LICENSE = 'CC-BY-SA-4.0';
    process.env.QURAN_SOURCE_URL = 'https://quran-json.risanb.com';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ verses: [{ id: 1, text: 'verified text' }] })
    } as Response);

    await expect(new QuranService().ayahs('1')).resolves.toEqual([
      { numberInSurah: 1, text: 'verified text' }
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://quran-json.risanb.com/text/uthmani/chapters/1.json',
      expect.any(Object)
    );
    fetchMock.mockRestore();
  });
});
