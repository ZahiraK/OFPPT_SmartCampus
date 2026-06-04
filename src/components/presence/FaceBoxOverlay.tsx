import type { FaceDetectionOverlay } from '@/types/attendance';
import { cn } from '@/lib/utils';

interface FaceBoxOverlayProps {
  overlays: FaceDetectionOverlay[];
  videoWidth: number;
  videoHeight: number;
  /** Vidéo affichée en miroir (scaleX(-1)) */
  mirrored?: boolean;
}

/** Rectangle autour du visage + nom en dessous */
export function FaceBoxOverlay({ overlays, videoWidth, videoHeight, mirrored = true }: FaceBoxOverlayProps) {
  if (!videoWidth || !videoHeight || !overlays.length) return null;

  return (
    <>
      {overlays.map((o, i) => {
        const [bx1, by1, bx2, by2] = o.bbox;
        const [x1, y1, x2, y2] = mirrored
          ? ([videoWidth - bx2, by1, videoWidth - bx1, by2] as [number, number, number, number])
          : o.bbox;
        const left = (x1 / videoWidth) * 100;
        const top = (y1 / videoHeight) * 100;
        const w = ((x2 - x1) / videoWidth) * 100;
        const h = ((y2 - y1) / videoHeight) * 100;
        const confident = (o.confidence ?? 0) >= 0.5;

        return (
          <div key={i} className="absolute pointer-events-none" style={{ left: `${left}%`, top: `${top}%`, width: `${w}%`, height: `${h}%` }}>
            <div
              className={cn(
                'absolute inset-0 border-[3px] rounded-sm transition-all duration-150',
                confident ? 'border-green-400 shadow-[0_0_16px_rgba(74,222,128,0.7)]' : 'border-amber-400'
              )}
            />
            {o.label && (
              <div
                className={cn(
                  'absolute left-0 right-0 text-center text-xs font-bold text-white px-1 py-0.5 rounded whitespace-nowrap',
                  confident ? 'bg-green-600' : 'bg-amber-600'
                )}
                style={{ top: '100%', marginTop: '2px' }}
              >
                {o.label}
                {o.confidence != null ? ` ${Math.round(o.confidence * 100)}%` : ''}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
