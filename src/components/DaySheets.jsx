import { useState } from 'react'
import { Sheet, PrimaryButton, GhostButton } from './Ui'
import Icon from './Icon'
import { MUSCLES, bikeSteps, fmt } from '../lib/scoring'

// Après « Fait » sur une séance de muscu : quels muscles ?
export function MuscleSheet({ habit, initial = [], onSave, onClose }) {
  const [sel, setSel] = useState(initial)
  const toggle = m => setSel(s => (s.includes(m) ? s.filter(x => x !== m) : [...s, m]))
  return (
    <Sheet title="Séance faite" onClose={onClose}>
      <div className="sheet-sub">Qu’as-tu travaillé ? Plusieurs choix possibles.</div>
      <div className="muscle-grid">
        {MUSCLES.map(m => (
          <button key={m} type="button" className="muscle" aria-pressed={sel.includes(m)} onClick={() => toggle(m)}>{m}</button>
        ))}
      </div>
      <div className="btn-stack">
        <PrimaryButton onClick={() => { onSave(habit, sel); onClose() }}>Valider</PrimaryButton>
        <GhostButton onClick={onClose}>Passer sans choisir</GhostButton>
      </div>
    </Sheet>
  )
}

// Vélo (Vélib' classique, allure tranquille) converti en pas équivalents, enregistrés à part des pas réels.
export function BikeSheet({ habit, current = 0, onSave, onClose }) {
  const [min, setMin] = useState('60')
  const steps = bikeSteps(min)
  return (
    <Sheet title="Vélo aujourd’hui" onClose={onClose}>
      <label className="field-label" htmlFor="bike-min">Combien de temps ?</label>
      <div className="inline" style={{ marginBottom: 18 }}>
        <input id="bike-min" className="input" type="text" inputMode="numeric" autoComplete="off" value={min}
          onChange={e => setMin(e.target.value.replace(/[^0-9]/g, ''))} autoFocus
          style={{ width: 130, minHeight: 56, fontSize: 28, fontWeight: 700, textAlign: 'right' }} />
        <span className="muted" style={{ fontWeight: 600 }}>minutes</span>
      </div>

      <div className="result-box">
        <span>Équivaut à</span>
        <b>{fmt(steps)} <span>pas</span></b>
      </div>
      <p className="muted small" style={{ margin: '8px 0 16px' }}>
        Pour un Vélib’ à allure tranquille (90 à 130 bpm). Ajouté directement à tes pas du jour.
        {current > 0 && <> Déjà ajouté aujourd’hui : {fmt(current)} pas.</>}
      </p>

      <div className="btn-stack">
        <PrimaryButton disabled={!(steps > 0)} onClick={() => { onSave(habit, current + steps); onClose() }}>Ajouter</PrimaryButton>
        {current > 0 && <GhostButton danger onClick={() => { onSave(habit, 0); onClose() }}>Retirer le vélo du jour</GhostButton>}
      </div>
    </Sheet>
  )
}

export const BikeIcon = ({ size = 22 }) => <Icon name="bike" size={size} />
