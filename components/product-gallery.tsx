"use client";
import { Maximize2, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { ProductVisual } from "./product-visual";
import type { Product } from "@/lib/catalog";
export function ProductGallery({ product }: { product: Product }) {
  const [i, set] = useState(0),
    photos = product.gallery || [];
  const viewer = useRef<HTMLDialogElement>(null);
  const change = (step: number) =>
    set((current) => (current + step + photos.length) % photos.length);
  return (
    <>
      <ProductVisual
        product={{ ...product, image: photos[i] || product.image }}
      />
      {/^(https:\/\/|\/)/.test(photos[i] || product.image) && (
        <>
          <button
            className="photoOpen"
            aria-label="Enlarge product photo"
            onClick={() => viewer.current?.showModal()}
          >
            <Maximize2 size={18} />
          </button>
          <dialog
            ref={viewer}
            className="photoDialog"
            aria-label="Product photos"
            onKeyDown={(e) => {
              if (photos.length > 1) {
                if (e.key === "ArrowRight") change(1);
                if (e.key === "ArrowLeft") change(-1);
              }
            }}
          >
            <button
              aria-label="Close photo"
              onClick={() => viewer.current?.close()}
            >
              <X />
            </button>
            <ProductVisual
              product={{ ...product, image: photos[i] || product.image }}
            />
            {photos.length > 1 && (
              <div>
                <button aria-label="Previous photo" onClick={() => change(-1)}>
                  <ChevronLeft />
                </button>
                <span aria-live="polite">
                  {i + 1} / {photos.length}
                </span>
                <button aria-label="Next photo" onClick={() => change(1)}>
                  <ChevronRight />
                </button>
              </div>
            )}
          </dialog>
        </>
      )}
      {photos.length > 1 && (
        <div
          style={{
            position: "absolute",
            bottom: 12,
            left: 12,
            right: 12,
            zIndex: 2,
            display: "flex",
            gap: 6,
            overflowX: "auto",
          }}
        >
          {photos.map((url, j) => (
            <button
              key={url + j}
              type="button"
              aria-label={"Show image " + (j + 1)}
              aria-pressed={i === j}
              onClick={() => set(j)}
              style={{
                background: "white",
                border: i === j ? "2px solid currentColor" : "1px solid #bbb",
                color: "black",
                padding: "6px 12px",
                borderRadius: 6,
              }}
            >
              {j + 1}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
