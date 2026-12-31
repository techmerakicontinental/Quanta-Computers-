import Image from "next/image";
import logos from "@/lib/brand-logos.json";
import Link from "next/link";
const guides: Record<string, [string, string, string[]]> = {
  CPU: [
    "Processors",
    "Check socket support and BIOS requirements before choosing a board.",
    ["Motherboard", "Cooler", "RAM"],
  ],
  GPU: [
    "Graphics cards",
    "Check card length, thickness and power connectors against your case and power supply.",
    ["Case", "PSU", "Monitor"],
  ],
  RAM: [
    "Memory",
    "Match the DDR generation to your motherboard and check the available slots.",
    ["Motherboard", "CPU"],
  ],
  Motherboard: [
    "Motherboards",
    "Match your processor socket, memory generation and case size.",
    ["CPU", "RAM", "Case"],
  ],
  Storage: [
    "Storage",
    "Compare drive capacity, interface and the spare slots on your motherboard.",
    ["Motherboard", "Case"],
  ],
  PSU: [
    "Power supplies",
    "Check GPU connectors, power requirements and cabinet clearance.",
    ["GPU", "Case"],
  ],
  Case: [
    "Cabinets",
    "Allow space for your motherboard, graphics card and cooling system.",
    ["Fans", "GPU", "Cooler"],
  ],
  Fans: [
    "Case fans",
    "Check mounting sizes and fan headers before choosing a set.",
    ["Case", "Motherboard"],
  ],
  Cooler: [
    "CPU coolers",
    "Check socket support, tower height and radiator mounting space.",
    ["CPU", "Case"],
  ],
  Monitor: [
    "Monitors",
    "Compare resolution, refresh rate and inputs with your graphics card outputs.",
    ["GPU", "Keyboard", "Mouse"],
  ],
  Mouse: [
    "Mice",
    "Choose a shape for your grip and check wired or wireless connectivity.",
    ["Keyboard", "Headset"],
  ],
  Keyboard: [
    "Keyboards",
    "Compare switch type, layout and desk space.",
    ["Mouse", "Headset"],
  ],
  Headset: [
    "Headsets",
    "Check connector type, microphone and device support.",
    ["Keyboard", "Mouse"],
  ],
  OS: [
    "Operating systems",
    "Check edition and licensing requirements for your PC.",
    ["CPU", "Storage"],
  ],
  Prebuilt: [
    "Prebuilt PCs",
    "Compare the included hardware and operating system before ordering.",
    ["Monitor", "Keyboard"],
  ],
};
export function CategoryGuide({
  category,
  brand,
}: {
  category: string;
  brand: string;
}) {
  const [title, copy, related] = guides[category] ?? [
    category === "All" ? "All hardware" : category,
    "Compare available models, prices and specifications.",
    ["CPU", "GPU", "Storage"],
  ];
  return (
    <div className="qcCategory">
      {brand !== "All brands" && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 15,
            flexWrap: "wrap",
            marginTop: 8,
          }}
        >
          {logos[brand as keyof typeof logos] && (
            <Image
              src={"/brands/" + logos[brand as keyof typeof logos][0]}
              alt=""
              width={104}
              height={52}
              style={{
                objectFit: "contain",
                padding: 8,
                borderRadius: 10,
                background: logos[brand as keyof typeof logos][1]
                  ? "#111827"
                  : "white",
              }}
            />
          )}
          <strong>Explore {brand} hardware</strong>
        </div>
      )}
      <nav className="qcTrail">
        <Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / {title}
        {brand !== "All brands" && " · " + brand}
      </nav>
      <p>{copy}</p>
      <div className="qcTrail">
        {related.map((c) => (
          <Link key={c} href={"/shop?category=" + c}>
            {guides[c][0]} ↗
          </Link>
        ))}
      </div>
    </div>
  );
}
