import { useId, useState } from 'react'
import Icon from './Icon'

// Rétro-compatibilité : certains fichiers importent encore ces styles.
export const inputStyle = {}
export const labelStyle = {}

// ─── Aide : petit « ? » qui déroule une explication ─────────────
export function HelpButton({ open, onClick, controls }) {
  return (
    <button type="button" className="help-btn" aria-label="Aide" aria-expanded={!!open} aria-controls={controls} onClick={onClick}>?</button>
  )
}

export function HelpBubble({ children, id, style }) {
  return <div id={id} className="help-bubble" style={style}>{children}</div>
}

// Titre de page, avec « ? » facultatif
export function Heading({ children, help, right }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <>
      <div className="title-row">
        <h1 className="h1">{children}</h1>
        {help && <HelpButton open={open} controls={id} onClick={() => setOpen(o => !o)} />}
        {right && <div style={{ marginLeft: 'auto' }}>{right}</div>}
      </div>
      {help && open && <HelpBubble id={id}>{help}</HelpBubble>}
    </>
  )
}

export function SectionTitle({ children, right, help }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <>
      <div className="h-section">
        <span>{children}</span>
        {help && <HelpButton open={open} controls={id} onClick={() => setOpen(o => !o)} />}
        {right && <span className="push">{right}</span>}
      </div>
      {help && open && <HelpBubble id={id}>{help}</HelpBubble>}
    </>
  )
}

// Champ de formulaire : libellé + « ? » optionnel
export function Field({ label, help, children, style }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="field" style={style}>
      <div className="field-label">
        <span>{label}</span>
        {help && <HelpButton open={open} controls={id} onClick={() => setOpen(o => !o)} />}
      </div>
      {help && open && <HelpBubble id={id}>{help}</HelpBubble>}
      {children}
    </div>
  )
}

export function Input({ style, ...props }) {
  return <input className="input" style={style} {...props} />
}

export function Card({ children, style, className = '', onClick }) {
  return <div className={`card ${className}`} style={style} onClick={onClick}>{children}</div>
}

export function Chip({ active, onClick, children, square }) {
  return (
    <button type="button" className={`chip${square ? ' square' : ''}`} aria-pressed={!!active} onClick={onClick}>{children}</button>
  )
}

export function ChipRow({ children, wrap, style }) {
  return <div className={`chips hide-scroll${wrap ? ' wrap' : ''}`} style={style}>{children}</div>
}

// Choix exclusif entre 2 à 4 options courtes
export function Segmented({ options, value, onChange }) {
  return (
    <div className="seg" role="group">
      {options.map(([k, l]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>{l}</button>
      ))}
    </div>
  )
}

export function Toggle({ on, onChange, label }) {
  return <button type="button" role="switch" aria-checked={!!on} aria-label={label} className="switch" onClick={() => onChange(!on)} />
}

// Ligne « libellé  ?  interrupteur »
export function ToggleRow({ label, icon, help, on, onChange }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div>
      <div className="row" style={{ padding: '12px 0' }}>
        {icon && <span className="muted" style={{ display: 'grid' }}><Icon name={icon} size={20} /></span>}
        <div style={{ flex: 1, fontWeight: 600 }}>{label}</div>
        {help && <HelpButton open={open} controls={id} onClick={() => setOpen(o => !o)} />}
        <Toggle on={on} onChange={onChange} label={typeof label === 'string' ? label : undefined} />
      </div>
      {help && open && <HelpBubble id={id}>{help}</HelpBubble>}
    </div>
  )
}

// Section repliable (profil : connexions)
export function Collapsible({ icon, title, help, children }) {
  const [helpOpen, setHelpOpen] = useState(false)
  const id = useId()
  return (
    <details className="collapse">
      <summary>
        <span className="muted" style={{ display: 'grid' }}><Icon name={icon} size={21} /></span>
        <span>{title}</span>
        {help && (
          <span onClick={e => e.preventDefault()}>
            <HelpButton open={helpOpen} controls={id} onClick={e => { e.preventDefault(); e.stopPropagation(); setHelpOpen(o => !o) }} />
          </span>
        )}
        <span className="chev"><Icon name="right" size={18} /></span>
      </summary>
      {help && helpOpen && <HelpBubble id={id}>{help}</HelpBubble>}
      <div className="body">{children}</div>
    </details>
  )
}

export function Bar({ ratio, height = 8, done }) {
  const r = Math.max(0, Math.min(1, ratio || 0))
  return (
    <div className={`bar ${done ?? r >= 1 ? 'done' : 'part'}`} style={{ height }}>
      <i style={{ width: `${Math.round(r * 100)}%` }} />
    </div>
  )
}

export function Sheet({ title, onClose, children }) {
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title || 'Fenêtre'}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="x" size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function PrimaryButton({ children, onClick, disabled, style, type = 'button' }) {
  return <button type={type} className="btn" onClick={onClick} disabled={disabled} style={style}>{children}</button>
}

export function GhostButton({ children, onClick, danger, style }) {
  return <button type="button" className={`btn ${danger ? 'danger' : 'ghost'}`} onClick={onClick} style={style}>{children}</button>
}

export function ErrorBanner({ message, onClose }) {
  if (!message) return null
  return <div className="err" role="alert" onClick={onClose} style={{ cursor: 'pointer' }}>{message}</div>
}
