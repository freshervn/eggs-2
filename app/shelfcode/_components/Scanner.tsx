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

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorCtor;
  }
}

export default function Scanner({ open, onClose, onScan }: ScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [manual, setManual] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [supported, setSupported] = useState(true);

  const emitScan = useEffectEvent((code: string) => {
    onScan(code);
  });

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setError(null);
    setCameraReady(false);
    setManual("");

    async function start() {
      const hasDetector = typeof window.BarcodeDetector === "function";
      setSupported(hasDetector);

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
        await video.play();
        setCameraReady(true);

        if (!hasDetector || !window.BarcodeDetector) {
          setError(
            "Quét tự động cần Chrome trên Android. Bạn vẫn có thể nhập mã.",
          );
          return;
        }

        const detector = new window.BarcodeDetector({
          formats: ["ean_13", "ean_8", "code_128", "qr_code", "upc_a", "upc_e"],
        });

        const tick = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const codes = await detector.detect(videoRef.current);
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
      } catch {
        setError("Không mở được camera. Hãy nhập mã sản phẩm thay thế.");
      }
    }

    void start();

    return () => {
      cancelled = true;
      if (rafRef.current != null) {
        window.clearTimeout(rafRef.current);
        rafRef.current = null;
      }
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

        {error ? <p className="shelfcode-scan-error">{error}</p> : null}
        {!supported && !error ? (
          <p className="shelfcode-scan-error">
            Trình duyệt này không đọc được mã vạch tự động. Hãy nhập mã bên dưới.
          </p>
        ) : null}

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
