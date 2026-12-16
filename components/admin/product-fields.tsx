"use client";

import { useId, useRef, useState } from "react";
import { Search } from "lucide-react";

export function productSlug(name: string) {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-|-$/g, "");
}

export function ProductName({ initialName = "", initialSlug, label = "Product name", example = "AMD Ryzen 7 7800X3D" }: {
  label?: string;
  example?: string;
  initialName?: string;
  initialSlug?: string;
}) {
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug ?? "");
  const [manual, setManual] = useState(Boolean(initialSlug));
  return <>
    <label>{label}
      <input name="name" required placeholder={example} value={name}
        onChange={e => {
          setName(e.target.value);
          if (!manual) setSlug(productSlug(e.target.value));
        }} />
    </label>
    <label>Slug
      <input name="slug" required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*"
        title="Use lowercase letters, numbers and single hyphens"
        placeholder={productSlug(example)} value={slug}
        onChange={e => {
          setSlug(e.target.value);
          setManual(Boolean(e.target.value));
        }} />
    </label>
  </>;
}

type Choice = { id: string; name: string };

export function CatalogPicker({ label, options, initialId }: {
  label: "Brand" | "Category";
  options: Choice[];
  initialId?: string | null;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(options.find(o => o.id === initialId)?.name ?? "");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const selected = options.find(o => o.name === query);
  const results = selected ? options : options.filter(o =>
    o.name.toLowerCase().includes(query.trim().toLowerCase()));
  function choose(option: Choice) {
    setQuery(option.name);
    input.current?.setCustomValidity("");
    setOpen(false);
    setIndex(-1);
  }
  return <div className="catalog-picker">
    <label htmlFor={id}>{label}</label>
    <input type="hidden" name={label === "Brand" ? "brandId" : "categoryId"} value={selected?.id ?? ""} />
    <Search size={15} aria-hidden />
    <input id={id} ref={input} role="combobox" autoComplete="off" required
      aria-expanded={open} aria-controls={id+"-list"} aria-autocomplete="list"
      aria-activedescendant={open && results[index] ? id+"-"+index : undefined}
      placeholder={"Search and select a "+label.toLowerCase()} value={query}
      onFocus={e => { e.target.select(); setOpen(true); }}
      onClick={() => setOpen(true)}
      onBlur={() => { setOpen(false); setIndex(-1); }}
      onChange={e => {
        const text = e.target.value;
        setQuery(text);
        setOpen(true);
        setIndex(-1);
        e.target.setCustomValidity(text && !options.some(o => o.name === text)
          ? "Select a "+label.toLowerCase()+" from the list." : "");
      }}
      onKeyDown={e => {
        if (e.key === "Escape") { setOpen(false); setIndex(-1); }
        if (open && e.key === "Enter") {
          e.preventDefault();
          const match = results[index] ?? selected ?? results[0];
          if (match) choose(match);
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          setOpen(true);
          const next = e.key === "ArrowDown" ? Math.min(index+1, results.length-1)
            : index < 0 ? results.length-1 : Math.max(0,index-1);
          setIndex(next);
          requestAnimationFrame(() => document.getElementById(id+"-"+next)?.scrollIntoView({block:"nearest"}));
        }
      }} />
    <div role="listbox" aria-label={label} hidden={!open} id={id+"-list"}>
      {results.map((o,i) => <div role="option" aria-selected={selected?.id === o.id}
        key={o.id} id={id+"-"+i} className={index === i ? "highlight" : ""}
        onMouseDown={e => e.preventDefault()} onClick={() => choose(o)}>{o.name}</div>)}
      {!results.length && <div role="status">No matches found</div>}
    </div>
  </div>;
}
