import { useId, type ReactNode } from 'react'

/** Points for an n-pointed star, first point straight up unless rotated (degrees). */
function star(cx: number, cy: number, outer: number, rotate = 0, inner = outer * 0.382, n = 5): string {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = ((-90 + rotate + (i * 180) / n) * Math.PI) / 180
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`)
  }
  return pts.join(' ')
}

function Stripes({ colors, w, h, vertical = false }: { readonly colors: readonly string[]; readonly w: number; readonly h: number; readonly vertical?: boolean }) {
  const n = colors.length
  return (
    <>
      {colors.map((c, i) =>
        vertical ? (
          <rect key={i} x={(w / n) * i} y={0} width={w / n + 0.01} height={h} fill={c} />
        ) : (
          <rect key={i} x={0} y={(h / n) * i} width={w} height={h / n + 0.01} fill={c} />
        ),
      )}
    </>
  )
}

/** Union Jack (1801 version) in a 60×30 box. */
function UnionJack({ id, x = 0, y = 0, width = 60, height = 30, mirror = false }: { readonly id: string; readonly x?: number; readonly y?: number; readonly width?: number; readonly height?: number; readonly mirror?: boolean }) {
  return (
    <svg x={x} y={y} width={width} height={height} viewBox="0 0 60 30" preserveAspectRatio="none">
      <defs>
        <clipPath id={`${id}-t`}>
          <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
        </clipPath>
      </defs>
      <g transform={mirror ? 'translate(60 0) scale(-1 1)' : undefined}>
        <rect width="60" height="30" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}-t)`} stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  )
}

interface Art {
  readonly w: number
  readonly h: number
  readonly draw: (id: string) => ReactNode
}

const GOLD = '#FFD700'

/** Hammer and sickle drawn in a 100×100 box. */
function HammerSickle({ fill }: { readonly fill: string }) {
  const cx = 50
  const cy = 46
  const at = (r: number, deg: number, ox = 0, oy = 0) => {
    const a = (deg * Math.PI) / 180
    return `${(cx + ox + r * Math.cos(a)).toFixed(2)},${(cy + oy + r * Math.sin(a)).toFixed(2)}`
  }
  const blade = `M${at(36, 140)} A36,36 0 1,1 ${at(36, 30)} A27,27 0 1,0 ${at(26, 150, 5, -4)} Z`
  return (
    <g fill={fill}>
      <path d={blade} />
      {/* sickle handle */}
      <path d="M14,68 L27,62 L13,88 L4,83 Z" />
      {/* hammer: handle from lower right up to the head at upper left */}
      <path d="M82,92 L91,83 L47,39 L38,48 Z" />
      <path d="M20,44 L42,22 L54,34 L32,56 Z" />
    </g>
  )
}

