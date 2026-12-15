'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';
import { arabicNumber, surahs } from '@/lib/quran';

type Ayah = { numberInSurah?: number; number?: number; text: string };

export default function QuranPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [surah, setSurah] = useState<number | null>(null);
  const [ayah, setAyah] = useState(1);
  const [fontSize, setFontSize] = useState(29);
  const [selected, setSelected] = useState<number[]>([]);
  const [notice, setNotice] = useState('');
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [loadingAyahs, setLoadingAyahs] = useState(false);
  const [sourceError, setSourceError] = useState('');

  const filtered = useMemo(() => surahs.map((item, index) => ({ item, index: index + 1 })).filter(({ item, index }) => !query || String(item[0]).includes(query) || String(index) === query), [query]);

  useEffect(() => {
    apiRequest<{ data: { surahNumber: number; ayahNumber: number } | null }>('/me/quran-position', {}, getToken())
      .then((result) => {
        if (result.data) {
          setSurah(result.data.surahNumber);
          setAyah(result.data.ayahNumber);
        }
      }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!surah) return;
    setLoadingAyahs(true);
    setSourceError('');
    apiRequest<{ data: Ayah[] | { data: Ayah[] } }>(`/quran/surahs/${surah}/ayahs`)
      .then((result) => {
        const payload = result.data;
        setAyahs(Array.isArray(payload) ? payload : payload.data);
      })
      .catch((cause: unknown) => {
        setAyahs([]);
        setSourceError(cause instanceof Error ? cause.message : 'تعذر تحميل النص المعتمد');
      })
      .finally(() => setLoadingAyahs(false));
  }, [surah]);

  async function savePosition() {
    if (!surah) return;
    const page = Number(surahs[surah - 1][3]) + Math.floor((ayah - 1) / 15);
    await apiRequest('/me/quran-position', {
      method: 'PATCH',
      body: JSON.stringify({ surahNumber: surah, ayahNumber: ayah, pageNumber: page })
    }, getToken());
    setNotice('تم حفظ موضع القراءة في حسابك');
  }

  function startRecitation() {
    if (!surah) return;
    const range = selected.length ? [...selected].sort((a, b) => a - b) : [ayah];
    router.push(`/record?surah=${surah}&from=${range[0]}&to=${range.at(-1)}`);
  }

  if (surah) {
    const data = surahs[surah - 1];
    return <AppShell>
      <div className="reader-head"><button className="back-button" onClick={() => setSurah(null)}>‹ الفهرس</button><div><span className="eyebrow">المصحف الشريف</span><h1>سورة {data[0]}</h1></div><div className="font-buttons"><button onClick={() => setFontSize(Math.max(20, fontSize - 2))}>أ−</button><button onClick={() => setFontSize(Math.min(38, fontSize + 2))}>أ+</button></div></div>
      {notice && <div className="alert">{notice}</div>}
      <section className="quran-reader">
        <div className="reader-meta"><span>{arabicNumber(Number(data[1]))} آية • {data[2]}</span><span>الآية {arabicNumber(ayah)} • صفحة {data[3]}</span></div>
        <div className="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
        {loadingAyahs && <div className="app-loading"><span className="loader" /><p>جارٍ تحميل النص المعتمد…</p></div>}
        {sourceError && <div className="alert error">{sourceError}</div>}
        <div className="ayahs" style={{ fontSize }}>
          {ayahs.map((ayahRow, index) => {
            const number = ayahRow.numberInSurah ?? index + 1;
            return <button key={ayahRow.number ?? number} className={selected.includes(number) ? 'selected' : ''} onClick={() => {
              setAyah(number);
              setSelected((current) => current.includes(number) ? current.filter((item) => item !== number) : [...current, number]);
            }}>{ayahRow.text} <span className="ayah-number">{arabicNumber(number)}</span></button>;
          })}
        </div>
      </section>
      <div className="reader-actions">
        <button className="secondary-button" onClick={() => { setSelected([]); setAyah(Math.max(1, ayah - 1)); }}>الآية السابقة</button>
        <button className="secondary-button" onClick={() => { setSelected([]); setAyah(Math.min(Number(data[1]), ayah + 1)); }}>الآية التالية</button>
        <button className="secondary-button" onClick={() => void savePosition()}>حفظ الموضع</button>
        <button className="primary-button" onClick={startRecitation}>سَمِّع المختار</button>
      </div>
      <p className="source-note">المصدر التجريبي: AlQuran Cloud — لا يولد التطبيق نص القرآن آليًا. يجب اعتماد مصدر الجهة قبل الإنتاج.</p>
    </AppShell>;
  }

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">المصحف الشريف</span><h1>اقرأ واحفظ وسَمِّع</h1><p>فهرس كامل للسور مع ربط القراءة والتحديد والتسميع بمعرفات ثابتة.</p></div></div>
    <label className="search-box wide"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث باسم السورة أو رقمها" /></label>
    <div className="surah-grid">
      {filtered.map(({ item, index }) => <button className="surah-card" key={index} onClick={() => { setSurah(index); setAyah(1); setSelected([]); }}>
        <span className="surah-number">{index}</span><span><b>سورة {item[0]}</b><small>{item[2]} • {item[1]} آية • ص {item[3]}</small></span><Icon name="arrow" />
      </button>)}
    </div>
  </AppShell>;
}

