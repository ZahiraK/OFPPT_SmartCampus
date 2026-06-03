import { useEffect, useRef, useState } from 'react';
import { captureFrameFromVideo, analyzeLiveFrame } from '@/lib/faceApi';
import type { Student, FaceMatchResult, FaceDetectionOverlay } from '@/types/attendance';

const INTERVAL_MS = 500;
const COOLDOWN_MS = 2500;

export function useLiveFaceScan(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  students: Student[],
  enabled: boolean,
  onMatch: (match: FaceMatchResult) => void,
  options?: { requireEmbedding?: boolean; previewLabel?: string }
) {
  const [overlays, setOverlays] = useState<FaceDetectionOverlay[]>([]);
  const busy = useRef(false);
  const lastId = useRef<string | null>(null);
  const lastAt = useRef(0);
  const onMatchRef = useRef(onMatch);
  onMatchRef.current = onMatch;

  const needEmbedding = options?.requireEmbedding !== false;
  const canScan =
    enabled && (needEmbedding ? students.some((s) => s.embedding?.length) : true);

  useEffect(() => {
    if (!canScan) {
      setOverlays([]);
      return;
    }

    const tick = async () => {
      const video = videoRef.current;
      if (!video || busy.current || !video.videoWidth) return;

      const frame = captureFrameFromVideo(video);
      if (!frame) return;

      busy.current = true;
      try {
        const { match, overlays: ovs } = await analyzeLiveFrame(
          frame,
          students,
          0.5,
          options?.previewLabel
        );
        setOverlays(ovs);

        if (!match || !needEmbedding) return;

        const now = Date.now();
        if (match.studentId === lastId.current && now - lastAt.current < COOLDOWN_MS) {
          return;
        }

        lastId.current = match.studentId;
        lastAt.current = now;
        onMatchRef.current(match);
      } catch {
        setOverlays([]);
      } finally {
        busy.current = false;
      }
    };

    const id = window.setInterval(tick, INTERVAL_MS);
    return () => clearInterval(id);
  }, [canScan, students, videoRef, options?.previewLabel, needEmbedding]);

  return { overlays };
}
