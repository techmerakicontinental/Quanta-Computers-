"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import type { Row } from "@/lib/admin/photo-record";
import { change } from "./actions";
import "./manager.css";
export default function Manager({
  initial,
  search,
  storage,
}: {
  initial: Row[];
  search: boolean;
  storage: boolean;
}) {
  const [rows, set] = useState(initial),
    [filter, tab] = useState("All products"),
    [q, query] = useState(""),
    [category, cat] = useState(""),
    [selected, select] = useState<string[]>([]),
    [active, open] = useState(""),
    [busy, lock] = useState(false),
    [msg, tell] = useState(""),
    [limit, show] = useState(30),
    [preview, zoom] = useState("");
  const stop = useRef(false),
    dialog = useRef<HTMLDialogElement>(null);
  const filters: Record<string, (r: Row) => boolean> = {
    "All products": () => true,
    "Images available": (r) => !!r.images.length,
    "Images missing": (r) => !r.images.length,
    "Pending approval": (r) => r.state === "Pending",
    "Search failed": (r) => r.state === "Failed",
    Matched: (r) =>
      r.candidates.some(
        (c) =>
          c.status === "Approved" && r.images.some((i) => i.url === c.stored),
      ),
  };
  const visible = rows.filter(
    (r) =>
      filters[filter](r) &&
      (!category || category === r.category) &&
      [r.name, r.brand, r.sku, r.model]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const p = rows.find((r) => r.id === active);
  async function run(
    r: Row,
    params: Omit<Parameters<typeof change>[0], "id" | "version">,
  ) {
    try {
      const res = await change({ id: r.id, version: r.version, ...params });
      if (res.row) set((old) => old.map((x) => (x.id === r.id ? res.row! : x)));
      return res;
    } catch {
      return {
        error: "Connection interrupted. Refresh and retry.",
        row: undefined,
      };
    }
  }
  async function act(params: Parameters<typeof run>[1]) {
    if (!p || busy) return;
    lock(true);
    tell("Working…");
    const result = await run(p, params);
    tell(result.error || result.row?.message || "Saved.");
    lock(false);
  }
  async function bulk(retry = false) {
    const list = visible.filter((r) =>
      retry ? r.state === "Failed" : selected.includes(r.id),
    );
    if (
      !list.length ||
      !confirm("Search " + list.length + " products? Keep this tab open.")
    )
      return;
    stop.current = false;
    lock(true);
    let done = 0,
      ok = 0,
      failed = 0;
    for (const r of list) {
      if (stop.current) break;
      tell("Searching " + r.name + " · " + done + "/" + list.length);
      const res = await run(r, { op: retry ? "again" : "find" });
      done++;
      if (res.row?.state === "Pending") ok++;
      else if (res.row?.state === "Failed" || !res.row) failed++;
      tell(
        done +
          "/" +
          list.length +
          " · " +
          ok +
          " pending · " +
          failed +
          " failed · " +
          (done - ok - failed) +
          " skipped" +
          (res.error ? " · " + res.error : ""),
      );
      if (
        res.row?.message.includes("(429)") ||
        res.row?.message.includes("(401)")
      )
        break;
      if (done < list.length)
        await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    lock(false);
  }
  return (
    <div className="picmgr">
      <div className="picbar">
        {Object.entries(filters).map(([label, test]) => (
          <button
            key={label}
            aria-pressed={filter === label}
            onClick={() => tab(label)}
          >
            {label} · {rows.filter(test).length}
          </button>
        ))}
      </div>
      <section className="admin-panel">
        <h2>Bulk image discovery</h2>
        {!search && (
          <p>
            Set BRAVE_SEARCH_API_KEY for automatic search. Direct links are
            available below.
          </p>
        )}
        {!storage && <p>Cloudinary needs configuration before approval.</p>}
        <div className="picbar">
          <input
            placeholder="Product, brand or SKU"
            aria-label="Search products"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
          <select aria-label="Category" onChange={(e) => cat(e.target.value)}>
            <option value="">All categories</option>
            {Array.from(new Set(rows.map((r) => r.category)))
              .sort()
              .map((x) => (
                <option key={x}>{x}</option>
              ))}
          </select>
          <button onClick={() => select(visible.map((r) => r.id))}>
            Select all {visible.length}
          </button>
          <button onClick={() => select([])}>Clear</button>
          <button
            disabled={
              busy || !search || !visible.some((r) => selected.includes(r.id))
            }
            onClick={() => bulk()}
          >
            Start search (
            {visible.filter((r) => selected.includes(r.id)).length})
          </button>
          <button disabled={busy || !search} onClick={() => bulk(true)}>
            Retry filtered failures
          </button>
          {busy && (
            <button onClick={() => (stop.current = true)}>
              Stop after current
            </button>
          )}
        </div>
        {!active && <p role="status">{msg}</p>}
      </section>
      <div className="admin-table-wrap">
        <table>
          <thead>
            <tr>
              {[
                "Select",
                "Product",
                "Model / SKU",
                "Gallery",
                "Discovery",
                "Review",
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.slice(0, limit).map((r) => (
              <tr key={r.id}>
                <td>
                  <input
                    aria-label={r.name}
                    type="checkbox"
                    checked={selected.includes(r.id)}
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...selected, r.id]
                          : selected.filter((id) => id !== r.id),
                      )
                    }
                  />
                </td>
                <td>
                  {r.name}
                  <br />
                  <small>
                    {r.brand} · {r.category}
                  </small>
                </td>
                <td>
                  {r.model || "—"} / {r.sku || "—"}
                </td>
                <td>{r.images.length}</td>
                <td>{r.stale ? "Review changes" : r.state}</td>
                <td>
                  <button
                    disabled={busy}
                    onClick={() => {
                      open(r.id);
                      tell("");
                      dialog.current?.showModal();
                    }}
                  >
                    Find images
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p>No matching products.</p>}
        {limit < visible.length && (
          <button onClick={() => show(limit + 30)}>Show more</button>
        )}
      </div>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          open("");
          zoom("");
          tell("");
        }}
      >
        {p && (
          <div key={p.id}>
            <button
              disabled={busy}
              style={{ float: "right" }}
              onClick={() => dialog.current?.close()}
            >
              Close
            </button>
            <h2>{p.name}</h2>
            <p>
              {p.brand} · Model {p.model || "unknown"} · SKU{" "}
              {p.sku || "unknown"}
            </p>
            <p role="status">{msg || p.message}</p>
            <fieldset disabled={busy}>
              <div className="picbar">
                <button
                  disabled={!search}
                  onClick={() => act({ op: p.searched ? "again" : "find" })}
                >
                  {p.searched ? "Search again" : "Find images"}
                </button>
                <button onClick={() => act({ op: "none" })}>
                  No suitable image
                </button>
              </div>
              <form
                className="picbar"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  act({
                    op: "manual",
                    url: String(f.get("url")),
                    source: String(f.get("source")),
                  });
                }}
              >
                <input
                  name="source"
                  type="url"
                  required
                  placeholder="Source page HTTPS URL"
                />
                <input
                  name="url"
                  type="url"
                  required
                  placeholder="Direct image HTTPS URL"
                />
                <button>Check image</button>
              </form>
              {preview && (
                <button onClick={() => zoom("")}>
                  <Image
                    alt="Expanded preview · click to close"
                    unoptimized
                    width={650}
                    height={480}
                    src={preview}
                  />
                </button>
              )}
              <h3>Gallery</h3>
              {!p.images.length && <p>No saved photos.</p>}
              <div className="picgrid">
                {p.images.map((i, j) => (
                  <article key={i.id}>
                    <button onClick={() => zoom(i.url)}>
                      <Image
                        alt={p.name}
                        width={180}
                        height={150}
                        src={i.url}
                        unoptimized
                      />
                    </button>
                    {j === 0 ? (
                      <strong>Primary</strong>
                    ) : (
                      <button
                        onClick={() => act({ op: "primary", target: i.id })}
                      >
                        Set as primary image
                      </button>
                    )}
                    <button
                      onClick={() =>
                        confirm(
                          "Remove image " + (j + 1) + " from the gallery?",
                        ) && act({ op: "delete", target: i.id })
                      }
                    >
                      Delete
                    </button>
                  </article>
                ))}
              </div>
              <h3>Pending approval</h3>
              {p.stale ? (
                <p>Catalog details changed. Run a new search.</p>
              ) : (
                <div className="picgrid">
                  {p.candidates
                    .filter((c) => c.status === "Pending")
                    .map((c) => (
                      <form
                        key={c.digest}
                        onSubmit={(e) => {
                          e.preventDefault();
                          const f = new FormData(e.currentTarget);
                          if (
                            confirm(
                              "Publish this photo to the product gallery?",
                            )
                          )
                            act({
                              op: "approve",
                              digest: c.digest,
                              verified: f.has("verified"),
                              rights: String(f.get("rights")),
                              target: String(f.get("target")),
                            });
                        }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            zoom(
                              "/admin/product-images/preview?id=" +
                                encodeURIComponent(p.id) +
                                "&digest=" +
                                c.digest,
                            )
                          }
                        >
                          <Image
                            src={
                              "/admin/product-images/preview?id=" +
                              encodeURIComponent(p.id) +
                              "&digest=" +
                              c.digest
                            }
                            alt="Image unavailable or changed"
                            onError={() =>
                              tell(
                                "Preview unavailable. Reject and check the source.",
                              )
                            }
                            width={220}
                            height={170}
                            unoptimized
                            referrerPolicy="no-referrer"
                          />
                        </button>
                        <strong>{c.title}</strong>
                        <a href={c.source} target="_blank" rel="noreferrer">
                          {new URL(c.source).hostname} · {c.width} × {c.height}
                        </a>
                        <select name="target">
                          <option value="">Add to gallery</option>
                          {p.images.map((i, j) => (
                            <option key={i.id} value={i.id}>
                              Replace image {j + 1}
                            </option>
                          ))}
                        </select>
                        <label>
                          <input type="checkbox" required name="verified" /> I
                          verified the manufacturer, model, variant and
                          publication rights.
                        </label>
                        <input
                          required
                          name="rights"
                          minLength={5}
                          maxLength={300}
                          placeholder="License or permission reference"
                        />
                        <button disabled={!storage}>Approve &amp; save</button>
                        <button
                          type="button"
                          onClick={() =>
                            act({ op: "reject", digest: c.digest })
                          }
                        >
                          Reject
                        </button>
                      </form>
                    ))}
                </div>
              )}
            </fieldset>
          </div>
        )}
      </dialog>
    </div>
  );
}
