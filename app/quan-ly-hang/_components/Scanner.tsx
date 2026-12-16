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

function isIosSafari() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const webkit = /WebKit/.test(ua);
  const chromeIos = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return iOS && webkit && !chromeIos;
}

export default function Scanner({ open, onClose, onScan }: ScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [manual, setManual] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [decodingPhoto, setDecodingPhoto] = useState(false);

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
    setDecodingPhoto(false);

    function clearTimer() {
      if (timerRef.current != null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }

    async function createReader() {
      const [{ BrowserMultiFormatReader, BarcodeFormat }, { DecodeHintType }] =
        await Promise.all([
          import("@zxing/browser"),
          import("@zxing/library"),
        ]);

      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
        BarcodeFormat.QR_CODE,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);
      return new BrowserMultiFormatReader(hints);
    }

    async function startNativeDetector(video: HTMLVideoElement) {
      if (!window.BarcodeDetector) return false;
      // iOS Safari đôi khi expose API giả / không ổn — bỏ qua, dùng ZXing.
      if (isIosSafari()) return false;

      try {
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
            // tiếp tục quét
          }
          timerRef.current = window.setTimeout(() => {
            void tick();
          }, 160) as unknown as number;
        };
        void tick();
        return true;
      } catch {
        return false;
      }
    }

    /**
     * Vòng quét canvas — ổn định hơn decodeFromStream trên iPhone Safari.
     * Cắt vùng giữa khung (reticle) rồi decode.
     */
    async function startCanvasLoop(video: HTMLVideoElement) {
      const reader = await createReader();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) {
        setError("Trình duyệt không hỗ trợ quét. Hãy chụp ảnh hoặc nhập mã.");
        return;
      }

      setHint(
        isIosSafari()
          ? "Giữ mã trong khung, đủ sáng — hoặc dùng Chụp ảnh bên dưới"
          : "Đưa mã vạch vào khung xanh — giữ vững 1–2 giây…",
      );

      const tick = () => {
        if (cancelled) return;
        try {
          if (video.readyState >= 2 && video.videoWidth > 0) {
            const vw = video.videoWidth;
            const vh = video.videoHeight;
            // Cắt vùng giữa gần với khung xanh trên UI
            const cropW = Math.max(32, Math.floor(vw * 0.84));
            const cropH = Math.max(32, Math.floor(vh * 0.42));
            const sx = Math.floor((vw - cropW) / 2);
            const sy = Math.floor((vh - cropH) / 2);
            canvas.width = cropW;
            canvas.height = cropH;
            ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
            try {
              const result = reader.decodeFromCanvas(canvas);
              const value = result.getText()?.trim();
              if (value) {
                emitScan(value);
                return;
              }
            } catch {
              // NotFoundException — chưa thấy mã
            }
          }
        } catch {
          // frame lỗi tạm thời
        }
        timerRef.current = window.setTimeout(tick, 120) as unknown as number;
      };

      tick();
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Máy này không mở được camera. Hãy chụp ảnh hoặc nhập mã.");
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

        // Thử bật lấy nét liên tục nếu thiết bị hỗ trợ (Android/một số máy).
        const track = stream.getVideoTracks()[0];
        try {
          await track.applyConstraints({
            // @ts-expect-error — advanced focus không nằm trong DOM lib chuẩn
            advanced: [{ focusMode: "continuous" }],
          });
        } catch {
          // bỏ qua
        }

        const video = videoRef.current;
        if (!video) return;
        video.setAttribute("playsinline", "true");
        video.setAttribute("webkit-playsinline", "true");
        video.muted = true;
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;
        setCameraReady(true);

        const usedNative = await startNativeDetector(video);
        if (cancelled) return;
        if (usedNative) {
          setHint("Đưa mã vạch vào khung xanh — giữ vững 1–2 giây…");
          return;
        }

        await startCanvasLoop(video);
      } catch (err) {
        const message =
          err instanceof Error && /NotAllowed|Permission/i.test(err.message)
            ? "Chưa được cấp quyền camera. Hãy cho phép camera rồi thử lại, hoặc chụp ảnh / nhập mã."
            : "Không mở được camera. Hãy chụp ảnh hoặc nhập mã bên dưới.";
        setError(message);
      }
    }

    void start();

    return () => {
      cancelled = true;
      clearTimer();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open]);

  async function decodeImageFile(file: File) {
    setDecodingPhoto(true);
    setError(null);
    setHint("Đang đọc mã từ ảnh…");
    try {
      const [{ BrowserMultiFormatReader, BarcodeFormat }, { DecodeHintType }] =
        await Promise.all([
          import("@zxing/browser"),
          import("@zxing/library"),
        ]);
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
        BarcodeFormat.QR_CODE,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);
      const reader = new BrowserMultiFormatReader(hints);

      const url = URL.createObjectURL(file);
      try {
        const result = await reader.decodeFromImageUrl(url);
        const value = result.getText()?.trim();
        if (value) {
          emitScan(value);
          return;
        }
        setError("Không đọc được mã trong ảnh. Thử chụp gần hơn, rõ nét hơn.");
        setHint(null);
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      setError("Không đọc được mã trong ảnh. Thử chụp gần hơn hoặc nhập mã tay.");
      setHint(null);
    } finally {
      setDecodingPhoto(false);
    }
  }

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

        <div className="shelfcode-scan-actions">
          <button
            type="button"
            className="shelfcode-primary"
            disabled={decodingPhoto}
            onClick={() => fileInputRef.current?.click()}
          >
            {decodingPhoto ? "Đang đọc ảnh…" : "Chụp ảnh để quét"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="shelfcode-file-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void decodeImageFile(file);
            }}
          />
        </div>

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
              placeholder="vd. 8935210306265"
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
