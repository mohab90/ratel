import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';

@Injectable()
export class QuranService {
  private ensureConfigured(): void {
    if (
      !process.env.QURAN_SOURCE_ID ||
      !process.env.QURAN_SOURCE_VERSION ||
      !process.env.QURAN_SOURCE_LICENSE ||
      !process.env.QURAN_SOURCE_URL
    ) {
      throw new ServiceUnavailableException(
        'لم يُعتمد مصدر النص القرآني وترخيصه بعد. لا يسمح النظام بتوليد نص بديل.'
      );
    }
  }

  surahs(): Promise<unknown> {
    if (process.env.QURAN_SOURCE_PROVIDER === 'quran-json') {
      return this.fetchSource('chapters.json');
    }
    if (process.env.QURAN_SOURCE_PROVIDER === 'alquran-cloud') {
      return this.fetchAlQuranCloud('surah');
    }
    return this.fetchSource('surahs');
  }

  ayahs(surah: string): Promise<unknown> {
    if (!/^(?:[1-9]|[1-9]\d|1(?:0\d|1[0-4]))$/.test(surah)) {
      throw new BadRequestException('معرف السورة غير صالح');
    }
    if (process.env.QURAN_SOURCE_PROVIDER === 'quran-json') {
      return this.fetchSource<{ verses: Array<{ text: string; id: number }> }>(
        `text/uthmani/chapters/${surah}.json`
      ).then((payload) => payload.verses.map((verse) => ({
        numberInSurah: verse.id,
        text: verse.text
      })));
    }
    if (process.env.QURAN_SOURCE_PROVIDER === 'alquran-cloud') {
      return this.fetchAlQuranCloud(`surah/${surah}/quran-uthmani`, true);
    }
    return this.fetchSource(`surahs/${surah}/ayahs`);
  }

  page(pageNumber: string): Promise<unknown> {
    if (!/^(?:[1-9]|[1-5]\d{1,2}|60[0-4])$/.test(pageNumber)) {
      throw new BadRequestException('رقم الصفحة غير صالح');
    }
    if (process.env.QURAN_SOURCE_PROVIDER === 'alquran-cloud') {
      return this.fetchAlQuranCloud(`page/${pageNumber}/quran-uthmani`, true);
    }
    return this.fetchSource(`pages/${pageNumber}`);
  }

  private async fetchAlQuranCloud(path: string, ayahsOnly = false): Promise<unknown> {
    const payload = await this.fetchSource<{ data: { ayahs?: unknown[] } | unknown }>(
      path
    );
    if (!ayahsOnly) return payload.data;
    if (payload.data && typeof payload.data === 'object' && 'ayahs' in payload.data) {
      return payload.data.ayahs;
    }
    throw new ServiceUnavailableException('استجابة المصدر القرآني المعتمد غير مكتملة');
  }

  private async fetchSource<T = unknown>(path: string): Promise<T> {
    this.ensureConfigured();
    const baseUrl = process.env.QURAN_SOURCE_URL!.replace(/\/+$/, '');
    try {
      const response = await fetch(`${baseUrl}/${path}`, {
        headers: {
          Accept: 'application/json',
          ...(process.env.QURAN_SOURCE_TOKEN
            ? { Authorization: `Bearer ${process.env.QURAN_SOURCE_TOKEN}` }
            : {})
        },
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        throw new ServiceUnavailableException('تعذر تحميل النص من المصدر القرآني المعتمد');
      }
      return await response.json() as T;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException('تعذر الاتصال بالمصدر القرآني المعتمد');
    }
  }
}

