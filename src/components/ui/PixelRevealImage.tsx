"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image, { type ImageProps } from "next/image";
import { cn } from "@/lib/utils";

export interface PixelRevealImageProps
  extends Omit<ImageProps, "src" | "alt" | "onLoad" | "onError"> {
  src: string;
  alt: string;
  /** Render a plain <img> instead of next/image when aspect dimensions are unknown. */
  nativeImg?: boolean;
  /** Additional className for the outer wrapper container. */
  wrapperClassName?: string;
  /** Pixel matrix columns & rows. Higher values yield finer pixels. */
  cols?: number;
  rows?: number;
  /** Use light tiles for white logo containers (sponsors, bazaar photo frames). */
  surface?: "dark" | "light";
  /** Text displayed if the image fails to load. */
  errorLabel?: string;
  onImageLoad?: () => void;
  onImageError?: () => void;
}

/**
 * Wraps an image with a sharp-cornered cyber-pixel skeleton while loading,
 * followed by a sweeping wavefront pixel-cluster dissolve once loaded and visible.
 */
export default function PixelRevealImage({
  src,
  alt,
  nativeImg = false,
  wrapperClassName,
  className,
  cols = 14,
  rows = 10,
  surface = "dark",
  errorLabel = "Image unavailable",
  priority,
  unoptimized,
  fill,
  onImageLoad,
  onImageError,
  ...imgProps
}: PixelRevealImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nativeImgRef = useRef<HTMLImageElement | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [inView, setInView] = useState(Boolean(priority));
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);

  // Higher default pixel density while respecting compact thumbnails
  const effectiveCols = cols <= 4 ? 6 : cols < 10 ? 12 : cols;
  const effectiveRows = rows <= 4 ? 6 : rows < 8 ? 10 : rows;

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    setRevealed(false);
    setDone(false);
  }, [src]);

  useEffect(() => {
    if (!nativeImg) return;
    const el = nativeImgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [nativeImg, src]);

  useEffect(() => {
    if (priority) {
      setInView(true);
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "90px 0px", threshold: 0.04 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [priority]);

  // Trigger crisp pixel sweep once loaded and visible
  useEffect(() => {
    if (!loaded || !inView || failed) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setRevealed(true);
      setDone(true);
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      setRevealed(true);
    });
    const maxDelayMs = effectiveCols <= 6 ? 480 : 780;
    const finishTimer = window.setTimeout(() => {
      setDone(true);
    }, maxDelayMs);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(finishTimer);
    };
  }, [loaded, inView, failed, effectiveCols]);

  const cells = useMemo(() => {
    const total = effectiveCols * effectiveRows;
    const cx = (effectiveCols - 1) * 0.35;
    const cy = (effectiveRows - 1) * 0.65;
    const maxDist = Math.hypot(effectiveCols, effectiveRows) || 1;

    return Array.from({ length: total }, (_, idx) => {
      const col = idx % effectiveCols;
      const row = Math.floor(idx / effectiveCols);
      // Organic wavefront combining diagonal sweep + soft radial origin + clustered hash
      const sweep = (col / Math.max(1, effectiveCols - 1)) * 0.55 +
        (1 - row / Math.max(1, effectiveRows - 1)) * 0.25;
      const radial = Math.hypot(col - cx, row - cy) / maxDist;
      const cluster =
        ((Math.sin(col * 1.45 + row * 0.85) + 1) * 0.5) * 0.16 +
        (((col * 29 + row * 43) % 13) / 13) * 0.14;
      const totalDuration = effectiveCols <= 6 ? 220 : 410;
      const delayMs = Math.round(
        Math.min(1, sweep * 0.55 + radial * 0.3 + cluster) * totalDuration
      );
      const waitDelayMs = ((col * 17 + row * 31) % 9) * 140;
      const isAccent = (col * 11 + row * 19) % 23 === 0;
      const shadeVariant = (col * 3 + row * 5) % 4;
      return { idx, delayMs, waitDelayMs, isAccent, shadeVariant };
    });
  }, [effectiveCols, effectiveRows]);

  const autoUnoptimized =
    unoptimized ?? !/^https:\/\/[^/]+\.supabase\.co\//.test(src);

  const handleLoad = () => {
    setLoaded(true);
    onImageLoad?.();
  };

  const handleError = () => {
    setFailed(true);
    onImageError?.();
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative overflow-hidden",
        fill ? "w-full h-full" : "",
        wrapperClassName
      )}
    >
      {failed ? (
        <div
          className={cn(
            "flex items-center justify-center border border-white/10 px-4 py-6 text-center text-xs uppercase tracking-wider",
            fill ? "absolute inset-0" : "w-full h-full min-h-[120px]",
            surface === "light"
              ? "bg-neutral-200 text-neutral-600"
              : "bg-neutral-950 text-white/60"
          )}
        >
          {errorLabel}
        </div>
      ) : nativeImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={nativeImgRef}
          src={src}
          alt={alt}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            className,
            "transition-opacity duration-200",
            revealed ? "opacity-100" : "opacity-0"
          )}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={imgProps.draggable}
        />
      ) : (
        <Image
          src={src}
          alt={alt}
          fill={fill}
          priority={priority}
          unoptimized={autoUnoptimized}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            className,
            "transition-opacity duration-200",
            revealed ? "opacity-100" : "opacity-0"
          )}
          {...imgProps}
        />
      )}

      {/* Living pixel mosaic skeleton -> sweeping wavefront dissolve overlay */}
      {!failed && !done && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 grid"
          style={{
            gridTemplateColumns: `repeat(${effectiveCols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${effectiveRows}, minmax(0, 1fr))`,
          }}
        >
          {cells.map((cell) => {
            const baseBg =
              surface === "light"
                ? cell.isAccent
                  ? "bg-red/35"
                  : cell.shadeVariant === 0
                    ? "bg-neutral-200"
                    : cell.shadeVariant === 1
                      ? "bg-neutral-100"
                      : cell.shadeVariant === 2
                        ? "bg-neutral-300/80"
                        : "bg-white"
                : cell.isAccent
                  ? "bg-red/50"
                  : cell.shadeVariant === 0
                    ? "bg-[#121216]"
                    : cell.shadeVariant === 1
                      ? "bg-[#0a0a0d]"
                      : cell.shadeVariant === 2
                        ? "bg-[#1a1a22]"
                        : "bg-[#16161b]";

            return (
              <span
                key={cell.idx}
                className={cn(
                  "block h-full w-full",
                  baseBg,
                  !loaded && "robocon-pixel-wait",
                  revealed &&
                    (surface === "light"
                      ? "robocon-pixel-dissolve-light"
                      : "robocon-pixel-dissolve-dark")
                )}
                style={{
                  animationDelay: revealed
                    ? `${cell.delayMs}ms`
                    : `${cell.waitDelayMs}ms`,
                }}
              />
            );
          })}

          {!loaded && (
            <div className="robocon-skeleton pointer-events-none absolute inset-0 opacity-40" />
          )}
        </div>
      )}
    </div>
  );
}
