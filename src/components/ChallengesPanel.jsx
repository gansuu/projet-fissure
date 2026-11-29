import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getChallenges, createChallenge, deleteChallenge, getChallengeLogs, getAllProfiles } from '../lib/queries'
import { todayKey, addDays, mondayOf, lastDayOfMonth, formatDay, daysLeftLabel } from '../lib/dates'
import { norm, fmt } from '../lib/scoring'
import { Bar, Sheet, PrimaryButton, Chip, ChipRow, Field, Segmented } from './Ui'
import Icon from './Icon'

function ChallengeForm({ names, onSave, onClose }) {
  const today = todayKey()
  const [habitName, setHabitName] = useState(names[0]?.key || '')
  const [target, setTarget] = useState('4')
  const [preset, setPreset] = useState('week')
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(addDays(today, 7))
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function range() {
    if (preset === 'week') { const m = mondayOf(today); return [m, addDays(m, 6)] }
    if (preset === 'month') { const [y, mo] = today.split('-').map(Number); return [`${y}-${String(mo).padStart(2, '0')}-01`, lastDayOfMonth(y, mo)] }
    return [from, to]
  }

  async function submit() {
    setError('')
    const t = Number(target)
    const [s, e] = range()
    if (!habitName) { setError('Choisis une habitude partagée'); return }
    if (!(t > 0)) { setError('Indique un objectif supérieur à 0'); return }
    if (e < s) { setError('La date de fin doit être après le début'); return }
    const info = names.find(n => n.key === habitName)
    setSaving(true)
    const ok = await onSave({
      title: title.trim() || `${fmt(t)} ${info?.unit || ''} ${info?.name || ''}`.replace(/\s+/g, ' ').trim() + ' pour le groupe',
      emoji: info?.emoji || '🎯',
      habit_name: habitName,
      target: t,
      start_date: s,
      end_date: e,
    })
    setSaving(false)
    if (ok) onClose(); else setError('Impossible de créer le défi')
  }

  return (
    <Sheet title="Nouveau défi" onClose={onClose}>
      {names.length === 0 ? (
        <div className="muted">Partage d’abord une habitude avec le groupe pour lancer un défi dessus.</div>
      ) : (
        <>
          <Field label="Habitude" help={<>Seules les habitudes passées en Groupe comptent dans un défi.</>}>
            <ChipRow>
              {names.map(n => <Chip key={n.key} active={habitName === n.key} onClick={() => setHabitName(n.key)}>{n.emoji} {n.name}</Chip>)}
            </ChipRow>
          </Field>
          <Field label="Objectif du groupe" help={<>Le total à atteindre par tous les membres réunis, sur la période choisie.</>}>
            <input className="input" type="number" inputMode="decimal" value={target} onChange={e => setTarget(e.target.value)} />
          </Field>
          <Field label="Période">
            <Segmented options={[['week', 'Cette semaine'], ['month', 'Ce mois'], ['custom', 'Dates']]} value={preset} onChange={setPreset} />
            {preset === 'custom' && (
              <div className="inline">
                <input className="input" type="date" value={from} onChange={e => setFrom(e.target.value)} />
                <input className="input" type="date" value={to} onChange={e => setTo(e.target.value)} />
              </div>
            )}
          </Field>
          <Field label="Titre (facultatif)">
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="ex : 4 séances cette semaine" />
          </Field>
          {error && <div className="err">{error}</div>}
          <PrimaryButton onClick={submit} disabled={saving}>{saving ? '…' : 'Lancer le défi'}</PrimaryButton>
        </>
      )}
    </Sheet>
  )
}

