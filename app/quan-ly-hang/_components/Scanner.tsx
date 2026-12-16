"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

type ScannerProps = {
  open: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
};

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>;
};

type BarcodeDetectorCtor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorLike;

type ScannerControls = { stop: () => void };

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorCtor;
  }
}

export default function Scanner({ open, onClose, onScan }: ScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const zxingControlsRef = useRef<ScannerControls | null>(null);
  const [manual, setManual] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const emitScan = useEffectEvent((code: string) => {
    onScan(code);
  });

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setError(null);
    setHint(null);
    setCameraReady(false);
    setManual("");

    async function startNativeDetector(video: HTMLVideoElement) {
      if (!window.BarcodeDetector) return false;
      const detector = new window.BarcodeDetector({
        formats: ["ean_13", "ean_8", "code_128", "qr_code", "upc_a", "upc_e"],
      });

      const tick = async () => {
        if (cancelled || !videoRef.current) return;
        try {
          if (video.readyState >= 2) {
            const codes = await detector.detect(video);
            const value = codes[0]?.rawValue?.trim();
            if (value) {
              emitScan(value);
              return;
            }
          }
        } catch {
          // Giữ vòng quét; lỗi tạm thời là bình thường.
        }
        rafRef.current = window.setTimeout(() => {
          void tick();
        }, 180) as unknown as number;
      };
      void tick();
      return true;
    }

    async function startZxing(stream: MediaStream, video: HTMLVideoElement) {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const reader = new BrowserMultiFormatReader(undefined, {
        delayBetweenScanAttempts: 120,
        delayBetweenScanSuccess: 800,
      });

      const controls = await reader.decodeFromStream(
        stream,
        video,
        (result) => {
          if (cancelled || !result) return;
          const value = result.getText()?.trim();
          if (!value) return;
          cancelled = true;
          controls.stop();
          zxingControlsRef.current = null;
          emitScan(value);
        },
      );
      zxingControlsRef.current = controls;
      setHint("Đưa mã vạch vào khung — đang quét…");
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Máy này không mở được camera. Hãy nhập mã bên dưới.");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute("playsinline", "true");
        video.setAttribute("webkit-playsinline", "true");
        await video.play();
        if (cancelled) return;
        setCameraReady(true);

        const usedNative = await startNativeDetector(video);
        if (cancelled) return;
        if (usedNative) {
          setHint("Đưa mã vạch vào khung — đang quét…");
          return;
        }

        // Safari / iOS và nhiều trình duyệt khác: dùng ZXing.
        await startZxing(stream, video);
      } catch (err) {
        const message =
          err instanceof Error && /NotAllowed|Permission/i.test(err.message)
            ? "Chưa được cấp quyền camera. Hãy cho phép camera rồi thử lại, hoặc nhập mã."
            : "Không mở được camera. Hãy nhập mã sản phẩm thay thế.";
        setError(message);
      }
    }

    void start();

    return () => {
      cancelled = true;
      if (rafRef.current != null) {
        window.clearTimeout(rafRef.current);
        rafRef.current = null;
      }
      zxingControlsRef.current?.stop();
      zxingControlsRef.current = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="shelfcode-scanner"
      role="dialog"
      aria-modal="true"
      aria-label="Quét sản phẩm"
    >
      <div className="shelfcode-scanner-frame">
        <header className="shelfcode-scanner-head">
          <p className="shelfcode-scanner-kicker">Quét mã vạch</p>
          <button type="button" className="shelfcode-ghost" onClick={onClose}>
            Đóng
          </button>
        </header>

        <div className="shelfcode-viewfinder">
          <video
            ref={videoRef}
            className="shelfcode-video"
            playsInline
            muted
            autoPlay
          />
          <div className="shelfcode-reticle" aria-hidden="true" />
          {!cameraReady ? (
            <p className="shelfcode-viewfinder-hint">Đang mở camera…</p>
          ) : null}
        </div>

        {hint && !error ? <p className="shelfcode-scan-hint">{hint}</p> : null}
        {error ? <p className="shelfcode-scan-error">{error}</p> : null}

        <form
          className="shelfcode-manual"
          onSubmit={(e) => {
            e.preventDefault();
            const code = manual.trim();
            if (!code) return;
            onScan(code);
          }}
        >
          <label htmlFor="shelfcode-manual-code">Hoặc nhập mã hàng</label>
          <div className="shelfcode-manual-row">
            <input
              id="shelfcode-manual-code"
              inputMode="numeric"
              autoComplete="off"
              placeholder="vd. 8934567890001"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
            />
            <button type="submit" className="shelfcode-primary">
              Dùng
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
