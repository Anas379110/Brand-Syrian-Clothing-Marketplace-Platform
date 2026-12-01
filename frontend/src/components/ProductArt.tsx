// Generated product illustrations: free, local, deterministic per product.
// Each garment is drawn in a studio scene: backdrop gradient, spotlight,
// fabric weave texture (feTurbulence), fold shading and a soft cast shadow.

const PALETTES: {deep: string; mid: string; light: string; backdrop: [string, string]}[] = [
  {deep: '#0b4a3e', mid: '#12836e', light: '#5fb8a4', backdrop: ['#eef6f3', '#dcebe5']},
  {deep: '#9c6a1d', mid: '#c98a2d', light: '#eec27e', backdrop: ['#faf3e6', '#f3e5c9']},
  {deep: '#6e2f24', mid: '#b05a44', light: '#e09b86', backdrop: ['#f9efe9', '#f2ddd1']},
  {deep: '#33491f', mid: '#5d8147', light: '#a2c08c', backdrop: ['#f1f5ea', '#e2ead1']},
  {deep: '#472c50', mid: '#7d558a', light: '#bda0c8', backdrop: ['#f4eff7', '#e8ddef']},
  {deep: '#174a56', mid: '#2f8296', light: '#83c0ce', backdrop: ['#edf5f7', '#d9e9ed']},
  {deep: '#6d4413', mid: '#bd7c33', light: '#e5b678', backdrop: ['#faf2e4', '#f3e3c6']},
  {deep: '#263238', mid: '#546e7a', light: '#9db4bd', backdrop: ['#eff3f4', '#dfe7ea']},
];

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

interface Garment {
  body: string;
  details: string[];
  folds: string[];
}

function garment(kind: string): Garment {
  switch (kind) {
    case 'dress':
      return {
        body: 'M186 62 L172 76 L187 88 L183 120 L160 214 Q200 240 240 214 L217 120 L213 88 L228 76 L214 62 Q200 74 186 62 Z',
        details: [
          'M186 62 Q200 74 214 62', // neckline
          'M183 120 Q200 130 217 120', // waist seam
        ],
        folds: ['M192 132 L184 208', 'M200 134 L200 216', 'M208 132 L216 208'],
      };
    case 'shoe':
      return {
        body: 'M118 206 L118 158 Q150 146 176 162 Q206 180 252 184 Q288 187 294 200 L294 206 Z M118 206 L294 206 L294 216 Q206 226 118 216 Z',
        details: [
          'M118 206 L294 206', // sole line
          'M138 160 L154 176 M158 154 L174 170 M178 156 L194 172', // laces
          'M252 184 Q262 195 258 206', // heel cap
        ],
        folds: [],
      };
    case 'accessory':
      return {
        body: 'M166 68 Q200 52 234 68 L228 98 Q200 84 172 98 Z M178 100 Q170 152 162 210 L188 218 Q196 156 198 102 Z M222 100 Q232 150 240 204 L214 214 Q204 154 202 102 Z',
        details: ['M166 68 Q200 52 234 68', 'M178 100 Q200 90 222 100'],
        folds: ['M176 108 Q170 155 166 200', 'M226 108 Q232 152 236 198'],
      };
    case 'shirt':
    default:
      return {
        body: 'M168 68 L136 84 L108 132 L140 148 L154 124 L154 218 L246 218 L246 124 L260 148 L292 132 L264 84 L232 68 Q216 92 200 92 Q184 92 168 68 Z',
        details: [
          'M168 68 Q184 92 200 92 Q216 92 232 68', // collar
          'M188 74 Q200 86 212 74', // inner collar
          'M200 96 L200 216', // button placket
          'M154 210 L246 210', // hem
        ],
        folds: ['M170 120 L168 200', 'M230 120 L232 200', 'M148 130 L142 146', 'M252 130 L258 146'],
      };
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
  const p = PALETTES[hash(slug) % PALETTES.length];
  const g = garment(kind);
  const id = hash(slug).toString(36);
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label={title} className={className} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.backdrop[0]} />
          <stop offset="1" stopColor={p.backdrop[1]} />
        </linearGradient>
        <radialGradient id={`spot-${id}`} cx="0.5" cy="0.32" r="0.55">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`fabric-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.light} />
          <stop offset="0.45" stopColor={p.mid} />
          <stop offset="1" stopColor={p.deep} />
        </linearGradient>
        <filter id={`weave-${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.35 0.35 0.35 0 0" result="grain" />
          <feComposite in="grain" in2="SourceGraphic" operator="in" />
        </filter>
        <filter id={`soft-${id}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <filter id={`weave-clip-${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.35 0.35 0.35 0 0" />
        </filter>
        <clipPath id={`clip-${id}`}>
          <path d={g.body} />
        </clipPath>
      </defs>

      {/* studio backdrop */}
      <rect width="400" height="300" fill={`url(#bg-${id})`} />
      <ellipse cx="200" cy="110" rx="170" ry="120" fill={`url(#spot-${id})`} />
      {/* floor line */}
      <rect x="0" y="242" width="400" height="58" fill={p.deep} opacity="0.06" />
      {/* cast shadow */}
      <ellipse cx="200" cy="246" rx="95" ry="12" fill={p.deep} opacity="0.35" filter={`url(#soft-${id})`} />

      {/* garment body with fabric gradient */}
      <path d={g.body} fill={`url(#fabric-${id})`} stroke={p.deep} strokeWidth="3" strokeLinejoin="round" />
      {/* fabric weave texture, clipped to the garment */}
      <g clipPath={`url(#clip-${id})`}>
        <rect width="400" height="300" filter={`url(#weave-clip-${id})`} opacity="0.5" />
        {/* light sweep from upper left */}
        <ellipse cx="150" cy="90" rx="120" ry="90" fill="#ffffff" opacity="0.28" filter={`url(#soft-${id})`} />
      </g>
      {/* seams and details */}
      {g.details.map((d, i) => (
        <path key={`d${i}`} d={d} fill="none" stroke={p.deep} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      ))}
      {/* fold shading */}
      {g.folds.map((d, i) => (
        <path key={`f${i}`} d={d} fill="none" stroke={p.deep} strokeWidth="4" strokeLinecap="round" opacity="0.18" />
      ))}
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
