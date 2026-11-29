import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { getAllProfiles, getVisibleHabits, getLogsRange } from '../lib/queries'
import { lastDayOfMonth, MONTHS_SHORT, pad } from '../lib/dates'
import { norm, fmt } from '../lib/scoring'
import { Chip, ChipRow, Heading, Segmented } from '../components/Ui'
import PlayerModal from '../components/PlayerModal'
import ChallengesPanel from '../components/ChallengesPanel'

export default function GroupPage() {
  const { session } = useAuth()
  const { startDate } = useData()
  const thisYear = new Date().getFullYear()
  const firstYear = Math.min(Number(startDate.slice(0, 4)), thisYear)
  const years = Array.from({ length: thisYear - firstYear + 1 }, (_, i) => thisYear - i)

  const [tab, setTab] = useState('rank')
  const [year, setYear] = useState(thisYear)
  const [month, setMonth] = useState(0) // 0 = toute l'année
  const [habitKey, setHabitKey] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [habits, setHabits] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  // Habitudes partagées (la base ne renvoie que les miennes + celles du groupe)
  useEffect(() => {
    Promise.all([getAllProfiles(), getVisibleHabits()]).then(([p, h]) => {
      if (p.error || h.error) setError('Impossible de charger le groupe.')
      setProfiles(p.data || [])
      setHabits((h.data || []).filter(x => x.visibility === 'group' && !x.archived))
    })
  }, [])

  const names = useMemo(() => {
    const m = new Map()
    for (const h of habits) {
      const k = norm(h.name)
      if (!m.has(k)) m.set(k, { key: k, name: h.name, emoji: h.emoji, kind: h.kind, unit: h.kind === 'duration' ? 'min' : h.kind === 'count' ? h.unit : 'séances' })
    }
    return [...m.values()]
  }, [habits])

  useEffect(() => {
    if (!habitKey && names.length) setHabitKey(names[0].key)
  }, [names, habitKey])

  const from = month ? `${year}-${pad(month)}-01` : `${year}-01-01`
  const to = month ? lastDayOfMonth(year, month) : `${year}-12-31`

  useEffect(() => {
    setLoading(true)
    getLogsRange(from, to).then(({ data, error }) => {
      if (error) setError('Impossible de charger le classement.')
      setLogs(data || [])
      setLoading(false)
    })
  }, [from, to])

  const rows = useMemo(() => {
    const ids = new Set(habits.filter(h => norm(h.name) === habitKey).map(h => h.id))
    const sums = new Map()
    for (const l of logs) if (ids.has(l.habit_id)) sums.set(l.user_id, (sums.get(l.user_id) || 0) + Number(l.value) + Number(l.extra_value || 0))
    return profiles
      .map(p => ({ ...p, total: sums.get(p.id) || 0 }))
      .filter(p => p.total > 0 || habits.some(h => h.user_id === p.id && norm(h.name) === habitKey))
      .sort((a, b) => b.total - a.total)
  }, [profiles, habits, logs, habitKey])

  const current = names.find(n => n.key === habitKey)

  return (
    <div className="page">
      <Heading help={<>Tout le monde est dans le même groupe. Tu vois uniquement les habitudes que tes amis ont passées en <b>Groupe</b>. Touche un joueur pour voir sa fiche. Pour apparaître ici, passe une de tes habitudes en Groupe.</>}>Les potes</Heading>

      <Segmented options={[['rank', 'Classement'], ['challenges', 'Défis']]} value={tab} onChange={setTab} />

      {error && <div className="err">{error}</div>}

      {tab === 'challenges' ? <ChallengesPanel habits={habits} /> : (
        <>
          <ChipRow>
            {names.map(n => <Chip key={n.key} active={habitKey === n.key} onClick={() => setHabitKey(n.key)}>{n.emoji} {n.name}</Chip>)}
          </ChipRow>
          {years.length > 1 && (
            <ChipRow>
              {years.map(y => <Chip key={y} active={year === y} onClick={() => setYear(y)}>{y}</Chip>)}
            </ChipRow>
          )}
          <ChipRow>
            <Chip active={month === 0} onClick={() => setMonth(0)}>{years.length > 1 ? 'Toute l’année' : `Année ${year}`}</Chip>
            {MONTHS_SHORT.map((m, i) => <Chip key={m} active={month === i + 1} onClick={() => setMonth(i + 1)}>{m}</Chip>)}
          </ChipRow>

          {names.length === 0 ? (
            <div className="card"><div className="empty">Aucune habitude partagée pour l’instant.</div></div>
          ) : (
            <div className="card tight">
              {loading && <div className="empty">Chargement…</div>}
              {!loading && rows.length === 0 && <div className="empty">Aucune donnée sur cette période</div>}
              {!loading && rows.map((u, i) => (
                <button type="button" key={u.id} className={`rank${u.id === session.user.id ? ' me' : ''}`} onClick={() => setSelected(u)}>
                  <div className="pos">{i + 1}</div>
                  <div className="avatar" aria-hidden="true">{u.emoji}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{u.id === session.user.id ? 'Toi' : u.username}</div>
                    <div className="meter"><i style={{ width: `${Math.round((u.total / (rows[0].total || 1)) * 100)}%` }} /></div>
                  </div>
                  <div className="val">
                    <b>{fmt(u.total)}</b>
                    <span className="muted" style={{ fontSize: 12 }}>{current?.unit}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {selected && <PlayerModal user={selected} habits={habits} onClose={() => setSelected(null)} />}
    </div>
  )
}
