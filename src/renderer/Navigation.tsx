export type Page = 'sticks' | 'calibrate' | 'bindings' | 'macros' | 'simulated' | 'profiles' | 'lab' | 'steam' | 'marius' | 'rc' | 'firmware'

const groups: Array<{ label: string; items: Array<{ page: Page; label: string; icon: string }> }> = [
  { label: 'Controller', items: [
    { page: 'sticks', label: 'Tuning', icon: 'M4 7h16M4 17h16M8 4v6M16 14v6' },
    { page: 'bindings', label: 'Bindings', icon: 'M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v6H4zM14 15h6v6h-6z' },
    { page: 'macros', label: 'Macros', icon: 'm9 5 11 7-11 7zM4 5v14' },
    { page: 'calibrate', label: 'Calibration', icon: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8' }
  ] },
  { label: 'Workspace', items: [
    { page: 'simulated', label: 'Simulated controller', icon: 'M7 8h10a4 4 0 0 1 4 4v5a2 2 0 0 1-3 1l-3-2H9l-3 2a2 2 0 0 1-3-1v-5a4 4 0 0 1 4-4ZM7 10v4M5 12h4M16 11h.01M18 13h.01' },
    { page: 'profiles', label: 'Profiles', icon: 'M3 7V4h7l2 3h9v13H3z' },
    { page: 'lab', label: 'Labs', icon: 'M9 3h6M10 3v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M8 15h8' }
  ] },
  { label: 'Advanced', items: [
    { page: 'rc', label: 'RC filtering', icon: 'M3 12h3l3-7 6 14 3-7h3' },
    { page: 'firmware', label: 'Firmware', icon: 'M7 7h10v10H7zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4' }
  ] }
]

export function Navigation({ page, onChange, onHome }: { page: Page | 'home'; onChange: (page: Page) => void; onHome?: () => void }): JSX.Element {
  return <nav className="nav" aria-label="Main navigation">
    {onHome && <button className={`nav-item home-nav${page === 'home' ? ' active' : ''}`} aria-current={page === 'home' ? 'page' : undefined} onClick={onHome}>
      <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z"/></svg>
      <span>Home</span>
    </button>}
    {groups.map(group => <div className="nav-group" key={group.label}>
    <h4>{group.label}</h4>
    {group.items.map(item => {
      const selected = item.page === page || (item.page === 'lab' && ['steam', 'marius'].includes(page))
      return <button key={item.page} className={`nav-item${selected ? ' active' : ''}`} aria-current={selected ? 'page' : undefined} onClick={() => onChange(item.page)}>
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={item.icon} /></svg>
        <span>{item.label}</span>
      </button>
    })}
  </div>)}</nav>
}
