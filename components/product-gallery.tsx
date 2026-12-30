"use client";
import { useState } from "react";
import { ProductVisual } from "./product-visual";
import type { Product } from "@/lib/catalog";
export function ProductGallery({ product }: { product: Product }) {
  const [i, set] = useState(0),
    photos = product.gallery || [];
  return (
    <>
      <ProductVisual
        product={{ ...product, image: photos[i] || product.image }}
      />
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
