'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken } from '@/lib/api';
import { arabicNumber, surahs } from '@/lib/quran';

type Ayah = { numberInSurah?: number; number?: number; text: string };
type PageAyah = Ayah & { surah?: { number: number } };
const reciters = [
  ['Alafasy_128kbps', 'مشاري العفاسي'],
  ['Husary_128kbps', 'محمود خليل الحصري'],
  ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي'],
  ['Abdul_Basit_Murattal_192kbps', 'عبدالباسط عبدالصمد'],
  ['Ghamadi_40kbps', 'سعد الغامدي']
] as const;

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
  const [reciter, setReciter] = useState<string>('Alafasy_128kbps');
  const [playing, setPlaying] = useState(false);
  const [page, setPage] = useState(1);
  const [pageMode, setPageMode] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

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
    if (!surah || pageMode) return;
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
  }, [surah, pageMode]);

  async function openPage(target: number) {
    const safePage = Math.min(604, Math.max(1, target || 1));
    setPage(safePage);
    setPageMode(true);
    setLoadingAyahs(true);
    setSourceError('');
    try {
      const response = await fetch(`https://api.alquran.cloud/v1/page/${safePage}/quran-uthmani`);
      if (!response.ok) throw new Error('تعذر تحميل صفحة المصحف');
      const payload = await response.json() as { data: { ayahs: PageAyah[] } };
      setAyahs(payload.data.ayahs);
      setSurah(payload.data.ayahs[0]?.surah?.number ?? 1);
      setAyah(payload.data.ayahs[0]?.numberInSurah ?? 1);
    } catch (cause) {
      setAyahs([]);
      setSourceError(cause instanceof Error ? cause.message : 'تعذر تحميل صفحة المصحف');
    } finally {
      setLoadingAyahs(false);
    }
  }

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

  async function playAyah(number = ayah) {
    if (!surah || !audioRef.current) return;
    const audio = audioRef.current;
    const pageAyah = pageMode ? ayahs[number - 1] as PageAyah | undefined : undefined;
    const selectedSurah = pageAyah?.surah?.number ?? surah;
    const selectedAyah = pageAyah?.numberInSurah ?? number;
    audio.src = `https://everyayah.com/data/${reciter}/${String(selectedSurah).padStart(3, '0')}${String(selectedAyah).padStart(3, '0')}.mp3`;
    try {
      await audio.play();
      setPlaying(true);
      setAyah(number);
    } catch {
      setNotice('تعذر تشغيل التلاوة. تحقق من اتصال الشبكة ثم أعد المحاولة.');
    }
  }

  function togglePlayback() {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      void playAyah();
    }
  }

  if (surah) {
    const data = surahs[surah - 1];
    return <AppShell>
      <div className="reader-head"><button className="back-button" onClick={() => { setSurah(null); setPageMode(false); }}>‹ الفهرس</button><div><span className="eyebrow">المصحف الشريف</span><h1>{pageMode ? `صفحة ${arabicNumber(page)}` : `سورة ${data[0]}`}</h1></div><div className="font-buttons"><button onClick={() => setFontSize(Math.max(20, fontSize - 2))}>أ−</button><button onClick={() => setFontSize(Math.min(38, fontSize + 2))}>أ+</button></div></div>
      <div className="page-turner">
        <button className="secondary-button" onClick={() => void openPage(page - 1)}>‹ السابقة</button>
        <label>صفحة <input type="number" min={1} max={604} value={page} onChange={(event) => setPage(Number(event.target.value))} onBlur={() => void openPage(page)} /></label>
        <button className="secondary-button" onClick={() => void openPage(page + 1)}>التالية ›</button>
      </div>
      {notice && <div className="alert">{notice}</div>}
      <section className="quran-reader">
        <div className="reader-meta"><span>{pageMode ? `${arabicNumber(ayahs.length)} آية في الصفحة` : `${arabicNumber(Number(data[1]))} آية • ${data[2]}`}</span><span>الآية {arabicNumber(ayah)} • صفحة {arabicNumber(pageMode ? page : Number(data[3]))}</span></div>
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
      <div className="reciter-control">
        <label>القارئ
          <select value={reciter} onChange={(event) => {
            setReciter(event.target.value);
            if (audioRef.current && playing) {
              audioRef.current.pause();
              setPlaying(false);
            }
          }}>{reciters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </label>
        <button className="secondary-button" onClick={togglePlayback}>{playing ? 'إيقاف التلاوة' : 'استماع للآية'}</button>
        <audio ref={audioRef} onEnded={() => {
          setPlaying(false);
          if (ayah < Number(data[1])) void playAyah(ayah + 1);
        }} />
      </div>
      <div className="reader-actions">
        <button className="secondary-button" onClick={() => { setSelected([]); setAyah(Math.max(1, ayah - 1)); }}>الآية السابقة</button>
        <button className="secondary-button" onClick={() => { setSelected([]); setAyah(Math.min(Number(data[1]), ayah + 1)); }}>الآية التالية</button>
        <button className="secondary-button" onClick={() => void savePosition()}>حفظ الموضع</button>
        <button className="primary-button" onClick={startRecitation}>سَمِّع المختار</button>
      </div>
      <p className="source-note">النص العثماني من Quran JSON / Tanzil، وبيانات صفحات المصحف من AlQuran Cloud، والصوت آيةً بآية من EveryAyah. لا يولد التطبيق النص أو يعدّله.</p>
    </AppShell>;
  }

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">المصحف الشريف</span><h1>اقرأ واحفظ وسَمِّع</h1><p>فهرس كامل للسور مع ربط القراءة والتحديد والتسميع بمعرفات ثابتة.</p></div></div>
    <label className="search-box wide"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث باسم السورة أو رقمها" /></label>
    <div className="surah-grid">
      {filtered.map(({ item, index }) => <button className="surah-card" key={index} onClick={() => { setPageMode(false); setSurah(index); setAyah(1); setSelected([]); }}>
        <span className="surah-number">{index}</span><span><b>سورة {item[0]}</b><small>{item[2]} • {item[1]} آية • ص {item[3]}</small></span><Icon name="arrow" />
      </button>)}
    </div>
  </AppShell>;
}

