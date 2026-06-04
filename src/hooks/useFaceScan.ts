import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildReferencesFromStudents,
  identifyLiveDescriptor,
  loadBrowserFaceModels,
  scanLiveVideoFrame,
  type StudentFaceRef,
} from '@/lib/browserFaceEngine';
import { LivenessTracker } from '@/lib/livenessCheck';
import { analyzeLiveFrame, captureFrameFromVideo, checkFaceApiHealth } from '@/lib/faceApi';
import { HIGH_CONFIDENCE, MATCH_THRESHOLD } from '@/lib/faceMatch';
import { hydrateEmbeddingsFromPhotos } from '@/services/attendanceService';
import { isDemoMode } from '@/lib/firebase';
import type { Student, FaceMatchResult, FaceDetectionOverlay } from '@/types/attendance';

const BROWSER_SCAN_MS = 110;
const INSIGHTFACE_SCAN_MS = 400;
const COOLDOWN_MS = 2000;

type ScanEngine = 'loading' | 'insightface' | 'browser';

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
  const [status, setStatus] = useState<string>('Initialisation…');
  const [engine, setEngine] = useState<ScanEngine>('loading');
  const onRecognizedRef = useRef(onRecognized);
  const lastMarkAt = useRef<Record<string, number>>({});
  const refsRef = useRef<StudentFaceRef[]>([]);
  const studentsForMatchRef = useRef<Student[]>(students);
  const livenessRef = useRef(new LivenessTracker());
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [refsReady, setRefsReady] = useState(false);
  const [spoofAlert, setSpoofAlert] = useState<string | null>(null);
  const spoofTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const studentKey = useMemo(
    () => students.map((s) => `${s.id}:${s.photoURL ?? ''}:${s.embedding?.length ?? 0}`).join('|'),
    [students]
  );

  onRecognizedRef.current = onRecognized;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (isDemoMode) {
        setEngine('browser');
        return;
      }
      const health = await checkFaceApiHealth();
      if (cancelled) return;
      setEngine(health.liveness ? 'insightface' : 'browser');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (engine === 'loading') return;

    let cancelled = false;
    setRefsReady(false);
    setModelsLoaded(false);
    studentsForMatchRef.current = students;

    (async () => {
      try {
        if (engine === 'insightface') {
          setStatus('InsightFace — préparation des visages…');
          await loadBrowserFaceModels();
          const hydrated = await hydrateEmbeddingsFromPhotos(students);
          refsRef.current = await buildReferencesFromStudents(students);
          if (cancelled) return;
          studentsForMatchRef.current = hydrated;
          const nEmb = hydrated.filter((s) => s.embedding?.length).length;
          const nRefs = refsRef.current.length;
          setModelsLoaded(true);
          setRefsReady(nEmb > 0 || nRefs > 0);
          setStatus(
            nEmb > 0 || nRefs > 0
              ? `${Math.max(nEmb, nRefs)} élèves — scan + anti-photo`
              : 'Ajoutez des photos dans le dossier photos/ (stag-001.jpg, …) puis rechargez'
          );
          return;
        }

        setStatus('Chargement modèle navigateur…');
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
            ? `${n} visages prêts — regardez la caméra`
            : 'Aucune photo dans photos/ (nom = id élève, ex. stag-001.jpg)'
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
  }, [engine, studentKey, students]);

  useEffect(() => {
    if (!enabled || !modelsLoaded || engine === 'loading') {
      setOverlays([]);
      setScanning(false);
      return;
    }

    setScanning(true);
    let cancelled = false;

    const showSpoofAlert = (message: string) => {
      setLastMatch(null);
      setLowConfidence(false);
      setSpoofAlert(message);
      if (spoofTimerRef.current) clearTimeout(spoofTimerRef.current);
      spoofTimerRef.current = setTimeout(() => setSpoofAlert(null), 3000);
    };

    const tryMark = (match: FaceMatchResult) => {
      setLastMatch(match);
      setLowConfidence(match.confidence < HIGH_CONFIDENCE);
      setSpoofAlert(null);

      const now = Date.now();
      const last = lastMarkAt.current[match.studentId] ?? 0;
      if (now - last < COOLDOWN_MS) return;

      lastMarkAt.current[match.studentId] = now;
      onRecognizedRef.current?.(match);
    };

    const runInsightFace = async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;

      const frame = captureFrameFromVideo(video);
      if (!frame) return;

      try {
        const analysis = await analyzeLiveFrame(
          frame,
          studentsForMatchRef.current,
          MATCH_THRESHOLD
        );
        if (cancelled) return;

        setOverlays(analysis.overlays);

        if (analysis.spoof) {
          showSpoofAlert(`⚠️ Photo détectée — présentez votre vrai visage`);
          setStatus(analysis.spoof.message);
          return;
        }

        if (analysis.overlays.some((o) => o.variant === 'spoof')) {
          showSpoofAlert('⚠️ Photo détectée — présentez votre vrai visage');
          return;
        }

        let match = analysis.match;

        if (!match && refsRef.current.length > 0 && analysis.overlays.length > 0) {
          const detected = await scanLiveVideoFrame(video, refsRef.current, null);
          if (detected.frame) {
            const id = identifyLiveDescriptor(
              detected.frame.livenessSample.descriptor,
              refsRef.current,
              detected.frame.bbox
            );
            match = id.match;
            if (match) setOverlays(id.overlays);
          }
        }

        if (!match) {
          setLastMatch(null);
          setStatus(
            analysis.overlays.length
              ? 'Visage détecté — non reconnu (même nom que sur la photo ?)'
              : 'Aucun visage — centrez-vous dans le cadre'
          );
          return;
        }

        setStatus(`${match.name} — présent ✓`);
        tryMark(match);
      } catch (e) {
        setOverlays([]);
        setLastMatch(null);
        setStatus(e instanceof Error ? e.message : 'Erreur API — npm run dev:api:insightface ?');
      }
    };

    const runBrowser = async () => {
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
          setStatus('Aucun visage — centrez votre visage');
          return;
        }

        const { bbox, livenessSample, texturePatch } = detected.frame;
        livenessRef.current.setTexturePatch(texturePatch);
        livenessRef.current.add(livenessSample);
        const live = livenessRef.current.evaluate();

        if (live.blockIdentity) {
          setLastMatch(null);
          if (live.isSpoof) {
            showSpoofAlert('⚠️ Photo détectée — présentez votre vrai visage');
            setStatus(live.hint);
            return;
          }
          setOverlays([{ bbox, label: live.hint, variant: 'warn' }]);
          setStatus(live.hint);
          return;
        }

        if (!live.isLive || refsRef.current.length === 0) {
          setLastMatch(null);
          setOverlays([{ bbox, label: live.hint, variant: 'warn' }]);
          setStatus(live.hint);
          return;
        }

        const identified = identifyLiveDescriptor(
          livenessSample.descriptor,
          refsRef.current,
          bbox
        );

        setOverlays(identified.overlays);

        if (!identified.match) {
          setLastMatch(null);
          setStatus('Visage détecté — non reconnu dans la classe');
          return;
        }

        setStatus(`${identified.match.name} — présent ✓`);
        tryMark(identified.match);
      } catch (e) {
        setOverlays([]);
        setLastMatch(null);
        setStatus(e instanceof Error ? e.message : 'Erreur scan');
      }
    };

    const gap = engine === 'insightface' ? INSIGHTFACE_SCAN_MS : BROWSER_SCAN_MS;

    const loop = async () => {
      while (!cancelled) {
        if (engine === 'insightface') await runInsightFace();
        else await runBrowser();
        if (cancelled) break;
        await new Promise((r) => setTimeout(r, gap));
      }
    };

    void loop();

    return () => {
      cancelled = true;
      livenessRef.current.reset();
      if (spoofTimerRef.current) clearTimeout(spoofTimerRef.current);
      setScanning(false);
    };
  }, [enabled, modelsLoaded, engine, videoRef, students]);

  return {
    overlays,
    lastMatch,
    scanning,
    lowConfidence,
    apiError: null,
    status,
    refsReady,
    spoofAlert,
  };
}
