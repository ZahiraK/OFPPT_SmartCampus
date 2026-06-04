import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useWebcam } from '@/hooks/useWebcam';
import { useLiveFaceScan } from '@/hooks/useLiveFaceScan';
import { FaceBoxOverlay } from '@/components/presence/FaceBoxOverlay';
import { checkFaceApiHealth } from '@/lib/faceApi';
import { isDemoMode } from '@/lib/firebase';
import type { Student, FaceMatchResult } from '@/types/attendance';

interface LiveCameraScannerProps {
  students: Student[];
  onMatch: (match: FaceMatchResult) => void;
}

export function LiveCameraScanner({ students, onMatch }: LiveCameraScannerProps) {
  const { videoRef, ready, error } = useWebcam(true);
  const [dims, setDims] = useState({ w: 640, h: 480 });
  const [apiOk, setApiOk] = useState<boolean | null>(null);

  const { overlays } = useLiveFaceScan(videoRef, students, ready, onMatch);

  useEffect(() => {
    if (isDemoMode) {
      setApiOk(true);
      return;
    }
    checkFaceApiHealth().then((h) => setApiOk(h.ok));
    const id = window.setInterval(
      () => checkFaceApiHealth().then((h) => setApiOk(h.ok)),
      8000
    );
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const update = () => setDims({ w: v.videoWidth || 640, h: v.videoHeight || 480 });
    v.addEventListener('loadedmetadata', update);
    update();
    return () => v.removeEventListener('loadedmetadata', update);
  }, [videoRef, ready]);

  return (
    <div className="space-y-2">
      {apiOk === false && !isDemoMode && (
        <div className="flex gap-2 items-start p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <span>API visage hors ligne — npm run dev:api</span>
        </div>
      )}
      <div className="relative aspect-video bg-neutral-900 rounded-xl overflow-hidden border-2 border-primary-400/50">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />
        <FaceBoxOverlay overlays={overlays} videoWidth={dims.w} videoHeight={dims.h} />
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-white text-sm">
            Démarrage caméra…
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-red-200 bg-neutral-900/90">
            {error}
          </div>
        )}
        <p className="absolute top-2 left-2 text-[10px] text-white/80 bg-black/40 px-2 py-0.5 rounded">
          Scan automatique — placez le visage
        </p>
      </div>
    </div>
  );
}
