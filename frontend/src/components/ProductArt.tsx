// Generated product illustrations: free, local, deterministic per product.
// Each garment is drawn as line art over a soft gradient whose hue comes from
// the product slug, so every product has a stable distinct look.

const PALETTES: [string, string][] = [
  ['#0d5c4d', '#12836e'],
  ['#c98a2d', '#e0a94f'],
  ['#8a3b2e', '#b05a44'],
  ['#3e5c2e', '#5d8147'],
  ['#5b3a63', '#7d558a'],
  ['#1f5f6e', '#2f8296'],
  ['#93571f', '#bd7c33'],
  ['#37474f', '#546e7a'],
];

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function garmentPath(kind: string): string {
  switch (kind) {
    case 'dress':
      // A-line dress
      return 'M186 62 L175 74 L188 84 L184 118 L168 208 Q200 230 232 208 L216 118 L212 84 L225 74 L214 62 Q200 72 186 62 Z';
    case 'shoe':
      // sneaker side profile
      return 'M120 200 L120 160 Q150 150 175 165 Q205 182 250 185 Q285 188 290 200 L290 210 L120 210 Z M140 165 L155 178 M160 160 L175 173 M180 162 L195 175';
    case 'accessory':
      // draped scarf
      return 'M168 70 Q200 56 232 70 L226 98 Q200 86 174 98 Z M180 100 Q174 150 168 206 L190 212 Q196 155 198 102 Z M220 100 Q228 148 234 202 L212 210 Q204 152 202 102 Z';
    case 'shirt':
    default:
      // classic tee
      return 'M170 70 L140 85 L115 130 L145 145 L158 122 L158 215 L242 215 L242 122 L255 145 L285 130 L260 85 L230 70 Q215 92 200 92 Q185 92 170 70 Z';
  }
}

export default function ProductArt({
  slug,
  kind,
  title,
  className = '',
}: {
  slug: string;
  kind: string;
  title: string;
  className?: string;
}) {
  const [c1, c2] = PALETTES[hash(slug) % PALETTES.length];
  const gid = `g-${hash(slug).toString(36)}`;
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label={title} className={className} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c1} stopOpacity="0.14" />
          <stop offset="1" stopColor={c2} stopOpacity="0.30" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${gid})`} />
      <g stroke={c1} strokeOpacity="0.10" strokeWidth="1">
        {Array.from({length: 8}, (_, i) => (
          <line key={i} x1={-50 + i * 70} y1="0" x2={-110 + i * 70} y2="300" />
        ))}
      </g>
      <path
        d={garmentPath(kind)}
        fill="#ffffff"
        fillOpacity="0.92"
        stroke={c1}
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function artKind(categorySlug: string | undefined): string {
  if (!categorySlug) return 'shirt';
  if (categorySlug.includes('dress')) return 'dress';
  if (categorySlug.includes('shoe')) return 'shoe';
  if (categorySlug.includes('accessor')) return 'accessory';
  return 'shirt';
}