const ART: Readonly<Record<string, Art>> = {
  'denmark-norway': {
    w: 37,
    h: 28,
    draw: () => (
      <>
        <rect width="37" height="28" fill="#C8102E" />
        <rect x="12" width="4" height="28" fill="#fff" />
        <rect y="12" width="37" height="4" fill="#fff" />
      </>
    ),
  },
  'great-britain-1707': {
    w: 60,
    h: 30,
    draw: () => (
      <>
        <rect width="60" height="30" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </>
    ),
  },
  texas: {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="30" fill="#fff" />
        <rect y="30" width="90" height="30" fill="#BF0A30" />
        <rect width="30" height="60" fill="#002868" />
        <polygon points={star(15, 30.5, 9.5)} fill="#fff" />
      </>
    ),
  },
  hawaii: {
    w: 120,
    h: 60,
    draw: (id) => (
      <>
        <Stripes w={120} h={60} colors={['#fff', '#CE1126', '#002868', '#fff', '#CE1126', '#002868', '#fff', '#CE1126']} />
        <UnionJack id={id} />
      </>
    ),
  },
  'norway-union': {
    w: 22,
    h: 16,
    draw: (id) => (
      <>
        <defs>
          <clipPath id={`${id}-tb`}>
            <path d="M0,0 H6 L3,3 Z M0,6 H6 L3,3 Z" />
          </clipPath>
          <clipPath id={`${id}-lr`}>
            <path d="M0,0 V6 L3,3 Z M6,0 V6 L3,3 Z" />
          </clipPath>
        </defs>
        <rect width="22" height="16" fill="#BA0C2F" />
        <rect x="6" width="4" height="16" fill="#fff" />
        <rect y="6" width="22" height="4" fill="#fff" />
        <rect x="7" width="2" height="16" fill="#00205B" />
        <rect y="7" width="22" height="2" fill="#00205B" />
        {/* Union mark: Norwegian colours top and bottom, Swedish colours at the sides. */}
        <g clipPath={`url(#${id}-tb)`}>
          <rect width="6" height="6" fill="#BA0C2F" />
          <rect x="2.1" width="1.8" height="6" fill="#fff" />
          <rect x="2.5" width="1" height="6" fill="#00205B" />
        </g>
        <g clipPath={`url(#${id}-lr)`}>
          <rect width="6" height="6" fill="#006AA7" />
          <rect y="2.3" width="6" height="1.4" fill="#FECC02" />
        </g>
      </>
    ),
  },
  'russia-imperial': {
    w: 90,
    h: 60,
    draw: () => <Stripes w={90} h={60} colors={['#000', '#FFD200', '#fff']} />,
  },
  'congo-free-state': {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="60" fill="#0A3A8C" />
        <polygon points={star(45, 31.5, 15)} fill="#F7D618" />
      </>
    ),
  },
  'german-empire': {
    w: 90,
    h: 60,
    draw: () => <Stripes w={90} h={60} colors={['#000', '#fff', '#DD0000']} />,
  },
  ottoman: {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="60" fill="#E30A17" />
        <circle cx="36" cy="30" r="15" fill="#fff" />
        <circle cx="40" cy="30" r="12" fill="#E30A17" />
        <polygon points={star(54, 30, 7, -90)} fill="#fff" />
      </>
    ),
  },
  'roc-five-races': {
    w: 90,
    h: 60,
    draw: () => <Stripes w={90} h={60} colors={['#E60012', '#FFD700', '#4E8BCB', '#fff', '#000']} />,
  },
  'italy-kingdom': {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <Stripes w={90} h={60} vertical colors={['#009246', '#fff', '#CE2B37']} />
        <path d="M37,19 H53 V31 Q53,40 45,43 Q37,40 37,31 Z" fill="#CE2B37" stroke="#1E5BB8" strokeWidth="2" />
        <rect x="43.3" y="20" width="3.4" height="22" fill="#fff" />
        <rect x="38" y="27.3" width="14" height="3.4" fill="#fff" />
      </>
    ),
  },
  'egypt-kingdom': {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="60" fill="#0B7A3B" />
        <circle cx="40" cy="30" r="17" fill="#fff" />
        <circle cx="45" cy="30" r="14.5" fill="#0B7A3B" />
        <polygon points={star(48, 21.5, 3.6, 90)} fill="#fff" />
        <polygon points={star(53.5, 30, 3.6, 90)} fill="#fff" />
        <polygon points={star(48, 38.5, 3.6, 90)} fill="#fff" />
      </>
    ),
  },
  saar: {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="60" fill="#ED2939" />
        <rect width="24" height="26" fill="#002395" />
        <rect x="24" width="8" height="60" fill="#fff" />
        <rect y="26" width="90" height="8" fill="#fff" />
      </>
    ),
  },
  'south-vietnam': {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="60" fill="#FFDA00" />
        {[20, 28, 36].map((y) => (
          <rect key={y} y={y} width="90" height="4" fill="#DA251D" />
        ))}
      </>
    ),
  },
  uar: {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <Stripes w={90} h={60} colors={['#CE1126', '#fff', '#000']} />
        <polygon points={star(31, 30.5, 6.5)} fill="#007A3D" />
        <polygon points={star(59, 30.5, 6.5)} fill="#007A3D" />
      </>
    ),
  },
  'upper-volta': {
    w: 90,
    h: 60,
    draw: () => <Stripes w={90} h={60} colors={['#000', '#fff', '#CE1126']} />,
  },
  'mauritania-1959': {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="60" fill="#00A95C" />
        <circle cx="45" cy="30" r="16" fill="#FFD700" />
        <circle cx="45" cy="23.5" r="16" fill="#00A95C" />
        <polygon points={star(45, 24, 5.5)} fill="#FFD700" />
      </>
    ),
  },
  tanganyika: {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="60" fill="#1EB53A" />
        <rect y="21" width="90" height="18" fill="#FCD116" />
        <rect y="23.5" width="90" height="13" fill="#000" />
      </>
    ),
  },
  'rwanda-1962': {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <Stripes w={90} h={60} vertical colors={['#E10600', '#FAD201', '#007A3D']} />
        <text x="45" y="41" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="30" fill="#000">
          R
        </text>
      </>
    ),
  },
  'ghana-1964': {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <Stripes w={90} h={60} colors={['#CE1126', '#fff', '#006B3F']} />
        <polygon points={star(45, 31, 9.5)} fill="#000" />
      </>
    ),
  },
  biafra: {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <Stripes w={90} h={60} colors={['#E00000', '#000', '#008A3E']} />
        {Array.from({ length: 11 }, (_, i) => {
          const a = Math.PI + (Math.PI * (i + 0.5)) / 11
          const tip = [45 + 17 * Math.cos(a), 40 + 17 * Math.sin(a)]
          const l = [45 + 8 * Math.cos(a - 0.12), 40 + 8 * Math.sin(a - 0.12)]
          const r = [45 + 8 * Math.cos(a + 0.12), 40 + 8 * Math.sin(a + 0.12)]
          return <polygon key={i} points={[l, tip, r].map((p) => p.map((v) => (v ?? 0).toFixed(2)).join(',')).join(' ')} fill="#FFC20E" />
        })}
        <path d="M37,40 A8,8 0 0,1 53,40 Z" fill="#FFC20E" />
      </>
    ),
  },
  'libya-1977': {
    w: 90,
    h: 45,
    draw: () => <rect width="90" height="45" fill="#009A3A" />,
  },
  'south-africa-1928': {
    w: 90,
    h: 60,
    draw: (id) => (
      <>
        <Stripes w={90} h={60} colors={['#FF7F00', '#fff', '#002395']} />
        {/* Union Jack, facing the centre */}
        <UnionJack id={id} x={23} y={21.5} width={18} height={9} mirror />
        {/* Orange Free State flag, hanging */}
        {Array.from({ length: 7 }, (_, i) => (
          <rect key={i} x={41 + i} y={21.5} width={1.01} height={17} fill={i % 2 === 0 ? '#fff' : '#FF7F00'} />
        ))}
        <rect x="41" y="21.5" width="1" height="7" fill="#AE1C28" />
        <rect x="43" y="21.5" width="1" height="7" fill="#21468B" />
        <rect x="41" y="21.5" width="7" height="17" fill="none" stroke="#0003" strokeWidth="0.2" />
        {/* Transvaal Vierkleur */}
        <rect x="48" y="21.5" width="18" height="3" fill="#E2231A" />
        <rect x="48" y="24.5" width="18" height="3" fill="#fff" />
        <rect x="48" y="27.5" width="18" height="3" fill="#21468B" />
        <rect x="48" y="21.5" width="4.5" height="9" fill="#007A4D" />
        <rect x="48" y="21.5" width="18" height="9" fill="none" stroke="#0003" strokeWidth="0.2" />
      </>
    ),
  },
  ussr: {
    w: 120,
    h: 60,
    draw: () => (
      <>
        <rect width="120" height="60" fill="#CC0000" />
        <polygon points={star(20, 7, 4)} fill="none" stroke={GOLD} strokeWidth="0.8" strokeLinejoin="miter" />
        <g transform="translate(9.5 12) scale(0.21)">
          <HammerSickle fill={GOLD} />
        </g>
      </>
    ),
  },
  gdr: {
    w: 100,
    h: 60,
    draw: () => (
      <>
        <Stripes w={100} h={60} colors={['#000', '#DD0000', '#FFCE00']} />
        <g fill="#FFCE00" stroke="#000" strokeWidth="0.25">
          {/* ring of rye */}
          {Array.from({ length: 9 }, (_, i) => {
            const a = ((200 - i * 19) * Math.PI) / 180
            const x = 50 + 13 * Math.cos(a)
            const y = 30 + 13 * Math.sin(a)
            return <ellipse key={`l${i}`} cx={x} cy={y} rx="1.6" ry="3.2" transform={`rotate(${(200 - i * 19) + 90 - 180} ${x} ${y})`} />
          })}
          {Array.from({ length: 9 }, (_, i) => {
            const a = ((-20 + i * 19) * Math.PI) / 180
            const x = 50 + 13 * Math.cos(a)
            const y = 30 + 13 * Math.sin(a)
            return <ellipse key={`r${i}`} cx={x} cy={y} rx="1.6" ry="3.2" transform={`rotate(${-20 + i * 19 + 90} ${x} ${y})`} />
          })}
        </g>
        {/* compass */}
        <g stroke="#FFCE00" strokeWidth="1.8" strokeLinecap="round" fill="none">
          <path d="M50,19.5 L42.5,37 M50,19.5 L57.5,37" />
          <circle cx="50" cy="19" r="1.6" fill="#FFCE00" />
        </g>
        {/* hammer */}
        <rect x="49" y="22" width="2" height="16" fill="#FFCE00" />
        <rect x="45" y="20.5" width="10" height="3.6" rx="0.6" fill="#FFCE00" />
        {/* ribbon */}
        <rect x="44" y="42" width="12" height="1.3" fill="#000" />
        <rect x="44" y="43.3" width="12" height="1.3" fill="#DD0000" />
        <rect x="44" y="44.6" width="12" height="1.3" fill="#FFCE00" stroke="#000" strokeWidth="0.15" />
      </>
    ),
  },
  czechoslovakia: {
    w: 90,
    h: 60,
    draw: () => (
      <>
        <rect width="90" height="30" fill="#fff" />
        <rect y="30" width="90" height="30" fill="#D7141A" />
        <polygon points="0,0 45,30 0,60" fill="#11457E" />
      </>
    ),
  },
  yugoslavia: {
    w: 120,
    h: 60,
    draw: () => (
      <>
        <Stripes w={120} h={60} colors={['#0C4076', '#fff', '#C6363C']} />
        <polygon points={star(60, 31.5, 18)} fill="#C6363C" stroke="#FCD116" strokeWidth="1.6" />
      </>
    ),
  },
  'serbia-montenegro': {
    w: 120,
    h: 60,
    draw: () => <Stripes w={120} h={60} colors={['#0C4076', '#fff', '#C6363C']} />,
  },
}

export function hasArt(id: string): boolean {
  return id in ART
}

interface HistoricalFlagProps {
  readonly id: string
  readonly title: string
  readonly className?: string
}

/** Draws a historical flag at its real proportions, centred in a 4:3 box. */
export function HistoricalFlag({ id, title, className = '' }: HistoricalFlagProps) {
  const uid = `hf${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const art = ART[id]
  return (
    <div className={`flex aspect-[4/3] w-full items-center justify-center ${className}`}>
      {art ? (
        <svg
          viewBox={`0 0 ${art.w} ${art.h}`}
          role="img"
          aria-label={title}
          className="block max-h-full w-full rounded-md shadow-md ring-1 ring-black/10 dark:ring-white/15"
          style={{ aspectRatio: `${art.w} / ${art.h}` }}
        >
          {art.draw(uid)}
        </svg>
      ) : (
        <div className="flex h-full w-full items-center justify-center rounded-md bg-slate-200 text-2xl dark:bg-slate-800">🏳️</div>
      )}
    </div>
  )
}
