import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildReferencesFromStudents,
  loadBrowserFaceModels,
  matchVideoToReferences,
  type StudentFaceRef,
} from '@/lib/browserFaceEngine';
import { HIGH_CONFIDENCE } from '@/lib/faceMatch';
import type { Student, FaceMatchResult, FaceDetectionOverlay } from '@/types/attendance';

const SCAN_GAP_MS = 400;
const COOLDOWN_MS = 2000;

export function useFaceScan(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  students: Student[],
  enabled: boolean,
  onRecognized?: (match: FaceMatchResult) => void
) {
  const [overlays, setOverlays] = useState<FaceDetectionOverlay[]>([]);
  const [lastMatch, setLastMatch] = useState<FaceMatchResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [lowConfidence, setLowConfidence] = useState(false);
  const [status, setStatus] = useState<string>('Chargement modèle IA…');
  const onRecognizedRef = useRef(onRecognized);
  const lastMarkAt = useRef<Record<string, number>>({});
  const refsRef = useRef<StudentFaceRef[]>([]);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [refsReady, setRefsReady] = useState(false);

  const studentKey = useMemo(
    () => students.map((s) => `${s.id}:${s.photoURL ?? ''}`).join('|'),
    [students]
  );

  onRecognizedRef.current = onRecognized;

  useEffect(() => {
    let cancelled = false;
    setRefsReady(false);
    setModelsLoaded(false);

    (async () => {
      try {
        setStatus('Chargement modèle IA…');
        await loadBrowserFaceModels();
        if (cancelled) return;
        setModelsLoaded(true);
        setStatus('Analyse des photos élèves…');

        refsRef.current = await buildReferencesFromStudents(students, (done, total) => {
          if (!cancelled) setStatus(`Photos ${done}/${total}…`);
        });

        if (cancelled) return;

        const n = refsRef.current.length;
        setRefsReady(n > 0);
        setStatus(
          n > 0
            ? `${n} visages prêts — placez-vous devant la caméra`
            : 'Aucun visage dans les photos — relancez npm run import-students'
        );
      } catch (e) {
        if (!cancelled) {
          setStatus(e instanceof Error ? e.message : 'Erreur chargement IA');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [studentKey, students]);

  useEffect(() => {
    if (!enabled || !modelsLoaded) {
      setOverlays([]);
      setScanning(false);
      return;
    }

    setScanning(true);
    let cancelled = false;
    let scanError = '';

    const tryMark = (match: FaceMatchResult) => {
      setLastMatch(match);
      setLowConfidence(match.confidence < HIGH_CONFIDENCE);

      const now = Date.now();
      const last = lastMarkAt.current[match.studentId] ?? 0;
      if (now - last < COOLDOWN_MS) return;

      lastMarkAt.current[match.studentId] = now;
      onRecognizedRef.current?.(match);
    };

    const runOnce = async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;

      try {
        const result = await matchVideoToReferences(video, refsRef.current);
        if (cancelled) return;
        setOverlays(result.overlays);
        scanError = '';
        if (result.match && refsRef.current.length > 0) {
          tryMark(result.match);
        }
      } catch (e) {
        scanError = e instanceof Error ? e.message : 'Erreur scan';
        setOverlays([]);
      }
    };

    const loop = async () => {
      while (!cancelled) {
        await runOnce();
        if (cancelled) break;
        if (scanError) {
          setStatus(`Scan : ${scanError}`);
        }
        await new Promise((r) => setTimeout(r, SCAN_GAP_MS));
      }
    };

    void loop();

    return () => {
      cancelled = true;
      setScanning(false);
    };
  }, [enabled, modelsLoaded, videoRef]);

  return { overlays, lastMatch, scanning, lowConfidence, apiError: null, status };
}
