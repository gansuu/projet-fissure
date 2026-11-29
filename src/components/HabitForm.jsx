import { useState } from 'react'
import { Sheet, PrimaryButton, GhostButton, Chip, ChipRow, Field, ToggleRow, Segmented } from './Ui'
import { TEMPLATES, EMOJI_CHOICES } from '../lib/templates'

const KINDS = [
  { key: 'check', label: 'Fait' },
  { key: 'count', label: 'Quantité' },
  { key: 'duration', label: 'Durée' },
]
const UNITS = ['pas', 'verres', 'pages', 'km']
const COUNT_PRESETS = { pas: [5000, 8000, 10000, 15000], verres: [4, 6, 8, 10], pages: [10, 20, 30], km: [3, 5, 10] }
const COUNT_DEFAULT = [1, 2, 3, 5, 10]
const DURATION_PRESETS = { day: [15, 30, 45, 60, 90], week: [60, 120, 180, 300] }
const fmtN = n => Number(n).toLocaleString('fr-FR')

export default function HabitForm({ habit, defaultVisibility = 'private', onSave, onClose, onArchive, onDelete }) {
  const editing = !!habit
  const [name, setName] = useState(habit?.name || '')
  const [emoji, setEmoji] = useState(habit?.emoji || '🎯')
  const [kind, setKind] = useState(habit?.kind || 'check')
  const [unit, setUnit] = useState(habit?.kind === 'count' ? habit.unit || '' : 'pas')
  const [period, setPeriod] = useState(habit?.target_period || 'week')
  const [target, setTarget] = useState(habit ? String(habit.target_value ?? '') : '3')
  const [shared, setShared] = useState((habit?.visibility || defaultVisibility) === 'group')
  const [muscles, setMuscles] = useState(!!habit?.track_muscles)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function applyTemplate(t) {
    setName(t.name); setEmoji(t.emoji); setKind(t.kind); setUnit(t.unit || 'pas'); setMuscles(!!t.track_muscles)
    setPeriod(t.target_period); setTarget(String(t.target_value))
  }

  // Changer de type propose directement des valeurs cohérentes
  function chooseKind(k) {
    if (k === kind) return
    setKind(k)
    if (k === 'check') { setPeriod('week'); setTarget('3') }
    if (k === 'count') { setPeriod('day'); setUnit('pas'); setTarget('10000') }
    if (k === 'duration') { setPeriod('day'); setTarget('30') }
  }

  async function submit() {
    setError('')
    if (!name.trim()) { setError('Donne un nom à ton habitude'); return }
    let target_value
    if (kind === 'check') {
      target_value = period === 'day' ? 1 : Math.min(7, Math.max(1, Math.round(Number(target) || 1)))
    } else {
      target_value = Number(target)
      if (!(target_value > 0)) { setError('Choisis un objectif supérieur à 0'); return }
    }
    setSaving(true)
    const ok = await onSave({
      ...(editing ? { id: habit.id } : {}),
      name: name.trim(),
      emoji: emoji.trim() || '🎯',
      kind,
      unit: kind === 'count' ? unit.trim() : kind === 'duration' ? 'min' : null,
      target_value,
      target_period: period,
      visibility: shared ? 'group' : 'private',
      track_muscles: kind === 'check' && muscles,
    })
    setSaving(false)
    if (ok) onClose()
    else setError("Impossible d'enregistrer, réessaie.")
  }

  const presets = kind === 'count' ? (COUNT_PRESETS[unit] || COUNT_DEFAULT) : DURATION_PRESETS[period]

  return (
    <Sheet title={editing ? 'Modifier l’habitude' : 'Nouvelle habitude'} onClose={onClose}>
      {!editing && (
        <Field label="Partir d’un modèle">
          <ChipRow>
            {TEMPLATES.map(t => <Chip key={t.name} onClick={() => applyTemplate(t)}>{t.emoji} {t.name}</Chip>)}
          </ChipRow>
        </Field>
      )}

      <Field label="Nom">
        <div className="inline">
          <div className="tile" style={{ width: 48, height: 48, fontSize: 24 }} aria-hidden="true">{emoji}</div>
          <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="ex : Muscu" aria-label="Nom de l’habitude" />
        </div>
        <ChipRow style={{ marginTop: 10, paddingBottom: 0 }}>
          {EMOJI_CHOICES.map(e => <Chip key={e} square active={emoji === e} onClick={() => setEmoji(e)}>{e}</Chip>)}
        </ChipRow>
      </Field>

      <Field label="Type"
        help={<><b>Fait</b> : tu coches (ex. muscu). <b>Quantité</b> : un nombre (ex. pas, verres d’eau). <b>Durée</b> : des minutes (ex. lecture).</>}>
        <Segmented options={KINDS.map(k => [k.key, k.label])} value={kind} onChange={chooseKind} />
      </Field>

      <Field label="Objectif"
        help={<><b>Par jour</b> : à atteindre chaque jour. <b>Par semaine</b> : total à atteindre du lundi au dimanche. Ton score se calcule à partir de ces objectifs.</>}>
        <Segmented options={[['day', 'Par jour'], ['week', 'Par semaine']]} value={period} onChange={setPeriod} />

        {kind === 'check' && period === 'week' && (
          <div className="nums">
            {[1, 2, 3, 4, 5, 6, 7].map(n => (
              <Chip key={n} active={Number(target) === n} onClick={() => setTarget(String(n))}>{n}×</Chip>
            ))}
          </div>
        )}

        {kind === 'count' && (
          <ChipRow>
            {UNITS.map(u => <Chip key={u} active={unit === u} onClick={() => { setUnit(u); setTarget(String((COUNT_PRESETS[u] || COUNT_DEFAULT)[1] ?? 1)) }}>{u}</Chip>)}
          </ChipRow>
        )}

        {kind !== 'check' && (
          <>
            <ChipRow>
              {presets.map(v => <Chip key={v} active={Number(target) === v} onClick={() => setTarget(String(v))}>{fmtN(v)}{kind === 'duration' ? ' min' : ''}</Chip>)}
            </ChipRow>
            <div className="inline">
              <input className="input" type="number" inputMode="decimal" value={target} onChange={e => setTarget(e.target.value)} aria-label="Objectif" style={{ flex: 1 }} />
              {kind === 'count'
                ? <input className="input" value={unit} onChange={e => setUnit(e.target.value)} placeholder="unité" aria-label="Unité" style={{ flex: 1 }} />
                : <div className="muted" style={{ flex: 1 }}>minutes</div>}
            </div>
          </>
        )}
      </Field>

      {kind === 'check' && (
        <div className="card tight">
          <ToggleRow icon="dumbbell" label="Choisir les muscles après « Fait »"
            help={<>Quand tu coches cette habitude, une fenêtre te demande quels muscles tu as travaillés (pecs, dos, jambes…). Pratique pour la muscu.</>}
            on={muscles} onChange={setMuscles} />
        </div>
      )}

      <div className="card tight">
        <ToggleRow
          icon={shared ? 'users' : 'lock'}
          label={shared ? 'Visible par le groupe' : 'Privée'}
          help={<><b>Privée</b> : toi seul(e) vois cette habitude. <b>Groupe</b> : tes amis voient ta progression dessus (classement, fiche joueur, défis).</>}
          on={shared} onChange={setShared} />
      </div>

      {error && <div className="err" role="alert">{error}</div>}

      <div className="btn-stack">
        <PrimaryButton onClick={submit} disabled={saving}>{saving ? '…' : editing ? 'Enregistrer' : 'Créer l’habitude'}</PrimaryButton>
        {editing && (
          <>
            <GhostButton onClick={() => { onArchive(habit); onClose() }}>{habit.archived ? 'Réactiver' : 'Archiver'}</GhostButton>
            <GhostButton danger onClick={() => {
              if (window.confirm('Supprimer définitivement cette habitude et tout son historique ?')) { onDelete(habit); onClose() }
            }}>
              Supprimer
            </GhostButton>
          </>
        )}
      </div>
    </Sheet>
  )
}