export default function ChallengesPanel({ habits }) {
  const { session } = useAuth()
  const userId = session.user.id
  const today = todayKey()
  const [challenges, setChallenges] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [logsById, setLogsById] = useState({})
  const [showForm, setShowForm] = useState(false)

  const groupHabits = useMemo(() => habits.filter(h => h.visibility === 'group'), [habits])
  const names = useMemo(() => {
    const m = new Map()
    for (const h of groupHabits) {
      const k = norm(h.name)
      if (!m.has(k)) m.set(k, { key: k, name: h.name, emoji: h.emoji, unit: h.kind === 'duration' ? 'min' : h.kind === 'count' ? h.unit : 'fois' })
    }
    return [...m.values()]
  }, [groupHabits])

  async function load() {
    const [{ data }, p] = await Promise.all([getChallenges(), getAllProfiles()])
    setProfiles(p.data || [])
    setChallenges(data || [])
    const entries = await Promise.all((data || []).map(async c => {
      const ids = groupHabits.filter(h => norm(h.name) === c.habit_name).map(h => h.id)
      const { data: logs } = await getChallengeLogs(ids, c.start_date, c.end_date)
      return [c.id, logs || []]
    }))
    setLogsById(Object.fromEntries(entries))
  }

  useEffect(() => { load() /* eslint-disable-next-line */ }, [groupHabits.length])

  async function save(c) {
    const { error } = await createChallenge(userId, c)
    if (error) return false
    load()
    return true
  }

  async function remove(c) {
    if (!window.confirm('Supprimer ce défi ?')) return
    await deleteChallenge(c.id)
    setChallenges(prev => prev.filter(x => x.id !== c.id))
  }

  return (
    <div>
      <PrimaryButton onClick={() => setShowForm(true)}><Icon name="plus" size={20} strokeWidth={2.5} />Lancer un défi</PrimaryButton>
      <div style={{ height: 14 }} />

      {challenges === null && <div className="empty">Chargement…</div>}
      {challenges?.length === 0 && <div className="card"><div className="empty">Aucun défi pour l’instant.</div></div>}

      {challenges?.map(c => {
        const logs = logsById[c.id] || []
        const total = logs.reduce((s, l) => s + Number(l.value) + Number(l.extra_value || 0), 0)
        const ratio = Math.min(1, total / Number(c.target))
        const reached = total >= Number(c.target)
        const upcoming = today < c.start_date
        const over = today > c.end_date
        const byUser = new Map()
        for (const l of logs) byUser.set(l.user_id, (byUser.get(l.user_id) || 0) + Number(l.value) + Number(l.extra_value || 0))
        const contributors = [...byUser.entries()].sort((a, b) => b[1] - a[1])
        const status = upcoming ? 'À venir' : over ? (reached ? 'Réussi' : 'Terminé') : daysLeftLabel(today, c.end_date)
        return (
          <div className="card" key={c.id}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div className="tile" aria-hidden="true">{c.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{c.title}</div>
                <div className="muted small">
                  Du {formatDay(c.start_date, { day: 'numeric', month: 'short' })} au {formatDay(c.end_date, { day: 'numeric', month: 'short' })}
                </div>
                <div className="small" style={{ fontWeight: 600, color: reached && over ? 'var(--accent)' : 'var(--text)' }}>{status}</div>
              </div>
              {c.created_by === userId && <button type="button" className="icon-btn" aria-label="Supprimer le défi" onClick={() => remove(c)}><Icon name="x" size={16} /></button>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
              <b style={{ color: reached ? 'var(--accent)' : 'var(--text)' }}>{fmt(total)} / {fmt(c.target)}</b>
              <span className="muted">{Math.round(ratio * 100)} %</span>
            </div>
            <Bar ratio={ratio} height={10} />
            {contributors.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {contributors.map(([uid, v]) => {
                  const p = profiles.find(x => x.id === uid)
                  return <span key={uid} className="pill">{p?.emoji} {p?.username} <b style={{ color: 'var(--text)' }}>{fmt(v)}</b></span>
                })}
              </div>
            )}
          </div>
        )
      })}

      {showForm && <ChallengeForm names={names} onSave={save} onClose={() => setShowForm(false)} />}
    </div>
  )
}
