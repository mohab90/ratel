'use client';

import { FormEvent, Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import { apiRequest, getToken, uploadFile } from '@/lib/api';
import { surahs } from '@/lib/quran';

type Teacher = { id: string; displayName: string; availabilityStatus: string };

function RecordForm() {
  const params = useSearchParams();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherId, setTeacherId] = useState(params.get('teacherId') ?? '');
  const [surah, setSurah] = useState(Number(params.get('surah') ?? 67));
  const [ayahFrom, setAyahFrom] = useState(Number(params.get('from') ?? 1));
  const [ayahTo, setAyahTo] = useState(Number(params.get('to') ?? 10));
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [immediateId, setImmediateId] = useState('');
  const [joinUrl, setJoinUrl] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    apiRequest<{ data: Teacher[] }>('/teachers', {}, getToken()).then((result) => setTeachers(result.data));
    return () => { if (timer.current) clearInterval(timer.current); if (audioUrl) URL.revokeObjectURL(audioUrl); };
  }, []);

  useEffect(() => {
    if (!immediateId) return;
    const check = async () => {
      try {
        const result = await apiRequest<{ data: { status: string; expiresAt: string; liveSession?: { joinUrl: string } } }>(
          `/immediate-requests/${immediateId}`,
          {},
          getToken()
        );
        if (result.data.liveSession) {
          setJoinUrl(result.data.liveSession.joinUrl);
          setMessage('قبل المقرئ الطلب. افتح جلسة الصوت الآمنة.');
          setImmediateId('');
        } else if (result.data.status === 'REJECTED') {
          setMessage('تعذر قبول الطلب الفوري. يمكنك اختيار تسميع غير متزامن.');
          setImmediateId('');
        } else if (new Date(result.data.expiresAt).getTime() <= Date.now()) {
          setMessage('انتهت مهلة الطلب الفوري. أرسله مرة أخرى عند توفر المقرئ.');
          setImmediateId('');
        }
      } catch (cause) {
        setMessage(cause instanceof Error ? cause.message : 'تعذر متابعة الطلب');
        setImmediateId('');
      }
    };
    void check();
    const timer = setInterval(() => void check(), 3000);
    return () => clearInterval(timer);
  }, [immediateId]);

  async function toggleRecording() {
    if (recording) {
      recorder.current?.stop();
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
      setRecording(false);
      if (timer.current) clearInterval(timer.current);
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
    const mediaRecorder = new MediaRecorder(stream, { mimeType });
    chunks.current = [];
    mediaRecorder.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks.current, { type: mimeType });
      setAudioBlob(blob);
      setAudioUrl(URL.createObjectURL(blob));
      setMessage('اكتمل التسجيل. استمع إليه ثم أرسله للمراجعة.');
    };
    mediaRecorder.start(1000);
    recorder.current = mediaRecorder;
    setRecording(true);
    setSeconds(0);
    timer.current = setInterval(() => setSeconds((value) => value + 1), 1000);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!audioBlob || !teacherId) {
      setMessage('اختر المقرئ وسجل تسميعك أولًا');
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      const contentType = audioBlob.type.startsWith('audio/') ? 'audio/webm' : 'audio/webm';
      const upload = await apiRequest<{ data: { uploadUrl: string; storageKey: string } }>('/recitations/upload-url', {
        method: 'POST',
        body: JSON.stringify({ contentType, size: audioBlob.size })
      }, getToken());
      await uploadFile(upload.data.uploadUrl, audioBlob, contentType);
      await apiRequest('/recitations', {
        method: 'POST',
        body: JSON.stringify({ teacherId, surahFrom: surah, surahTo: surah, ayahFrom, ayahTo, storageKey: upload.data.storageKey, mimeType: contentType, duration: seconds })
      }, getToken());
      setMessage('تم إرسال تسميعك إلى المقرئ بنجاح. ستصل إليك إشعارات المراجعة.');
      setAudioBlob(null);
      setAudioUrl('');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'تعذر إرسال التسجيل');
    } finally {
      setBusy(false);
    }
  }

  async function requestImmediate() {
    if (!teacherId) {
      setMessage('اختر المقرئ أولًا');
      return;
    }
    try {
      const result = await apiRequest<{ data: { id: string } }>('/immediate-requests', {
        method: 'POST',
        body: JSON.stringify({ teacherId, surahNumber: surah, ayahFrom, ayahTo })
      }, getToken());
      setImmediateId(result.data.id);
      setJoinUrl('');
      setMessage('تم إرسال الطلب للمقرئ، انتظر الرد لمدة ثلاث دقائق.');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'تعذر إرسال الطلب الفوري');
    }
  }

  return <AppShell>
    <div className="page-heading"><div><span className="eyebrow">تسميع خاص وآمن</span><h1>تسميع جديد</h1><p>سجّل بصوتك، استمع، ثم أرسل للمقرئ. سيبقى التسجيل خاصًا بينكما.</p></div></div>
    {message && <div className="alert">{message}</div>}
    <form onSubmit={submit} className="record-layout">
      <section className="content-panel record-options">
        <h2>المقطع والمقرئ</h2>
        <label className="field">السورة<select value={surah} onChange={(event) => setSurah(Number(event.target.value))}>{surahs.map((item, index) => <option key={index} value={index + 1}>سورة {item[0]}</option>)}</select></label>
        <div className="form-row"><label className="field">من آية<input min={1} max={surahs[surah - 1][1]} type="number" value={ayahFrom} onChange={(event) => setAyahFrom(Number(event.target.value))} /></label><label className="field">إلى آية<input min={ayahFrom} max={surahs[surah - 1][1]} type="number" value={ayahTo} onChange={(event) => setAyahTo(Number(event.target.value))} /></label></div>
        <label className="field">المقرئ المستهدف<select required value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="">اختر مقرئًا معتمدًا</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.displayName}{teacher.availabilityStatus === 'AVAILABLE' ? ' • متاح' : ''}</option>)}</select></label>
        <div className="privacy-card">لا يخضع التسجيل لتحليل آلي، ولا يسمعه إلا المقرئ المعتمد المسند إليه.</div>
      </section>
      <section className={`record-stage ${recording ? 'recording' : ''}`}>
        <div className="record-visual"><button type="button" className="record-button" onClick={() => void toggleRecording()}><Icon name={recording ? 'arrow' : 'mic'} size={52} /></button><div className="wave-bars">{Array.from({ length: 24 }).map((_, index) => <i key={index} style={{ height: `${10 + (index * 17 % 35)}px`, animationDelay: `${index * 35}ms` }} />)}</div></div>
        <b>{recording ? 'جارٍ التسجيل' : audioUrl ? 'التسجيل جاهز' : 'اضغط لبدء التسجيل'}</b>
        <span className="record-time">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</span>
        {audioUrl && <audio controls src={audioUrl} className="preview-audio" />}
        {joinUrl && <a className="primary-button full" href={joinUrl} target="_blank" rel="noreferrer">دخول جلسة الصوت</a>}
        <button className="secondary-button full" type="button" disabled={busy || recording || !teacherId || !!immediateId} onClick={() => void requestImmediate()}>{immediateId ? 'بانتظار رد المقرئ…' : 'طلب تسميع فوري'}</button>
        <button className="primary-button full" disabled={busy || recording || !audioBlob}>{busy ? 'جارٍ الرفع…' : 'إرسال للمراجعة'}</button>
      </section>
    </form>
  </AppShell>;
}

export default function RecordPage() {
  return <Suspense fallback={<div className="app-loading"><span className="loader" /></div>}><RecordForm /></Suspense>;
}

