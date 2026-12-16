"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export type ActionResult = {
  error?: string;
  success?: string;
  redirect?: string;
};
export function ActionForm({
  action, returnTo, onSuccess,
  children,
  confirm,
  className,
}: {
  onSuccess?: () => void;
  returnTo?: string;
  action: (form: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  confirm?: string;
  className?: string;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <form
      className={className ?? "admin-form"}
      onSubmit={async (event) => { event.preventDefault(); const data = new FormData(event.currentTarget);
        if (confirm && !window.confirm(confirm)) return;
        setBusy(true);
        setMessage("");
        try {
          const r = await action(data);
          setMessage(r.error ?? r.success ?? "Saved");
          if (r.redirect && returnTo) router.replace(returnTo, { scroll: false });
          else if (r.redirect) router.push(r.redirect);
          if (!r.error) { router.refresh(); onSuccess?.(); }
        } catch {
          setMessage("Unable to save. Check your session and try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>{children}</fieldset>
      {busy && <p role="status">Saving…</p>}
      {message && (
        <p role="status" className="admin-feedback">
          {message}
        </p>
      )}
    </form>
  );
}
export function PrintButton() {
  return <button onClick={() => window.print()}>Print / Save as PDF</button>;
}
export function ImageUploader({
  name = "images",
  initial = "",
  multiple = true,
}: {
  name?: string;
  initial?: string;
  multiple?: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [message, setMessage] = useState("");
  return (
    <div>
      <label>
        {multiple ? "Image URLs (one per line, first image is primary)" : "Image URL (optional)"}
        <textarea
          name={name}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="https://example.com/image.webp" rows={multiple ? 3 : 1}
        />
      </label>
      <label>
        {multiple ? "Upload images" : "Upload image"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          onChange={async (e) => {
            setMessage("Uploading…");
            const urls: string[] = [];
            try {
              for (const f of Array.from(e.target.files ?? [])) {
                const body = new FormData();
                body.set("file", f);
                const res = await fetch("/api/admin/upload", {
                  method: "POST",
                  body,
                });
                const result = await res.json();
                if (!res.ok) throw new Error(result.error ?? "Upload failed");
                urls.push(result.url);
              }
              setValue((v) => multiple?[v, ...urls].filter(Boolean).join("\n"):(urls[0]??v));
              setMessage("Uploaded. Save the form to attach images.");
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "Upload failed");
            }
          }}
        />
      </label>
      <p role="status">{message}</p>
      <div className="admin-image-previews">
        {value
          .split("\n")
          .filter((v) => v.startsWith("https://"))
          .map((url, i) => (
            <div key={url + i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Preview ${i + 1}`} width={70} height={70} />
              <small>{i === 0 ? "Primary" : `Image ${i + 1}`}</small>
            </div>
          ))}
      </div>
    </div>
  );
}
