import { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { DataTable } from '@/components/shared/DataTable';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { t } from '@/lib/i18n';
import type { Session, Presence } from '@/types';

type Tab = 'presentiel' | 'enligne' | 'historique';

export function PresencePage() {
  const [tab, setTab] = useState<Tab>('presentiel');
  const [scanning, setScanning] = useState(false);
  const [success, setSuccess] = useState(false);
  const [code, setCode] = useState(['', '', '', '']);
  const [codeError, setCodeError] = useState(false);
  const [reverify, setReverify] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { data: sessions } = useCollection<Session>(COLLECTIONS.sessions);
  const { data: presences, loading } = useCollection<Presence>(COLLECTIONS.presences);

  useEffect(() => {
    if (tab !== 'presentiel' || !videoRef.current) return;
    let stream: MediaStream | null = null;
    navigator.mediaDevices
      ?.getUserMedia({ video: true })
      .then((s) => {
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => {});
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [tab]);

  useEffect(() => {
    const timer = setTimeout(() => setReverify(true), 30000);
    return () => clearTimeout(timer);
  }, [success]);

  const runDetection = async () => {
    setScanning(true);
    setSuccess(false);
    await new Promise((r) => setTimeout(r, 2500));
    // TODO: POST http://localhost:8000/recognize → { stagiaireId, confidence }
    setScanning(false);
    setSuccess(true);
  };

  const submitCode = () => {
    const full = code.join('');
    if (full === '1234') {
      setCodeError(false);
      setSuccess(true);
    } else {
      setCodeError(true);
    }
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'presentiel', label: t.presence.presentiel },
    { id: 'enligne', label: t.presence.enLigne },
    { id: 'historique', label: t.presence.historique },
  ];

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Présence</h1>
      <div className="flex gap-2 mb-6 border-b border-neutral-100">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => { setTab(tb.id); setSuccess(false); }}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
              tab === tb.id ? 'border-primary-400 text-primary-400' : 'border-transparent text-neutral-500'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {tab === 'presentiel' && (
        <Card>
          <select className="w-full mb-4 h-10 px-3 rounded-lg border border-neutral-200 text-sm">
            {sessions.map((s) => (
              <option key={s.id}>{s.moduleName} — {new Date(s.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</option>
            ))}
          </select>
          <div className="relative rounded-xl border-2 border-dashed border-primary-400 overflow-hidden aspect-video bg-neutral-900">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            {scanning && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-32 h-32 rounded-full border-4 border-primary-400 animate-scan-ring" />
              </div>
            )}
          </div>
          {!success ? (
            <Button className="w-full mt-4" onClick={runDetection} disabled={scanning}>
              {scanning ? <Spinner className="mr-2" /> : null}
              {t.presence.launchDetection}
            </Button>
          ) : (
            <Card className="mt-4 !bg-green-50 border border-green-200">
              <p className="text-success font-bold text-center">{t.presence.confirmed} ✓</p>
            </Card>
          )}
        </Card>
      )}

      {tab === 'enligne' && (
        <Card>
          <p className="text-sm text-neutral-600 mb-4">{t.presence.enterCode}</p>
          <div className="flex gap-3 justify-center mb-4">
            {code.map((d, i) => (
              <input
                key={i}
                maxLength={1}
                value={d}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, '');
                  const next = [...code];
                  next[i] = v;
                  setCode(next);
                  if (v && i < 3) document.getElementById(`code-${i + 1}`)?.focus();
                }}
                id={`code-${i}`}
                className="w-14 h-16 text-center text-2xl font-bold border-2 border-neutral-200 rounded-xl focus:border-primary-400 focus:outline-none"
              />
            ))}
          </div>
          {codeError && <p className="text-danger text-sm text-center mb-2">Code incorrect (demo: 1234)</p>}
          <Button className="w-full" onClick={submitCode}>{t.common.submit}</Button>
        </Card>
      )}

      {tab === 'historique' && (
        loading ? <Spinner /> : (
          <DataTable
            columns={[
              { key: 'timestamp', header: 'Date', render: (r) => new Date(r.timestamp).toLocaleDateString('fr-FR') },
              { key: 'sessionId', header: 'Module' },
              { key: 'method', header: 'Type' },
              { key: 'status', header: 'Statut', render: (r) => (
                <Badge variant={r.status === 'présent' ? 'success' : 'danger'}>{r.status}</Badge>
              )},
            ]}
            data={presences}
            actions={(r) => r.status === 'absent' ? (
              <Button size="sm" variant="ghost" onClick={() => setUploadOpen(true)}>Justificatif</Button>
            ) : null}
          />
        )
      )}

      <Modal open={reverify} onClose={() => setReverify(false)} title={t.presence.reverification}>
        <p className="text-sm text-neutral-600 mb-4">{t.presence.enterCode}</p>
        <div className="flex gap-2 justify-center">
          {code.map((d, i) => (
            <input key={i} maxLength={1} value={d} onChange={(e) => {
              const v = [...code]; v[i] = e.target.value.replace(/\D/g, ''); setCode(v);
            }} className="w-12 h-14 text-center text-xl border-2 rounded-lg" />
          ))}
        </div>
        <Button className="w-full mt-4" onClick={() => setReverify(false)}>{t.common.confirm}</Button>
      </Modal>

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload justificatif">
        <div className="border-2 border-dashed border-neutral-200 rounded-xl p-8 text-center text-neutral-400 text-sm">
          Glissez votre fichier ici
        </div>
        <textarea className="w-full mt-4 p-3 border rounded-lg text-sm" rows={3} placeholder="Note..." />
        <Button className="w-full mt-4" onClick={() => setUploadOpen(false)}>{t.common.submit}</Button>
      </Modal>
    </div>
  );
}
