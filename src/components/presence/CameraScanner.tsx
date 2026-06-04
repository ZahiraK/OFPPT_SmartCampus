import { useEffect, useState } from 'react';
import { Camera, CameraOff } from 'lucide-react';
import { useWebcam } from '@/hooks/useWebcam';
import { useFaceScan } from '@/hooks/useFaceScan';
import { isDemoMode } from '@/lib/firebase';
import { HIGH_CONFIDENCE } from '@/lib/faceMatch';
import type { Student, FaceMatchResult, FaceDetectionOverlay } from '@/types/attendance';
import { cn } from '@/lib/utils';

interface CameraScannerProps {
  students: Student[];
  enabled: boolean;
  onMatch: (match: FaceMatchResult) => void;
  className?: string;
}

function BboxOverlay({
  overlays,
  videoWidth,
  videoHeight,
}: {
  overlays: FaceDetectionOverlay[];
  videoWidth: number;
  videoHeight: number;
}) {
  if (!videoWidth || !videoHeight) return null;
  return (
    <>
      {overlays.map((o, i) => {
        const [bx1, by1, bx2, by2] = o.bbox;
        const left = ((videoWidth - bx2) / videoWidth) * 100;
        const top = (by1 / videoHeight) * 100;
        const w = ((bx2 - bx1) / videoWidth) * 100;
        const h = ((by2 - by1) / videoHeight) * 100;
        const variant = o.variant ?? ((o.confidence ?? 0) >= HIGH_CONFIDENCE ? 'ok' : 'warn');
        return (
          <div
            key={i}
            className="absolute pointer-events-none"
            style={{ left: `${left}%`, top: `${top}%`, width: `${w}%`, height: `${h}%` }}
          >
            <div
              className={cn(
                'absolute inset-0 border-2 rounded-sm',
                variant === 'spoof' && 'border-red-500',
                variant === 'ok' && 'border-green-400',
                variant === 'warn' && 'border-amber-400'
              )}
            />
            {o.label && (
              <span
                className={cn(
                  'absolute left-0 right-0 text-center text-xs font-bold text-white px-1 py-0.5 rounded',
                  variant === 'spoof' && 'bg-red-600',
                  variant === 'ok' && 'bg-green-600',
                  variant === 'warn' && 'bg-amber-600'
                )}
                style={{ top: '100%', marginTop: '2px' }}
              >
                {o.label}
                {o.confidence != null ? ` ${Math.round(o.confidence * 100)}%` : ''}
              </span>
            )}
          </div>
        );
      })}
    </>
  );
}

export function CameraScanner({ students, enabled, onMatch, className }: CameraScannerProps) {
  const { videoRef, setVideoRef, ready, error, errorMessage, onLoadedMetadata } = useWebcam(enabled);
  const { overlays, lastMatch, scanning, lowConfidence, status, spoofAlert } = useFaceScan(
    videoRef,
    students,
    enabled && ready,
    onMatch
  );
  const [dims, setDims] = useState({ w: 640, h: 480 });

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const update = () => setDims({ w: v.videoWidth || 640, h: v.videoHeight || 480 });
    v.addEventListener('loadedmetadata', update);
    update();
    return () => v.removeEventListener('loadedmetadata', update);
  }, [ready, videoRef]);

  return (
    <div className={cn('relative', className)}>
      {isDemoMode && (
        <div className="absolute top-3 right-3 z-20 px-3 py-1 bg-amber-500 text-white text-xs font-black rounded-lg">
          DEMO
        </div>
      )}
      <div className="relative aspect-video bg-neutral-900 rounded-xl overflow-hidden border-2 border-primary-400/50 min-h-[240px]">
        <video
          ref={setVideoRef}
          autoPlay
          playsInline
          muted
          onLoadedMetadata={onLoadedMetadata}
          className="w-full h-full object-cover z-0"
          style={{ transform: 'scaleX(-1)' }}
        />
        {enabled && ready && (
          <>
            <BboxOverlay overlays={overlays} videoWidth={dims.w} videoHeight={dims.h} />
            {scanning && (
              <div className="absolute inset-0 pointer-events-none border-2 border-primary-400/20 animate-pulse z-10" />
            )}
          </>
        )}
        {enabled && !ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-white text-sm bg-neutral-900/80 z-20 pointer-events-none">
            Démarrage caméra… (autorisez l&apos;accès si demandé)
          </div>
        )}
        {!enabled && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-400 gap-2 bg-neutral-900">
            <CameraOff size={40} />
            <p className="text-sm">Caméra désactivée</p>
          </div>
        )}
      </div>

      {status && (
        <p className="mt-2 text-sm text-neutral-600 bg-neutral-50 border border-neutral-200 p-2 rounded-lg">
          {status}
        </p>
      )}

      {spoofAlert && (
        <p
          className="mt-2 text-sm font-medium text-orange-800 bg-orange-50 border border-orange-200 p-3 rounded-lg"
          role="alert"
        >
          {spoofAlert}
        </p>
      )}

      {error && (
        <div className="mt-2 flex gap-2 text-sm text-danger bg-danger/10 p-3 rounded-lg">
          <CameraOff size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {lastMatch && !spoofAlert && (
        <div className="mt-2 flex items-center gap-2 text-sm text-success font-medium">
          <Camera size={16} />
          Reconnu : {lastMatch.name} ({Math.round(lastMatch.confidence * 100)}%)
        </div>
      )}

      {lowConfidence && lastMatch && (
        <p className="mt-1 text-xs text-amber-600">Confiance faible — confirmez dans la liste</p>
      )}
    </div>
  );
}
