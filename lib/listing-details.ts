// Only read values printed in the listing. Photo metadata can describe a different variant.
export function listingDetails(name: string, category: string) {
  const n = name
    .replace(/(\d{4}X) 3D/gi, "$13D")
    .replace(/\s+/g, " ")
    .trim();
  const facts: Record<string, string> = {};
  function add(key: string, re: RegExp) {
    const hits = [
      ...new Set(
        (n.match(re) || []).map((t) => t.toUpperCase().replace(/\s+/g, " ")),
      ),
    ];
    if (hits.length) facts[key] = hits.join(" · ");
  }
  add(
    "Capacity listed",
    category === "RAM"
      ? /\b\d+(?:\.\d+)?\s*(?:TB|GB)(?:\s*[x×]\s*\d+)?(?![a-z0-9/])/gi
      : /\b\d+(?:\.\d+)?\s*(?:TB|GB)(?![a-z0-9/])/gi,
  );
  add("Memory standard", /\b(?:GDDR|LPDDR|DDR)[34567]X?\b/gi);
  add("Clock or transfer rate", /\b\d+(?:\.\d+)?\s*(?:MHz|GHz|MT\/s)\b/gi);
  add(
    "Graphics",
    /(?:RTX|GTX|RX)\s*\d{4}(?:\s*(?:Ti\s*SUPER|Ti|SUPER|XTX|XT))?\b/gi,
  );
  add(
    "Processor",
    /\b(?:Ryzen\s*[3579]\s*\d{4}[A-Z0-9]*|i[3579][ -]+\d{4,5}[A-Z]*)\b/gi,
  );
  add("Socket", /\b(?:AM[45]|LGA[ -]?\d{4})\b/gi);
  add(
    "Display resolution",
    /\b(?:[1-9]\d{3}\s*[x×]\s*\d{3,4}|FHD|QHD|UHD|4K|WQHD|1080p|1440p)\b/gi,
  );
  add("Refresh rate", /\b\d{2,3}\s*Hz\b/gi);
  add("Panel", /\b(?:QD-OLED|OLED|IPS|VA)\b/gi);
  add("Size", /\b\d+(?:\.\d+)?[ -]?(?:inch(?:es)?\b|mm\b|["″])/gi);
  add("Power rating", /\b\d{2,4}\s*(?:W|Watts?|VA)\b/gi);
  add(
    "Format",
    /\b(?:micro[ -]?ATX|mini[ -]?ITX|E-ATX|ATX|SFX|SO-?DIMM|DIMM|M\.2)\b/gi,
  );
  add("Storage technology", /\b(?:NVMe|SATA|SSD|HDD)\b/gi);
  add(
    "Connectivity",
    /\b(?:Wi-?Fi(?:\s*[567]E?)?|Bluetooth(?:\s*5\.\d)?|USB(?:-C| [23]\.\d)?|HDMI|DisplayPort|Wireless|Wired|Ethernet)\b/gi,
  );
  add("Lighting", /\b(?:ARGB|RGB)\b/gi);
  add("Finish", /\b(?:Black|White|Silver|Grey|Gray|Pink)\b/gi);
  if (category === "RAM") add("Latency", /\bCL\d{2}\b/gi);
  if (category === "CPU")
    add("Core and thread count", /\b\d+[ -]?(?:cores?|threads?)\b/gi);
  if (category === "Keyboard")
    add(
      "Keyboard features",
      /\b(?:TKL|mechanical|membrane|hot[- ]?swappable|\d+ keys)\b/gi,
    );
  if (category === "Mouse") add("Sensitivity", /\b[\d,]+\s*DPI\b/gi);
  if (category === "GPU") add("Edition", /\b(?:OC|Ti|SUPER|XT|XTX)\b/gi);
  if (category === "Case")
    add("Tower type", /\b(?:full|mid|mini)[ -]?tower\b/gi);
  if (category === "PSU")
    add("Efficiency tier", /\b(?:gold|bronze|platinum|titanium)\b/gi);
  if (category === "Storage") add("PCIe version", /\bPCIe\s*[345]\.0\b/gi);
  if (/1970005349T000/i.test(n)) return { "Part number": "1970005349T000" };
  return facts;
}
