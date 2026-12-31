import { useEffect, useRef, useState } from 'react'
import type { Page } from './Navigation'
import type { StudioTool } from './ProfileStudio'
export interface SettingsDestination { id: string; label: string; section: string; keywords: string; page: Page; tuning?: import('./TuningOverview').TuningPage; calibration?: 'guided' | 'center'; tool?: StudioTool }
export const SETTINGS: SettingsDestination[] = [
  { id: 'home', label: 'Home', section: 'Controller', keywords: 'overview shortcuts', page: 'home' },
  { id: 'deadzones', label: 'Deadzones & anti-deadzones', section: 'Tuning · Sticks', keywords: 'drift inner outer start end input output', page: 'sticks', tuning: 'sticks' },
  { id: 'live', label: 'Live inputs', section: 'Tuning · Live inputs', keywords: 'monitor sticks drift trails output circularity rotation triggers travel', page: 'sticks', tuning: 'live' },
  { id: 'curve', label: 'Response curve designer', section: 'Tuning · Curves', keywords: 'aim sensitivity spline linear points machixo presets', page: 'sticks', tuning: 'curves' },
  { id: 'shape', label: 'Shape & PureRaw (Experimentals)', section: 'Tuning · Sticks', keywords: 'round square raw bypass gate', page: 'sticks', tuning: 'sticks' },
  { id: 'controller-rate', label: 'Controller mouse rate', section: 'Tuning · Advanced', keywords: 'mouse speed output dpi lock', page: 'sticks', tuning: 'advanced' },
  { id: 'triggers', label: 'Trigger travel & hair triggers', section: 'Tuning · Triggers', keywords: 'lt rt l2 r2 range response', page: 'sticks', tuning: 'triggers' },
  { id: 'polling', label: 'Polling rate', section: 'Tuning · Device', keywords: 'hz report usb 1000 4000 8000', page: 'sticks', tuning: 'device' },
  { id: 'resolution', label: 'Stick resolution', section: 'Tuning · Device', keywords: 'bit depth 8 9 10 11 12', page: 'sticks', tuning: 'device' },
  { id: 'gyro', label: 'Gyro settings', section: 'Tuning · Gyro', keywords: 'motion tilt aim sensor acceleration', page: 'sticks', tuning: 'gyro' },
  { id: 'bindings', label: 'Button bindings', section: 'Bindings', keywords: 'remap keyboard mouse turbo toggle shift', page: 'bindings' },
  { id: 'macros', label: 'Macro editor', section: 'Macros', keywords: 'record sequence wait timing hold repeat', page: 'macros' },
  { id: 'center', label: 'Center offsets', section: 'Calibration', keywords: 'drift nudge center adjustment', page: 'calibrate', calibration: 'center' },
  { id: 'calibrate', label: 'Guided hardware calibration', section: 'Calibration', keywords: 'sticks triggers reset range', page: 'calibrate', calibration: 'guided' },
  { id: 'simulated', label: 'Simulated controller', section: 'Workspace', keywords: 'virtual pc macros vigem hidhide rumble', page: 'simulated' },
  { id: 'presets', label: 'Named presets & profile cards', section: 'Profiles', keywords: 'save rename import export share library', page: 'profiles', tool: 'presets' },
  { id: 'compare', label: 'Before / after comparison', section: 'Profile tools', keywords: 'baseline saved changes graph', page: 'sticks', tool: 'compare' },
  { id: 'history', label: 'Undo, redo & change history', section: 'Profile tools', keywords: 'restore snapshot go back timeline', page: 'sticks', tool: 'history' },
  { id: 'wizard', label: 'Quick tuning wizard', section: 'Profile tools', keywords: 'guided beginner drift setup noise', page: 'sticks', tool: 'wizard' },
  { id: 'firmware', label: 'Controller firmware', section: 'Advanced', keywords: 'update flash version downgrade', page: 'firmware' },
  { id: 'rc', label: 'RC filtering', section: 'Advanced', keywords: 'filter reset guard', page: 'rc' },
  { id: 'lab', label: 'Performance tests', section: 'Labs', keywords: 'latency jitter noise snapback bit depth', page: 'lab' },
  { id: 'steam', label: 'Steam settings export', section: 'Labs', keywords: 'game deadzone configuration', page: 'steam' }
]
export function searchSettings(query: string, allowed: (item: SettingsDestination) => boolean = () => true): SettingsDestination[] { const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean); return terms.length ? SETTINGS.filter(setting => allowed(setting) && terms.every(term => `${setting.label} ${setting.section} ${setting.keywords}`.toLowerCase().includes(term))).slice(0, 8) : [] }
export function SettingsSearch({ navigate, allowed }: { allowed?: (item:SettingsDestination)=>boolean; navigate: (destination: SettingsDestination) => void }): JSX.Element {
  const [query, setQuery] = useState(''), [selected, setSelected] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const shortcut = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault(); input.current?.focus(); input.current?.select()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  const results = searchSettings(query, allowed)
  function choose(index: number): void { if (results[index]) { navigate(results[index]); setQuery(''); setSelected(0) } }
  return <div className="settings-search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){setQuery('');setSelected(0)}}}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    {!query && <kbd>Ctrl K</kbd>}<input ref={input} role="combobox" aria-autocomplete="list" aria-activedescendant={query.trim() && results[selected] ? `setting-result-${results[selected].id}` : undefined} type="search" className="input" aria-label="Search settings" aria-expanded={!!query.trim()} aria-controls="settings-search-results" placeholder="Search settings" value={query} onChange={event => { setQuery(event.target.value); setSelected(0) }} onKeyDown={event => { if (event.key === 'Escape') setQuery(''); if (event.key === 'ArrowDown') { event.preventDefault(); setSelected(Math.max(0, Math.min(results.length - 1, selected + 1))) } if (event.key === 'ArrowUp') { event.preventDefault(); setSelected(Math.max(0, selected - 1)) } if (event.key === 'Enter') { event.preventDefault(); choose(selected) } }} />{query.trim() && <div id="settings-search-results" className="search-results" role="listbox" aria-label="Matching settings">{results.map((result, index) => <button id={`setting-result-${result.id}`} key={result.id} onMouseDown={event=>event.preventDefault()} role="option" aria-selected={index === selected} onClick={() => choose(index)}><strong>{result.label}</strong><small>{result.section}</small></button>)}{!results.length && <p>No matching settings.</p>}</div>}</div>
}
