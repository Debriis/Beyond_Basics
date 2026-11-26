import { useId } from 'react'

/** Vector sculpture with no textures, canvas, or WebGL runtime. */
export function ChromeOrbit({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return <svg className={`chrome-orbit ${className}`} viewBox="0 0 500 500" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-metal`} x1="80" y1="40" x2="410" y2="450" gradientUnits="userSpaceOnUse"><stop stopColor="#f4f5fa"/><stop offset=".14" stopColor="#747880"/><stop offset=".27" stopColor="#17191e"/><stop offset=".38" stopColor="#d5dbed"/><stop offset=".46" stopColor="#fafaff"/><stop offset=".52" stopColor="#8f94a7"/><stop offset=".63" stopColor="#24252b"/><stop offset=".75" stopColor="#b6b0c8"/><stop offset=".83" stopColor="#e4f0ed"/><stop offset="1" stopColor="#4b4c53"/></linearGradient>
      <linearGradient id={`${id}-edge`} x1="400" y1="70" x2="80" y2="440" gradientUnits="userSpaceOnUse"><stop stopColor="white"/><stop offset=".3" stopColor="#ffffff10"/><stop offset=".6" stopColor="#ffffff80"/><stop offset="1" stopColor="#ffffff10"/></linearGradient>
    </defs>
    <g transform="rotate(-32 250 250)"><ellipse cx="250" cy="250" rx="147" ry="191" stroke={`url(#${id}-metal)`} strokeWidth="59"/><ellipse cx="250" cy="250" rx="174" ry="218" stroke={`url(#${id}-edge)`} strokeWidth="2"/><ellipse cx="250" cy="250" rx="118" ry="162" stroke="#dce4f0" strokeOpacity=".4" strokeWidth="2"/></g>
  </svg>
}
