"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Eye, Pencil, Plus, Search } from "lucide-react";
import { saveTaxonomy, deleteTaxonomy } from "@/lib/admin/actions";
import { ProductDialog } from "./product-dialog";
import { ProductName } from "./product-fields";
import { ActionForm, ImageUploader } from "./forms";

type Entry = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  active?: boolean;
  componentKey?: string | null;
  _count: { products: number };
};

const types = ["CPU", "Motherboard", "GPU", "RAM", "Storage", "PSU", "Case",
  "Cooler", "Fans", "OS", "Monitor", "Keyboard", "Mouse", "Headset", "Prebuilt"];

function IconTile({ row }: { row: Entry }) {
  return <span className="directory-icon">
    {row.imageUrl?.startsWith("https://") ?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={row.imageUrl} alt="" width={38} height={38} /> :
      row.name.slice(0,2).toUpperCase()}
  </span>;
}

export function CatalogDirectory({ kind, rows }: {
  kind: "categories" | "brands";
  rows: Entry[];
}) {
  const category = kind === "categories";
  const noun = category ? "category" : "brand";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<{ mode: "Add" | "View" | "Edit"; row?: Entry }>();
  const row = modal?.row;
  const matches = rows.filter(r =>
    [r.name,r.slug,r.componentKey].some(v => v?.toLowerCase().includes(query.trim().toLowerCase())) &&
    (!filter || (filter === "empty" ? !r._count.products : filter === "used" ?
      r._count.products > 0 : r.active === (filter === "active"))));
  const products = (r: Entry) => "/admin/products?" + noun + "=" + encodeURIComponent(r.id);
  function done(message: string) {
    setModal(undefined);
    setNotice(message);
  }
  return <section className="directory">
    <div className="directory-bar">
      <label className="directory-search">
        <Search size={17} />
        <input type="search" aria-label={"Search "+kind} placeholder={"Search "+kind+" by name or slug"}
          value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <select value={filter} aria-label={"Filter "+kind} onChange={e => setFilter(e.target.value)}>
        <option value="">All {kind}</option>
        {category && <><option value="active">Active</option><option value="inactive">Inactive</option></>}
        <option value="used">With products</option>
        <option value="empty">Without products</option>
      </select>
      <span>{matches.length} of {rows.length}</span>
      <button onClick={() => setModal({mode:"Add"})}><Plus size={16} /> Add {noun}</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    <div className="directory-list">
      <div className="directory-row directory-head">
        <span>Name / slug</span><span>{category ? "Builder type" : "Description"}</span>
        {category && <span>Status</span>}<span>Products</span><span>Actions</span>
      </div>
      {matches.map(r => <div className="directory-row" key={r.id}>
        <div className="directory-name"><IconTile row={r} /><div><strong>{r.name}</strong><small>{r.slug}</small></div></div>
        <span className="directory-sub">{category ? r.componentKey || "Not assigned" : r.description || "—"}</span>
        {category && <span className={"admin-badge "+(r.active ? "paid" : "")}>{r.active ? "Active" : "Inactive"}</span>}
        <Link href={products(r)} aria-label={"Products for "+r.name}>{r._count.products} <ArrowUpRight size={14}/></Link>
        <div className="directory-actions">
          <button onClick={() => setModal({mode:"View",row:r})}><Eye size={14}/>View</button>
          <button onClick={() => setModal({mode:"Edit",row:r})}><Pencil size={14}/>Edit</button>
        </div>
      </div>)}
      {!matches.length && <p>{rows.length ? "No matches. Try another search or filter." : "Add your first "+noun+" to get started."}</p>}
    </div>
    {modal && <ProductDialog title={modal.mode+" "+noun} onDismiss={() => setModal(undefined)}>
      {modal.mode === "View" && row ? <article className="product-preview">
        <IconTile row={row}/><h2>{row.name}</h2><p>Slug · {row.slug}</p>
        <p>{row.description || "No description added."}</p>
        {category && <p>{row.active ? "Active" : "Inactive"} · Builder type · {row.componentKey || "Not assigned"}</p>}
        <Link href={products(row)}>View products ({row._count.products}) →</Link>
      </article> : <>
        <ActionForm action={saveTaxonomy} onSuccess={() => done(row ? "Changes saved." : "New "+noun+" added.")}>
          <input type="hidden" name="kind" value={kind}/>
          <input type="hidden" name="id" value={row?.id || ""}/>
          <div className="admin-grid">
            <ProductName label={category ? "Category name" : "Brand name"} example={category ? "Graphics Cards" : "Cooler Master"}
              initialName={row?.name} initialSlug={row?.slug}/>
          </div>
          <label>Description<textarea name="description" rows={3} maxLength={2000}
            placeholder={"Describe this "+noun} defaultValue={row?.description || ""}/></label>
          {category && <>
            <label>PC builder component type<select name="componentKey" defaultValue={row?.componentKey || ""}>
              <option value="">Not a builder component</option>
              {types.map(t => <option key={t}>{t}</option>)}
            </select></label>
            <label className="directory-active"><input type="checkbox" name="active" defaultChecked={row?.active ?? true}/> Active</label>
          </>}
          <ImageUploader name="imageUrl" multiple={false} initial={row?.imageUrl || ""}/>
          <button>{row ? "Save changes" : "Create "+noun}</button>
        </ActionForm>
        {row && (row._count.products ? <p>Reassign <Link href={products(row)}>linked products ({row._count.products})</Link> before deleting this {noun}.</p> :
          <ActionForm className="directory-delete" action={deleteTaxonomy} confirm={"Delete "+row.name+" permanently?"} onSuccess={() => done(row.name+" deleted.")}>
            <input type="hidden" name="kind" value={kind}/><input type="hidden" name="id" value={row.id}/>
            <button>Delete {noun}</button>
          </ActionForm>)}
      </>}
    </ProductDialog>}
  </section>;
}
