/** Decorative contour lines, independent of live controller data. */
export function SignalArt() {
  return <svg className="signal-art" viewBox="0 0 500 240" fill="none" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({length:32},(_,i) => <path key={i} d={
      'M-10 '+(120+i*4)+' C140 '+(240-i*6)+' 165 '+(10+i*7)+' 280 '+(100+i*2)+
      ' S410 '+(230-i*10)+' 520 '+(10+i*6)
    } stroke="currentColor" strokeWidth={i%8===0?1.8:1} opacity={.18+.45*Math.sin(i/32*Math.PI)}/>)}
  </svg>
}

const icons = {
  history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
  compare:'M12 3v18M8 6H3v12h5m8-12h5v12h-5',
  wizard:'M13 2 4 14h7l-1 8 10-13h-8z',
  presets:'M4 4h16v16H4zM8 4v6h8V4M8 20v-6h8v6'
}
export function ToolIcon({tool}:{tool:keyof typeof icons}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="studio-icon" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[tool]}/></svg>
}
