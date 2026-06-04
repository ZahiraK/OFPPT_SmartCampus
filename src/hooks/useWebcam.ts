import { useCallback, useEffect, useRef, useState } from 'react';

export function useWebcam(enabled: boolean) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mountIdRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attachStream = useCallback(() => {
    const el = videoRef.current;
    const stream = streamRef.current;
    if (!el || !stream) return;

    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }

    void el
      .play()
      .then(() => setReady(true))
      .catch(() => setError('Lecture vidéo bloquée — cliquez sur la page puis réessayez'));
  }, []);

  const setVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      videoRef.current = node;
      if (node && streamRef.current) attachStream();
    },
    [attachStream]
  );

  useEffect(() => {
    if (!enabled) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setReady(false);
      setError(null);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Caméra indisponible — utilisez Chrome/Edge sur localhost ou HTTPS');
      return;
    }

    const mountId = ++mountIdRef.current;
    setReady(false);
    setError(null);

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .then((stream) => {
        if (mountId !== mountIdRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        attachStream();
      })
      .catch(() => {
        if (mountId !== mountIdRef.current) return;
        setError(
          "Caméra refusée — cliquez sur l'icône cadenas à gauche de l'URL et autorisez la caméra"
        );
      });

    return () => {
      mountIdRef.current += 1;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setReady(false);
    };
  }, [enabled, attachStream]);

  const onLoadedMetadata = useCallback(() => {
    attachStream();
    setReady(true);
  }, [attachStream]);

  return {
    videoRef,
    setVideoRef,
    ready,
    error,
    errorMessage: error ?? '',
    onLoadedMetadata,
    status: (!enabled ? 'idle' : error ? 'denied' : ready ? 'active' : 'idle') as
      | 'idle'
      | 'active'
      | 'denied'
      | 'error',
  };
}
