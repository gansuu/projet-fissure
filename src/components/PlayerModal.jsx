import { useEffect, useMemo, useState } from 'react'
import { getUserLogs } from '../lib/queries'
import { todayKey, addDays, mondayOf } from '../lib/dates'
import {
  buildIndex, prepareHabits, buildSeries, weekScore, activityStreak, weekSum, dayVal, targetOf, unitLabel, fmt, pct,
} from '../lib/scoring'
import { Sheet, Bar, SectionTitle } from './Ui'
import LineChart from './LineChart'

// Fiche d'un joueur : uniquement ses habitudes visibles par le groupe
// (la base ne renvoie de toute façon rien d'autre : règles RLS).
export default function PlayerModal({ user, habits, onClose }) {
  const [logs, setLogs] = useState(null)
  const today = todayKey()
  const mon = mondayOf(today)

  const groupHabits = useMemo(
    () => habits.filter(h => h.user_id === user.id && h.visibility === 'group'),
    [habits, user.id],
  )
  const groupIds = useMemo(() => new Set(groupHabits.map(h => h.id)), [groupHabits])

  useEffect(() => {
    getUserLogs(user.id, addDays(mon, -7 * 11)).then(({ data }) => setLogs(data || []))
  }, [user.id, mon])

  const visibleLogs = useMemo(() => (logs || []).filter(l => groupIds.has(l.habit_id)), [logs, groupIds])
  const idx = useMemo(() => buildIndex(visibleLogs), [visibleLogs])
  const prepared = useMemo(() => prepareHabits(groupHabits, idx), [groupHabits, idx])
  const series = useMemo(() => buildSeries({ habits: prepared, idx, scale: 'week', today }), [prepared, idx, today])
  const score = weekScore(prepared, idx, mon, today)
  const streak = activityStreak(visibleLogs, today)

  return (
    <Sheet title={`${user.emoji} ${user.username}`} onClose={onClose}>
      <div className="muted" style={{ marginTop: -6, marginBottom: 6, fontSize: 14 }}>
        {streak > 0 ? `${streak} jour${streak > 1 ? 's' : ''} d’affilée. ` : ''}Score de la semaine : <b style={{ color: 'var(--text)' }}>{pct(score)}</b>
      </div>

      {groupHabits.length === 0 ? (
        <div className="card"><div className="empty">Aucune habitude partagée</div></div>
      ) : logs === null ? (
        <div className="empty">Chargement…</div>
      ) : (
        <>
          <SectionTitle>Cette semaine</SectionTitle>
          <div className="card">
            {prepared.map(h => {
              const t = targetOf(h)
              const v = h.target_period === 'day'
                ? Array.from({ length: 7 }, (_, i) => Math.min(dayVal(h, idx, addDays(mon, i)), t)).reduce((a, b) => a + b, 0)
                : weekSum(h, idx, mon)
              const total = h.target_period === 'day' ? t * 7 : t
              return (
                <div key={h.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 5 }}>
                    <span>{h.emoji} {h.name}</span>
                    <span className="muted">{fmt(v)} / {fmt(total)} {unitLabel(h)}</span>
                  </div>
                  <Bar ratio={v / (total || 1)} height={7} />
                </div>
              )
            })}
            {prepared.length === 0 && <div className="muted small">Aucun objectif</div>}
          </div>

          <SectionTitle>Progression sur 12 semaines</SectionTitle>
          <div className="card"><LineChart points={series} /></div>
        </>
      )}
    </Sheet>
  )
}
