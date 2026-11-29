import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getAllProfiles, getVisibleHabits, getLogsRange } from '../lib/queries'
import { norm } from '../lib/scoring'

// « Alice et Thomas ont fait leur muscu. À ton tour. » : qui a déjà fait une habitude partagée aujourd'hui.
export default function FriendsStrip({ today, myDone }) {
  const { session } = useAuth()
  const [state, setState] = useState(null)

  useEffect(() => {
    let off = false
    Promise.all([getAllProfiles(), getVisibleHabits(), getLogsRange(today, today)]).then(([p, h, l]) => {
      if (off || p.error || h.error || l.error) return
      const me = session.user.id
      const shared = (h.data || []).filter(x => x.visibility === 'group' && x.kind === 'check' && !x.archived)
      const byHabit = new Map(shared.map(x => [x.id, x]))
      // habitude -> amis qui l'ont faite aujourd'hui
      const done = new Map()
      for (const log of l.data || []) {
        const hab = byHabit.get(log.habit_id)
        if (!hab || log.user_id === me || !(Number(log.value) > 0)) continue
        const k = norm(hab.name)
        if (!done.has(k)) done.set(k, { name: hab.name, users: new Set() })
        done.get(k).users.add(log.user_id)
      }
      const best = [...done.values()].sort((a, b) => b.users.size - a.users.size)[0]
      if (!best) { setState({ none: true }); return }
      const people = (p.data || []).filter(x => best.users.has(x.id))
      setState({ habit: best.name, people })
    })
    return () => { off = true }
  }, [today, session.user.id])

  if (!state || state.none || !state.people?.length) return null
  const names = state.people.map(p => p.username)
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`
  const mine = myDone(state.habit)

  return (
    <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px' }}>
      <div style={{ display: 'flex' }} aria-hidden="true">
        {state.people.slice(0, 3).map((p, i) => (
          <span key={p.id} className="avatar" style={{ width: 34, height: 34, fontSize: 17, marginLeft: i ? -9 : 0, border: '2px solid var(--card)' }}>{p.emoji}</span>
        ))}
      </div>
      <div style={{ flex: 1, fontSize: 13.5, lineHeight: 1.4 }} className="muted">
        <b style={{ color: 'var(--text)' }}>{list}</b> {names.length > 1 ? 'ont' : 'a'} fait {names.length > 1 ? 'leur' : 'sa'} {state.habit.toLowerCase()}.{mine ? '' : ' À ton tour.'}
      </div>
    </div>
  )
}
