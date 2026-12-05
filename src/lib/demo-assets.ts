export interface DemoSpot {
  id: string;
  title: string;
  curationNote: string;
  heading: number;
  dataUrl: string;
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const DEMO_SPOTS: DemoSpot[] = [
  {
    id: "corner-bakery",
    title: "Sunlit Corner Café & Sycamore Tree",
    curationNote:
      "A leafy corner intersection with a terracotta awning and morning light — great spot for a quick stretch.",
    heading: 125,
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
        <defs>
          <linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#87B8D4"/>
            <stop offset="100%" stop-color="#DCE9EC"/>
          </linearGradient>
        </defs>
        <rect width="800" height="380" fill="url(#sky1)"/>
        <rect y="380" width="800" height="220" fill="#B5B0A6"/>
        <polygon points="0,420 800,420 800,600 0,600" fill="#7D7C78"/>
        <line x1="0" y1="510" x2="800" y2="510" stroke="#E8DFC8" stroke-width="6" stroke-dasharray="36 28"/>
        <!-- Corner Building -->
        <rect x="110" y="140" width="380" height="260" fill="#E8DCC8" stroke="#C6B79E" stroke-width="3"/>
        <rect x="490" y="170" width="210" height="230" fill="#D4C5AE" stroke="#B7A88E" stroke-width="3"/>
        <!-- Windows -->
        <rect x="145" y="175" width="60" height="75" rx="4" fill="#5A7269"/>
        <rect x="235" y="175" width="60" height="75" rx="4" fill="#5A7269"/>
        <rect x="325" y="175" width="60" height="75" rx="4" fill="#5A7269"/>
        <rect x="415" y="175" width="48" height="75" rx="4" fill="#5A7269"/>
        <!-- Terracotta Awning -->
        <polygon points="105,285 495,285 510,322 90,322" fill="#C8643C"/>
        <rect x="150" y="322" width="120" height="78" fill="#3B4F43"/>
        <rect x="310" y="322" width="140" height="78" fill="#3B4F43"/>
        <!-- Street Tree -->
        <rect x="575" y="255" width="24" height="155" fill="#6E533F"/>
        <circle cx="585" cy="215" r="88" fill="#3D724B"/>
        <circle cx="535" cy="245" r="56" fill="#2D5A3D"/>
        <circle cx="640" cy="240" r="62" fill="#4B8559"/>
        <!-- Street View Style Badge -->
        <rect x="20" y="20" width="175" height="32" rx="16" fill="#1C231C" fill-opacity="0.72"/>
        <text x="107" y="41" text-anchor="middle" fill="#FAF7F2" font-family="sans-serif" font-size="13" font-weight="600">DEMO STREET VIEW</text>
      </svg>
    `),
  },
  {
    id: "park-footbridge",
    title: "Shaded Park Path & Footbridge",
    curationNote:
      "A quiet tree-lined footpath crossing a small stone bridge — peaceful, pedestrian-friendly, and unmistakable.",
    heading: 240,
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
        <defs>
          <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#9AC6C5"/>
            <stop offset="100%" stop-color="#EBF2E8"/>
          </linearGradient>
        </defs>
        <rect width="800" height="330" fill="url(#sky2)"/>
        <rect y="330" width="800" height="270" fill="#7CA06B"/>
        <!-- Path -->
        <polygon points="340,340 460,340 650,600 150,600" fill="#D5C8B3"/>
        <!-- Trees -->
        <circle cx="140" cy="210" r="110" fill="#2D5A3D"/>
        <circle cx="240" cy="240" r="85" fill="#3F7A54"/>
        <circle cx="660" cy="200" r="120" fill="#2D5A3D"/>
        <circle cx="560" cy="245" r="80" fill="#4B8B5F"/>
        <!-- Stone Bridge Railings -->
        <rect x="260" y="345" width="280" height="26" rx="6" fill="#9E9587"/>
        <rect x="280" y="371" width="18" height="45" fill="#857C6F"/>
        <rect x="502" y="371" width="18" height="45" fill="#857C6F"/>
        <!-- Lamp Post -->
        <rect x="565" y="210" width="8" height="190" fill="#2B332C"/>
        <circle cx="569" cy="206" r="14" fill="#F8E2A3"/>
        <rect x="20" y="20" width="175" height="32" rx="16" fill="#1C231C" fill-opacity="0.72"/>
        <text x="107" y="41" text-anchor="middle" fill="#FAF7F2" font-family="sans-serif" font-size="13" font-weight="600">DEMO STREET VIEW</text>
      </svg>
    `),
  },
  {
    id: "brick-mural",
    title: "Red Brick Row & Painted Mural",
    curationNote:
      "Classic red-brick rowhouses with a bright geometric mural on the side wall — easy to spot from half a block away.",
    heading: 42,
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
        <rect width="800" height="360" fill="#A9CCE3"/>
        <rect y="360" width="800" height="240" fill="#93918C"/>
        <!-- Brick Building -->
        <rect x="150" y="110" width="500" height="275" fill="#B55B41"/>
        <rect x="150" y="110" width="500" height="18" fill="#823C29"/>
        <!-- Geometric Mural -->
        <rect x="200" y="160" width="260" height="180" fill="#FAF7F2"/>
        <circle cx="290" cy="250" r="65" fill="#E39A3B"/>
        <polygon points="320,340 430,185 460,340" fill="#2D5A3D"/>
        <circle cx="385" cy="215" r="24" fill="#C8643C"/>
        <!-- Windows & Door -->
        <rect x="505" y="165" width="52" height="72" fill="#2F3B36"/>
        <rect x="575" y="165" width="52" height="72" fill="#2F3B36"/>
        <rect x="530" y="285" width="68" height="100" fill="#2D5A3D"/>
        <!-- Sidewalk -->
        <rect y="385" width="800" height="55" fill="#D5CFC4"/>
        <rect x="20" y="20" width="175" height="32" rx="16" fill="#1C231C" fill-opacity="0.72"/>
        <text x="107" y="41" text-anchor="middle" fill="#FAF7F2" font-family="sans-serif" font-size="13" font-weight="600">DEMO STREET VIEW</text>
      </svg>
    `),
  },
];

export function pickRandomDemoSpot(): DemoSpot {
  return DEMO_SPOTS[Math.floor(Math.random() * DEMO_SPOTS.length)];
}
