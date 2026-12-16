"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

export function ProductDialog({ title, back, children }: {
  title: string;
  back: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function close() {
    router.replace(back, { scroll: false });
  }
  return (
    <dialog ref={dialog} className="product-dialog" aria-label={title}
      onCancel={event => { event.preventDefault(); close(); }}>
      <div className="product-dialog-bar">
        <strong>{title}</strong>
        <button type="button" aria-label="Close" onClick={close}><X size={18} /></button>
      </div>
      {children}
    </dialog>
  );
}
