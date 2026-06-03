import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildReferencesFromStudents,
  identifyLiveDescriptor,
  loadBrowserFaceModels,
  scanLiveVideoFrame,
  type StudentFaceRef,
} from '@/lib/browserFaceEngine';
import { LivenessTracker } from '@/lib/livenessCheck';
import { HIGH_CONFIDENCE } from '@/lib/faceMatch';
import type { Student, FaceMatchResult, FaceDetectionOverlay } from '@/types/attendance';

const SCAN_GAP_MS = 180;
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
  const livenessRef = useRef(new LivenessTracker());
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
            ? `${n} visages prêts — rapprochez-vous puis clignez (pas de photo)`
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
        const detected = await scanLiveVideoFrame(
          video,
          refsRef.current,
          livenessRef.current.getTexturePatch()
        );
        if (cancelled) return;

        if (!detected.frame) {
          livenessRef.current.reset();
          setOverlays([]);
          setLastMatch(null);
          setStatus('Aucun visage — centre votre visage dans le cadre');
          return;
        }

        const { bbox, livenessSample, texturePatch } = detected.frame;
        livenessRef.current.setTexturePatch(texturePatch);
        livenessRef.current.add(livenessSample);
        const live = livenessRef.current.evaluate();

        if (live.blockIdentity) {
          setLastMatch(null);
          if (live.isSpoof) {
            setOverlays([]);
            setStatus(live.hint);
            return;
          }
          setOverlays([
            {
              bbox,
              label: live.hint,
              variant: 'warn',
            },
          ]);
          setStatus(live.hint);
          return;
        }

        if (!live.isLive || refsRef.current.length === 0) {
          setLastMatch(null);
          setOverlays([
            { bbox, label: live.hint, variant: 'warn' },
          ]);
          setStatus(live.hint);
          return;
        }

        const identified = identifyLiveDescriptor(
          livenessSample.descriptor,
          refsRef.current,
          bbox
        );

        if (!identified.match) {
          setLastMatch(null);
          setOverlays(identified.overlays);
          setStatus('Visage en direct — non reconnu dans la liste');
          return;
        }

        setOverlays(identified.overlays);
        setStatus('Visage réel confirmé — présence enregistrée');
        tryMark(identified.match);
      } catch (e) {
        setOverlays([]);
        setLastMatch(null);
        setStatus(e instanceof Error ? e.message : 'Erreur scan');
      }
    };

    const loop = async () => {
      while (!cancelled) {
        await runOnce();
        if (cancelled) break;
        await new Promise((r) => setTimeout(r, SCAN_GAP_MS));
      }
    };

    void loop();

    return () => {
      cancelled = true;
      livenessRef.current.reset();
      setScanning(false);
    };
  }, [enabled, modelsLoaded, videoRef]);

  return { overlays, lastMatch, scanning, lowConfidence, apiError: null, status, refsReady };
}
