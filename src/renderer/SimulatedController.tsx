import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import { Help } from './Help'
import { selectVirtualSource, type VirtualConfig, type VirtualSource, type VirtualStatus } from '@shared/virtual-controller'
import type { HidHideStatus } from '../main/hidhide'

type Props = { status: VirtualStatus | null; update: (status: VirtualStatus) => void; model: string | null; productId?: number | null; openMacros: () => void }

export function SimulatedController({ status, update, model, productId = null, openMacros }: Props): JSX.Element {
  const [busy, setBusy] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [hiding, setHiding] = useState<HidHideStatus | null>(null)
  const [sources, setSources] = useState<VirtualSource[]>([])
  const [confirmedSlot, setConfirmedSlot] = useState<number | null>(null)
  const [sourceMessage, setSourceMessage] = useState('')
  const mounted = useRef(true)
  const generation = useRef(0)
  const latest = useRef({ status, model, productId })
  latest.current = { status, model, productId }
  const active = !!status?.active
  const supported = model === 'G7ProCE' || model === 'T3CE'
  const config = status?.config
  const modelReady = supported && config?.model === model
  const locked = busy || starting || !!status?.installing
  const protectionReady = !!hiding?.installed && hiding.active !== null && hiding.inverse === false
  const sourceReady = !!config && confirmedSlot === config.slot && sources.some(source => source.slot === config.slot && source.vendor === 0x3537 && source.product === productId)
  const ready = !status?.restoreError && modelReady && !!status?.available && protectionReady && sourceReady
  const enabledMacros = config?.bindings.filter(binding => binding.macro.enabled && binding.macro.steps.length).length ?? 0

  async function action(work: () => Promise<VirtualStatus>): Promise<void> {
    setBusy(true); setError('')
    try { const next = await work(); if (mounted.current) update(next) }
    catch (e) { if (mounted.current) setError((e as Error).message) }
    finally { if (mounted.current) setBusy(false) }
  }

  async function refresh(detect = false): Promise<void> {
    const token = ++generation.current
    const identity = latest.current
    setBusy(true); setError('')
    setConfirmedSlot(null); setSources([]); setHiding(null)
    setSourceMessage(detect ? 'Move only your connected GameSir sticks in wide circles for five seconds…' : 'Checking your setup…')
    const current = (): boolean => mounted.current && token === generation.current && identity.model === latest.current.model && identity.productId === latest.current.productId
    try {
      const checked = await api().virtualCheck()
      if (!current()) return
      const protection = await api().virtualHidHideStatus()
      if (!current()) return
      update(checked); setHiding(protection)
      if (checked.active) { setSourceMessage('Physical source is locked while playback runs.'); return }
      const rows = await api().virtualSources(detect)
      if (!current()) return
      setSources(rows)
      setConfirmedSlot(null)
      const selected = selectVirtualSource(rows, identity.productId, detect)
      const saved = checked.config
      if (selected && saved?.model === identity.model) {
        if (saved.slot !== selected.slot) {
          const next = await api().virtualSave({ ...saved, slot: selected.slot })
          if (!current()) return
          update(next)
        }
        setSourceMessage(`Matched your controller to source ${selected.slot + 1}.`)
        setConfirmedSlot(selected.slot)
      } else {
        const matches = rows.filter(row => row.vendor === 0x3537 && row.product === identity.productId)
        setSourceMessage(!supported ? 'Connect a G7 Pro 8K or Tarantula 8K in the sidebar.' : matches.length > 1 ? 'More than one matching controller is connected. Detect by movement or select its source below.' : detect ? 'No unique movement match. Try again, moving only your GameSir.' : 'No matching physical source is visible. Check the connection, then refresh setup.')
      }
    } catch (e) { if (current()) { setError((e as Error).message); setSourceMessage('Setup could not be completed. Refresh to retry.') } }
    finally { if (mounted.current && token === generation.current) setBusy(false) }
  }

  useEffect(() => {
    mounted.current = true
    setConfirmedSlot(null)
    setBusy(true)
    void refresh()
    return () => { mounted.current = false; generation.current++ }
  }, [model, productId, modelReady, active])

  function save(patch: Partial<VirtualConfig>): void {
    if (config) void action(() => api().virtualSave({ ...config, ...patch }))
  }

  async function start(): Promise<void> {
    if (!ready || locked) return
    setStarting(true); setError('')
    try { const next = await api().virtualStart(true); if (mounted.current) update(next) }
    catch (e) { if (mounted.current) setError((e as Error).message) }
    finally { if (mounted.current) setStarting(false) }
  }

  const blockers = status?.restoreError ? 'Use Restore physical controller under Advanced settings, then refresh setup.' : !supported ? 'Connect a supported controller to get started.' : !modelReady ? 'Loading this controller’s saved PC macros…' : !status?.available ? 'Install or check the virtual controller driver.' : !protectionReady ? 'Install HidHide, then refresh setup. Existing inverse-mode or unavailable HidHide setups need to be resolved first.' : !sourceReady ? 'Match the physical source below before starting.' : 'Ready. Starting automatically protects against double input.'

  return <div className="stack simulated-page">
    <section className={`card virtual-overview${active ? ' is-running' : ''}`}>
      <div className="virtual-overview-heading"><div><span className={`pill${active ? ' good' : ''}`}>{active ? 'Running' : starting ? 'Starting…' : ready ? 'Ready to start' : 'Setup needed'}</span><h3>{active ? 'Simulated output is on' : 'Play with PC macros'}</h3><p className="hint">Use standard buttons and extra buttons as macro triggers. Keep Stick Abuse open while playing.</p></div>
        <div className="row wrap">{active || starting ? <button className="btn danger" onClick={() => void action(() => api().virtualStop())}>Stop simulated controller</button> : <button className="btn primary" disabled={locked || !ready} onClick={() => void start()}>Start simulated controller</button>}<button className="btn ghost" disabled={!modelReady || locked} onClick={openMacros}>Edit PC macros</button></div>
      </div>
      <p className="virtual-summary" role="status">{active ? status?.message : blockers}</p>
      <div className="virtual-metrics"><div><span>Controller</span><strong>{model === 'G7ProCE' ? 'G7 Pro 8K' : model === 'T3CE' ? 'Tarantula 8K' : 'Not connected'}</strong></div><div><span>PC macros enabled</span><strong>{enabledMacros}</strong></div><div><span>Output</span><strong>Xbox 360 · rumble forwarding</strong></div>{active && <div><span>Changed reports / second</span><strong>{status?.reports ?? 0}</strong></div>}</div>
      {starting && <p className="hint">Matching the physical device, applying double-input protection, then creating the virtual controller…</p>}
      {(error || status?.restoreError) && <p className="note bad" role="alert">{error || status?.restoreError}</p>}
    </section>

    {active && <section className="card">
      <div className="row spread wrap"><h3>Signal comparison</h3><span className="hint">1 sample / second · peak driver call {status?.submitUs.toFixed(1)} µs</span></div>
      {status?.sample ? <table className="sim-table"><thead><tr><th>Signal</th><th>Physical</th><th>Sent to driver</th></tr></thead><tbody>
        {(['lx','ly','rx','ry','lt','rt','buttons'] as const).map((key,i)=>{
          const {physical,output}=status.sample!
          const format=(n:number)=>key==='buttons'?'0x'+n.toString(16).padStart(4,'0').toUpperCase():n
          return <tr key={key}><th>{['Left X','Left Y','Right X','Right Y','Left trigger','Right trigger','Button mask'][i]}</th><td>{format(physical[key])}</td><td data-changed={physical[key]!==output[key]}>{format(output[key])}</td></tr>
        })}
      </tbody></table> : <p className="hint">Waiting for the first report…</p>}
      <p className="hint">Hold an input to compare. Brief taps between samples may be missed.</p>
    </section>}
    <section className="card"><div className="row spread wrap"><h3>Setup · {[status?.available, protectionReady, sourceReady || active].filter(Boolean).length} of 3 ready</h3><button className="btn ghost sm" disabled={locked || active} onClick={() => void refresh()}>{busy ? 'Checking…' : 'Refresh setup'}</button></div>
      <div className="virtual-setup-row"><div><strong>Virtual controller driver</strong><p className="hint">{status?.available ? 'ViGEmBus is ready.' : status?.message ?? 'Checking ViGEmBus…'}</p></div><span className={`pill${status?.available ? ' good' : ''}`}>{status?.available ? 'Ready' : 'Required'}</span>{!status?.available && <button className="btn" disabled={locked || active} onClick={() => void action(() => api().virtualInstall())}>{status?.installing ? 'Installing…' : 'Install ViGEmBus'}</button>}<Help title="Driver installation">Uses the pinned official ViGEmBus 1.22.0 installer after checksum and Windows signature checks. Windows may request administrator approval and a restart. No controller firmware changes. ViGEmBus is retired upstream.</Help></div>
      <div className="virtual-setup-row"><div><strong>Double-input protection</strong><p className="hint">{active ? 'Physical controller hidden for games; restored when you stop.' : protectionReady ? 'HidHide is ready. Configured automatically when you start.' : hiding?.message ?? 'Checking HidHide…'}</p></div><span className={`pill${protectionReady ? ' good' : ''}`}>{protectionReady ? 'Ready' : 'Required'}</span>{!hiding?.installed && <button className="btn ghost" onClick={() => void api().openExternal('https://github.com/nefarius/HidHide/releases/latest')}>Get HidHide</button>}<Help title="Automatic protection">Starting hides only the matching physical controller from other apps and keeps it readable by Stick Abuse. The app verifies protection before creating virtual output. Stopping, failed startup and app exit restore the changes this session made. Existing unrelated device rules are preserved.</Help></div>
      <div className="virtual-setup-row"><div><strong>Physical source</strong><p className="hint" role="status">{active ? `Using source ${(config?.slot ?? 0) + 1}. Stop playback to change it.` : sourceMessage}</p></div><span className={`pill${sourceReady || active ? ' good' : ''}`}>{sourceReady || active ? 'Matched' : 'Required'}</span><button className="btn ghost" disabled={locked || active || !modelReady} onClick={() => void refresh(true)}>Detect by movement</button></div>
      {!active && modelReady && sources.filter(s=>s.vendor===0x3537 && s.product===productId).length>1 && <label className="virtual-source-select">Physical controller<select className="input" aria-label="Physical controller source" value={confirmedSlot ?? ''} disabled={locked} onChange={event => { const slot = Number(event.target.value); setConfirmedSlot(null); if (config) void action(async () => { const next = await api().virtualSave({ ...config, slot }); setConfirmedSlot(slot); return next }) }}><option disabled value="">Choose matching source</option>{[0, 1, 2, 3].map(slot => { const row = sources.find(source => source.slot === slot); const matches = row?.vendor === 0x3537 && row?.product === productId; return <option key={slot} value={slot} disabled={!matches}>Source {slot + 1}{matches ? ' · matching GameSir' : row ? ' · another device' : ' · unavailable'}</option> })}</select></label>}
    </section>

    <details className="card virtual-advanced"><summary>Advanced settings &amp; troubleshooting</summary><div className="stack">
      <label className="stack">Maximum polling rate<select className="input" value={config?.hz ?? 1000} disabled={!modelReady || locked || active} onChange={event => save({ hz: Number(event.target.value) })}>{[250, 1000, 4000, 8000].map(hz => <option key={hz} value={hz}>{hz.toLocaleString()} Hz{hz === 1000 ? ' · default' : ''}</option>)}</select></label>
      <p className="hint">Higher rates use more CPU and do not prove fresh controller reports or lower latency. Macro timing follows Windows scheduling. {active ? `Maximum native submit call: ${status?.submitUs.toFixed(1)} µs.` : ''}</p>
      <p className="hint">PC macros save locally per controller model and can be edited before starting. Hardware bindings pass through. Conflicting hardware macros, Shift, and turbo/toggle assignments are identified before playback starts. Stopping releases inputs and restores physical visibility. Reconnect requires starting playback again.</p>
      <div className="row wrap"><button className="btn ghost" disabled={locked || active} onClick={() => void action(() => api().virtualInstall())}>Repair ViGEmBus</button><button className="btn ghost" disabled={locked || active} onClick={() => void action(() => api().virtualStop())}>Restore physical controller</button></div>
    </div></details>
  </div>
}
