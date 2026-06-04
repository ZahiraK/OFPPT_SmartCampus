import { useState, useRef, useEffect, useCallback } from 'react';
import { ScanFace, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner } from '@/components/ui/Spinner';
import { PresenceChecklist, type PresenceChecklistRow } from '@/components/shared/PresenceChecklist';
import { recognizeFaceFromCamera } from '@/lib/faceRecognition';
import {
  getFormateurPresenceSessions,
  getStagiairesForSession,
} from '@/lib/presenceSessions';
import { useAuth } from '@/hooks/useAuth';
import { SessionGroupPicker } from '@/components/formateur/SessionGroupPicker';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Session } from '@/types';

interface StagRow extends PresenceChecklistRow {
  detectedAt?: Date;
}

export function PresenceSessionPage() {
  const { user } = useAuth();
  const formateurId = user?.uid;
  const sessions = getFormateurPresenceSessions(formateurId);
  const [selectedSession, setSelectedSession] = useState<Session | null>(
    () => sessions[0] ?? null
  );
  const [mode, setMode] = useState<'presentiel' | 'enligne'>('presentiel');
  const [rows, setRows] = useState<StagRow[]>(() =>
    selectedSession ? getStagiairesForSession(selectedSession, formateurId) : []
  );
  const [stagiaireSearch, setStagiaireSearch] = useState('');
  const [scanning, setScanning] = useState(false);
  const [lastDetected, setLastDetected] = useState<{ name: string; confidence: number } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleSelectSession = (session: Session) => {
    setSelectedSession(session);
    setRows(getStagiairesForSession(session, formateurId));
    setLastDetected(null);
  };

  const startCamera = useCallback(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((s) => {
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => toast.error('Impossible d\'accéder à la caméra'));
    return () => stream?.getTracks().forEach((tr) => tr.stop());
  }, []);

  useEffect(() => {
    if (mode !== 'presentiel') return;
    return startCamera();
  }, [mode, startCamera]);

  const markPresent = (stagiaireId: string, displayName: string) => {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === stagiaireId);
      if (idx === -1) return prev;
      if (prev[idx].present) {
        toast.info(`${displayName} — ${t.presence.alreadyPresent}`);
        return prev;
      }
      const next = [...prev];
      next[idx] = { ...next[idx], present: true, detectedAt: new Date() };
      toast.success(`${displayName} ${t.presence.markedPresent} ✓`);
      return next;
    });
  };

  const runFaceScan = async () => {
    setScanning(true);
    setLastDetected(null);
    try {
      const result = await recognizeFaceFromCamera();
      if (!result) {
        toast.error(t.presence.scanFailed);
        return;
      }
      setLastDetected({ name: result.displayName, confidence: result.confidence });
      markPresent(result.stagiaireId, result.displayName);
    } catch {
      toast.error(t.presence.scanFailed);
    } finally {
      setScanning(false);
    }
  };

  const presentCount = rows.filter((r) => r.present).length;

  const confirm = () => {
    toast.success(`Séance enregistrée — ${presentCount}/${rows.length} présents`);
  };

  return (
    <div>
      <PageBackButton fallbackTo="/formateur/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Séance de présence</h1>

      <SessionGroupPicker
        sessions={sessions}
        selectedId={selectedSession?.id ?? null}
        onSelect={handleSelectSession}
      />

      <div className="flex gap-2 mb-4">
        {(['presentiel', 'enligne'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium',
              mode === m ? 'bg-primary-400 text-white' : 'bg-white border border-neutral-200 text-neutral-700'
            )}
          >
            {m === 'presentiel' ? t.presence.presentiel : t.presence.enLigne}
          </button>
        ))}
      </div>

      {mode === 'presentiel' ? (
        <>
          <Card className="mb-4 !bg-primary-50 border border-primary-100">
            <div className="flex gap-3">
              <Info className="text-primary-500 shrink-0" size={20} />
              <p className="text-sm text-neutral-700">{t.presence.formateurScanInfo}</p>
            </div>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            <Card>
              <h3 className="font-bold text-neutral-800 mb-3 flex items-center gap-2">
                <ScanFace size={18} className="text-primary-400" />
                Caméra — scan à l&apos;entrée
              </h3>
              <div className="relative aspect-video bg-neutral-900 rounded-xl overflow-hidden border-2 border-dashed border-primary-400">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                {scanning && (
                  <div className="absolute inset-0 flex items-center justify-center bg-neutral-900/50">
                    <div className="w-36 h-36 rounded-full border-4 border-primary-400 animate-scan-ring" />
                  </div>
                )}
                {lastDetected && !scanning && (
                  <div className="absolute bottom-0 inset-x-0 bg-primary-400/95 text-white p-3 text-center">
                    <p className="font-bold">{lastDetected.name}</p>
                    <p className="text-xs opacity-90">
                      Confiance {(lastDetected.confidence * 100).toFixed(0)}% — {t.presence.markedPresent}
                    </p>
                  </div>
                )}
              </div>
              <Button className="w-full mt-4" onClick={runFaceScan} disabled={scanning}>
                {scanning ? (
                  <>
                    <Spinner size={18} className="mr-2" />
                    Analyse en cours...
                  </>
                ) : (
                  <>
                    <ScanFace size={18} className="mr-2" />
                    {t.presence.launchDetection}
                  </>
                )}
              </Button>
            </Card>

            <Card>
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-neutral-800">Liste en direct</h3>
                <Badge variant="info">
                  {presentCount}/{rows.length} présents
                </Badge>
              </div>
              <div className="max-h-[320px] overflow-y-auto space-y-1">
                {rows.map((r) => (
                  <div
                    key={r.id}
                    className={cn(
                      'flex items-center justify-between py-2 px-2 rounded-lg border',
                      r.present ? 'bg-green-50 border-green-100' : 'border-transparent'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={r.name} size={32} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{r.name}</p>
                        {r.detectedAt && (
                          <p className="text-[10px] text-neutral-400">
                            Scan{' '}
                            {r.detectedAt.toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={r.present ? 'success' : 'danger'}>
                      {r.present ? t.status.present : t.status.absent}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <PresenceChecklist
            title={`Correction manuelle — ${selectedSession?.groupeName ?? 'Groupe'}`}
            rows={rows}
            onRowsChange={setRows}
            search={stagiaireSearch}
            onSearchChange={setStagiaireSearch}
          />
        </>
      ) : (
        <>
          <Card className="mb-4 !bg-neutral-50 border border-neutral-200">
            <div className="flex gap-3">
              <Info className="text-neutral-500 shrink-0" size={20} />
              <p className="text-sm text-neutral-700">{t.presence.formateurOnlineInfo}</p>
            </div>
          </Card>

          <PresenceChecklist
            title={`Cours en ligne — ${selectedSession?.groupeName ?? 'Groupe'}`}
            rows={rows}
            onRowsChange={setRows}
            search={stagiaireSearch}
            onSearchChange={setStagiaireSearch}
          />
        </>
      )}

      <Button className="mt-6" onClick={confirm}>
        Confirmer la séance
      </Button>
    </div>
  );
}
