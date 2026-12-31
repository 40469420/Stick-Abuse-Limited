import { useEffect, useRef, useState } from 'react'
import { MODELS } from '@shared/models'
import { cardSvg, createCard, exportPresetLibrary, parsePresetImport, PRESETS_KEY, profileFields, validateCard, type CurveData, type ProfileCard } from '@shared/profile-studio'
import { cardFromHash, downloadCardPng, downloadFile, profileFilename, profileLink } from './profile-sharing'

type Props = { curves?: CurveData; bytes: Uint8Array | null; model: string; locked: boolean; apply: (bytes: Uint8Array, label: string, curves?: CurveData) => void }
export function PresetLibrary({ curves, bytes, model, locked, apply }: Props): JSX.Element {
  const [library, setLibrary] = useState<{ cards: ProfileCard[]; error: string }>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PRESETS_KEY) ?? '[]')
      if (!Array.isArray(saved) || saved.length > 200) throw Error('Invalid preset library.')
      return { cards: saved.map(validateCard), error: '' }
    } catch { return { cards: [], error: 'Saved presets could not be read. Export a recovery copy before resetting the library.' } }
  })
  const [name, setName] = useState(''), [description, setDescription] = useState('')
  const [editing, setEditing] = useState<string | null>(null), [incoming, setIncoming] = useState<ProfileCard[]>([])
  const [message, setMessage] = useState(''), [query, setQuery] = useState(''), [matching, setMatching] = useState(false)
  const [preview, setPreview] = useState<ProfileCard | null>(null), [exporting, setExporting] = useState(false)
  const file = useRef<HTMLInputElement>(null), form = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const read = (): void => { try { const card = cardFromHash(window.location.hash); if (card) setIncoming([card]) } catch (error) { setMessage((error as Error).message) } }
    read(); window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  useEffect(() => {
    if (!preview) return
    const url = URL.createObjectURL(new Blob([cardSvg(preview)], { type: 'image/svg+xml' }))
    const image = document.getElementById('profile-card-preview') as HTMLImageElement | null
    if (image) image.src = url
    return () => URL.revokeObjectURL(url)
  }, [preview])
  function store(cards: ProfileCard[]): boolean {
    try {
      if (cards.length > 200) throw Error('Your library is limited to 200 presets. Export and remove one before adding another.')
      localStorage.setItem(PRESETS_KEY, JSON.stringify(cards)); setLibrary({ cards, error: '' }); return true
    } catch (error) { setMessage(`Preset was not saved: ${(error as Error).message}`); return false }
  }
  function save(): void {
    try {
      if (editing) {
        const old = library.cards.find(card => card.id === editing)
        if (!old) return
        const next = validateCard({ ...old, name, description })
        if (!store(library.cards.map(card => card.id === editing ? next : card))) return
        if (preview?.id === editing) setPreview(next)
        setEditing(null); setMessage('Preset renamed. Its profile bytes are unchanged.')
      } else {
        if (!bytes || !store([...library.cards, createCard(bytes, model, name, description, curves)])) return
        setMessage('Named preset saved on this device.')
      }
      setName(''); setDescription('')
    } catch (error) { setMessage((error as Error).message) }
  }
  async function importFile(selected: File): Promise<void> {
    try {
      if (selected.size > 20000000) throw Error('Preset backup is too large.')
      setIncoming(parsePresetImport(await selected.text())); setMessage('')
    } catch (error) { setIncoming([]); setMessage((error as Error).message) }
  }
  function summary(card: ProfileCard): string {
    const fields = profileFields(card.bytes, card.model)
    return `Left ${fields['Left stick input range']} · Right ${fields['Right stick input range']}`
  }
  async function copyLink(card: ProfileCard): Promise<void> {
    const link = profileLink(card)
    try { await navigator.clipboard.writeText(link); setMessage('Share link copied. The profile is stored in the link; it is not uploaded to a profile server.') }
    catch { setMessage(link) }
  }
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const visible = library.cards.filter(card => (!matching || card.model === model) && terms.every(term => `${card.name} ${card.description} ${MODELS.find(item => item.id === card.model)?.marketingName ?? card.model}`.toLowerCase().includes(term)))
  return <div className="stack">
    <p className="hint">Save complete controller profiles under your own names. Presets stay on this device/browser; back up your library to transfer it. Loading stages settings for review. PC macros, calibration, firmware and app preferences are separate.</p>
    {library.error && <div className="note warn"><p>{library.error}</p><button className="btn ghost sm" onClick={() => downloadFile('unreadable-preset-library.json', localStorage.getItem(PRESETS_KEY) ?? '', 'application/json')}>Export unreadable library</button><button className="btn danger sm" onClick={() => { if (window.confirm('Reset the unreadable preset library? Export it first to keep a recovery copy.')) store([]) }}>Reset library</button></div>}
    <div className="preset-form">
      <label>Preset name<input ref={form} className="input" aria-label="Preset name" value={name} maxLength={80} onChange={event => setName(event.target.value)} placeholder="My ranked settings" /></label>
      <label>Description<input className="input" aria-label="Preset description" value={description} maxLength={500} onChange={event => setDescription(event.target.value)} placeholder="Game, sensitivity or play style" /></label>
      <button className="btn primary" disabled={(editing ? false : locked || !bytes) || !name.trim() || !!library.error} onClick={save}>{editing ? 'Save name & description' : 'Save current profile'}</button>
      {editing && <button className="btn ghost" onClick={() => { setEditing(null); setName(''); setDescription('') }}>Cancel rename</button>}
    </div>
    <div className="row wrap">
      <button className="btn ghost" onClick={() => file.current?.click()}>Import profile card JSON</button>
      <button className="btn ghost" disabled={!library.cards.length} onClick={() => downloadFile('stick-abuse-presets.json', exportPresetLibrary(library.cards), 'application/json')}>Back up all presets</button>
      <span className="hint">{library.cards.length}/200 presets · Import accepts individual cards or a full backup</span>
      <input ref={file} type="file" accept=".json" hidden onChange={event => { const selected = event.target.files?.[0]; if (selected) void importFile(selected); event.target.value = '' }} />
    </div>
    {!!incoming.length && <section className="card import-profile-preview">
      <h4>{incoming.length === 1 ? 'Review shared profile' : `Review ${incoming.length} imported presets`}</h4>
      <ul>{incoming.map((card, index) => <li key={index}><strong>{card.name}</strong> · {MODELS.find(item => item.id === card.model)?.marketingName}<p className="hint">{card.description} · {summary(card)}</p></li>)}</ul>
      <p className="hint">These will be added as new copies. Your existing presets stay in place.</p>
      <div className="row wrap"><button className="btn primary" disabled={!!library.error || library.cards.length + incoming.length > 200} onClick={() => { if (store([...library.cards, ...incoming.map(card => ({ ...card, id: crypto.randomUUID() }))])) { setIncoming([]); setMessage('Imported into your library. Choose Load preset to stage settings.') } }}>Save to my presets</button><button className="btn ghost" onClick={() => setIncoming([])}>Cancel import</button></div>
      {library.cards.length + incoming.length > 200 && <p role="alert">There is not enough room. Back up and remove some presets first.</p>}
    </section>}
    {!!library.cards.length && <div className="row wrap preset-filters"><input type="search" className="input" aria-label="Filter presets" placeholder="Find a preset by name, game or controller…" value={query} onChange={event => setQuery(event.target.value)} /><label className="check-row"><input type="checkbox" checked={matching} onChange={event => setMatching(event.target.checked)} />Current model only</label></div>}
    {preview && <section className="preset-preview"><div className="row spread"><h4>{preview.name}</h4><button className="btn ghost sm" onClick={() => setPreview(null)}>Close preview</button></div><img id="profile-card-preview" alt={`Shareable card for ${preview.name}`} /><div className="row wrap"><button className="btn primary" disabled={exporting} onClick={() => { setExporting(true); void downloadCardPng(preview).then(() => setMessage('PNG card downloaded. Share its profile link or JSON alongside it.')).catch(error => setMessage(error.message)).finally(() => setExporting(false)) }}>{exporting ? 'Creating PNG…' : 'Download PNG'}</button><button className="btn ghost" onClick={() => downloadFile(profileFilename(preview.name) + '.svg', cardSvg(preview), 'image/svg+xml')}>Download SVG</button><button className="btn ghost" onClick={() => void copyLink(preview)}>Copy profile link</button></div></section>}
    <div className="preset-grid">{visible.map(card => <article className="preset-card" key={card.id}>
      <span className="label">{MODELS.find(item => item.id === card.model)?.marketingName ?? card.model}</span><h4>{card.name}</h4><p>{card.description || 'No description'}</p><p className="hint">{summary(card)}</p>
      <div className="row wrap">
        <button className="btn primary sm" disabled={locked || !bytes || card.model !== model} onClick={() => apply(Uint8Array.from(card.bytes), `Load preset: ${card.name}`, card.curves)}>Load preset</button>
        <button className="btn ghost sm" onClick={() => { setEditing(card.id); setName(card.name); setDescription(card.description); form.current?.focus(); form.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }}>Rename</button>
        <button className="btn ghost sm" onClick={() => { const copy = { ...card, id: crypto.randomUUID(), name: (card.name.slice(0, 73) + ' (copy)').slice(0, 80), bytes: [...card.bytes] }; if (store([...library.cards, copy])) setMessage('Preset duplicated. Rename the copy to make it your own.') }}>Duplicate</button>
        <button className="btn ghost sm" onClick={() => downloadFile(profileFilename(card.name) + '.stickprofile.json', JSON.stringify(card, null, 2), 'application/json')}>Export JSON</button>
        <button className="btn ghost sm" onClick={() => setPreview(card)}>Share card image</button>
        <button className="btn ghost sm" onClick={() => void copyLink(card)}>Copy share link</button>
        <button className="btn danger sm" onClick={() => { if (window.confirm(`Delete preset “${card.name}”? Export it first if you want a backup.`) && store(library.cards.filter(item => item.id !== card.id))) { if (editing === card.id) { setEditing(null); setName(''); setDescription('') } if (preview?.id === card.id) setPreview(null) } }}>Delete</button>
      </div>{card.model !== model && <p className="hint">Connect the matching model to load this preset.</p>}
    </article>)}</div>
    {!library.cards.length && <p className="hint">No named presets yet. Save a loaded profile or import a shared card.</p>}
    {!!library.cards.length && !visible.length && <p className="hint">No presets match these filters.</p>}
    {message && <p className="note" role="status">{message}</p>}
  </div>
}
