import { useCallback, useEffect, useState } from 'react';
import { Camera, CheckCircle, ScanFace } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { useWebcam } from '@/hooks/useWebcam';
import { useLiveFaceScan } from '@/hooks/useLiveFaceScan';
import { FaceBoxOverlay } from '@/components/presence/FaceBoxOverlay';
import { captureFrameFromVideo, extractEmbedding, extractEmbeddingFromPhotoUrl } from '@/lib/faceApi';
import { studentDisplayName } from '@/lib/faceMatch';
import {
  DEFAULT_GROUPE,
  fetchStudentsByGroupe,
  saveStudentFaceProfile,
  saveStudentEmbedding,
} from '@/services/attendanceService';
import type { Student } from '@/types/attendance';

export function EnrollPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dims, setDims] = useState({ w: 640, h: 480 });
  const { videoRef, ready, error: camError } = useWebcam(true);

  const selected = students.find((s) => s.id === selectedId);
  const displayName = selected ? studentDisplayName(selected) : '';

  useEffect(() => {
    (async () => {
      const list = await fetchStudentsByGroupe(DEFAULT_GROUPE);
      setStudents(list);
      if (list[0]) setSelectedId(list[0].id);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const update = () => setDims({ w: v.videoWidth || 640, h: v.videoHeight || 480 });
    v.addEventListener('loadedmetadata', update);
    update();
    return () => v.removeEventListener('loadedmetadata', update);
  }, [videoRef, ready]);

  const { overlays } = useLiveFaceScan(
    videoRef,
    students.filter((s) => s.embedding?.length),
    ready && Boolean(selected),
    () => {},
    { requireEmbedding: false, previewLabel: displayName }
  );

  const captureForAccount = useCallback(async () => {
    if (!selected) {
      toast.error('Choisissez un stagiaire');
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    const frame = captureFrameFromVideo(video);
    if (!frame) {
      toast.error('Caméra non prête');
      return;
    }

    setSaving(true);
    try {
      const { embedding } = await extractEmbedding(frame);
      await saveStudentFaceProfile(selected.id, embedding, frame);
      setStudents((prev) =>
        prev.map((s) => (s.id === selected.id ? { ...s, embedding } : s))
      );
      toast.success(`Visage associé au compte ${displayName}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur API visage');
    } finally {
      setSaving(false);
    }
  }, [selected, displayName, videoRef]);

  const linkFromDbPhoto = useCallback(async () => {
    if (!selected?.photoURL) {
      toast.error('Aucune photo sur ce compte (import Excel/Cloudinary)');
      return;
    }
    setSaving(true);
    try {
      const embedding = await extractEmbeddingFromPhotoUrl(selected.photoURL);
      await saveStudentEmbedding(selected.id, embedding);
      setStudents((prev) =>
        prev.map((s) => (s.id === selected.id ? { ...s, embedding } : s))
      );
      toast.success(`Compte ${displayName} — visage pris depuis la photo BDD`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'API visage requise (port 8000)');
    } finally {
      setSaving(false);
    }
  }, [selected, displayName]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-bold mb-2 flex items-center gap-2">
        <ScanFace className="text-primary-400" />
        Inscription visage
      </h1>
      <p className="text-sm text-neutral-600 mb-6">
        Choisissez le <strong>compte stagiaire</strong>, scannez le visage à la caméra, puis associez-le à
        ce compte (comme avant). La photo BDD reste affichée à titre de référence.
      </p>

      <Card className="p-4 mb-4">
        <label className="block text-sm font-medium mb-2">Compte stagiaire</label>
        <select
          className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {studentDisplayName(s)} — {s.id}
              {s.embedding?.length ? ' ✓' : ''}
            </option>
          ))}
        </select>

        {selected && (
          <div className="flex items-center gap-3 mt-4">
            <Avatar name={displayName} src={selected.photoURL} size={56} />
            <div>
              <p className="font-medium">{displayName}</p>
              <p className="text-xs text-neutral-500">{selected.email}</p>
              {selected.embedding?.length ? (
                <Badge variant="success" className="mt-1">
                  <CheckCircle size={12} className="inline mr-1" />
                  Visage enregistré
                </Badge>
              ) : (
                <Badge variant="warning" className="mt-1">
                  À scanner
                </Badge>
              )}
            </div>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <div className="relative aspect-video bg-neutral-900 rounded-xl overflow-hidden mb-4">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }}
          />
          <FaceBoxOverlay overlays={overlays} videoWidth={dims.w} videoHeight={dims.h} />
          {saving && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-sm">
              Enregistrement…
            </div>
          )}
        </div>
        {camError && <p className="text-sm text-danger mb-3">{camError}</p>}
        <Button className="w-full" onClick={captureForAccount} disabled={saving || !selected}>
          <Camera size={18} />
          Scanner et associer à {displayName || '…'}
        </Button>
        {selected?.photoURL && (
          <Button
            variant="secondary"
            className="w-full mt-2"
            onClick={linkFromDbPhoto}
            disabled={saving || !selected}
          >
            Utiliser la photo déjà en BDD (Cloudinary)
          </Button>
        )}
        <p className="text-xs text-neutral-500 mt-2 text-center">
          Scan live : rectangle + nom. Puis présence auto sur le compte reconnu.
        </p>
      </Card>
    </div>
  );
}
