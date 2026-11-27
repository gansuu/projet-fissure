import { useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { todayKey, addDays, mondayOf, formatDay, weekDays, fromKey, DAYS_SHORT } from '../lib/dates'
import {
  prepareHabits, weekScore, activityStreak, habitStreak, dayVal, dayActivity, weekSum, targetOf, unitLabel, fmt, pct,
} from '../lib/scoring'
import { Bar, ErrorBanner, PrimaryButton, HelpButton, HelpBubble, SectionTitle } from '../components/Ui'
import Icon from '../components/Icon'

function stepFor(h) {
  const t = Number(h.target_value) || 1
  if (h.kind === 'duration') return t >= 60 ? 15 : 5
  if (t >= 5000) return 1000
  if (t >= 500) return 100
  if (t >= 50) return 10
  return 1
}

function HabitRow({ h, day, today, idx, setDayValue }) {
  const [draft, setDraft] = useState(null)
  const isDayHabit = h.target_period === 'day'
  const v = dayVal(h, idx, day)
  const wsum = weekSum(h, idx, mondayOf(day))
  const target = targetOf(h)
  const progress = isDayHabit ? v : wsum
  const ratio = target ? Math.min(1, progress / target) : 0
  const done = ratio >= 1
  const streak = habitStreak(h, idx, today)
  const unit = unitLabel(h)

  let sub
  if (h.kind === 'check') {
    sub = isDayHabit ? (v ? 'Fait' : 'À faire') : `${fmt(wsum)} sur ${fmt(target)} cette semaine`
  } else if (isDayHabit) {
    sub = `${fmt(v)} sur ${fmt(target)} ${unit}`
  } else {
    sub = `${fmt(wsum)} sur ${fmt(target)} ${unit} cette semaine`
  }

  function commit() {
    if (draft === null) return
    setDayValue(h, day, Math.max(0, Number(draft) || 0))
    setDraft(null)
  }

  return (
    <div className="habit">
      <div className={`habit-main${h.kind === 'check' ? '' : ' has-stepper'}`}>
        <div className="tile" aria-hidden="true">{h.emoji || '🎯'}</div>
        <div className="habit-text">
          <div className="habit-name">
            <span>{h.name}</span>
            {h.visibility !== 'group' && <span className="muted" title="Privée" aria-label="Privée" style={{ display: 'grid' }}><Icon name="lock" size={13} /></span>}
          </div>
          <div className={`habit-sub${done ? ' done' : ''}`}>
            {sub}
            {streak >= 2 && <> · <span style={{ color: 'var(--accent2)', fontWeight: 600 }}>{streak}{isDayHabit ? ' j' : ' sem.'} de suite</span></>}
          </div>
        </div>

        {h.kind === 'check' ? (
          <button type="button" className="check" aria-pressed={v > 0} aria-label={`${h.name} : ${v > 0 ? 'fait' : 'à faire'}`}
            onClick={() => setDayValue(h, day, v > 0 ? 0 : 1)}>
            <Icon name="check" size={24} strokeWidth={3} />
          </button>
        ) : (
          <div className="stepper">
            <button type="button" aria-label="Retirer" onClick={() => setDayValue(h, day, Math.max(0, v - stepFor(h)))}><Icon name="minus" size={18} /></button>
            <input type="number" inputMode="decimal" value={draft ?? (v || '')} placeholder="0" aria-label={`${h.name}, valeur du jour`}
              onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => e.key === 'Enter' && e.target.blur()} />
            <button type="button" className="plus" aria-label="Ajouter" onClick={() => setDayValue(h, day, v + stepFor(h))}><Icon name="plus" size={18} /></button>
          </div>
        )}
      </div>
      {target > 0 && h.kind !== 'check' && <Bar ratio={ratio} height={6} />}
    </div>
  )
}

export default function TodayPage({ go }) {
  const { profile } = useAuth()
  const { habits, logs, idx, loading, error, setError, setDayValue } = useData()
  const today = todayKey()
  const [day, setDay] = useState(today)
  const [scoreHelp, setScoreHelp] = useState(false)

  const active = habits.filter(h => !h.archived)
  const prepared = useMemo(() => prepareHabits(habits, idx), [habits, idx])
  const mon = mondayOf(day)
  const days = weekDays(day)
  const score = weekScore(prepared, idx, mon, today)
  const streak = useMemo(() => activityStreak(logs, today), [logs, today])
  const isToday = day === today
  const thisMon = mondayOf(today)

  const weekLabel = mon === thisMon ? 'Cette semaine'
    : `Semaine du ${formatDay(mon, { day: 'numeric', month: 'long' })}`

  return (
    <div className="page">
      <div className="hello">
        <div className="avatar" aria-hidden="true">{profile?.emoji || '💪'}</div>
        <div className="who">
          <small>{formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}</small>
          <h1>Salut {profile?.username || ''}</h1>
        </div>
        <span className={`pill${streak > 0 ? ' flame' : ''}`} title="Jours d’affilée avec une activité">
          <Icon name="flame" size={15} />{streak} jour{streak > 1 ? 's' : ''}
        </span>
      </div>

      <section className="week" aria-label="Ma semaine">
        <div className="week-head">
          <button type="button" className="icon-btn" aria-label="Semaine précédente" onClick={() => setDay(addDays(day, -7))}><Icon name="left" size={18} /></button>
          <div className="label" style={{ textAlign: 'center' }}>
            {weekLabel} <span className="score">{pct(score)}</span>
            <span style={{ verticalAlign: 'middle', marginLeft: 6, display: 'inline-block' }}>
              <HelpButton open={scoreHelp} onClick={() => setScoreHelp(o => !o)} />
            </span>
          </div>
          <button type="button" className="icon-btn" aria-label="Semaine suivante" disabled={mon >= thisMon}
            style={{ opacity: mon >= thisMon ? .35 : 1 }} onClick={() => setDay(addDays(day, 7) > today ? today : addDays(day, 7))}><Icon name="right" size={18} /></button>
        </div>
        {scoreHelp && <HelpBubble>Part de tes objectifs atteints sur la semaine : 100 % veut dire que tout est rempli. Touche un jour pour le remplir ou le corriger. Les courbes sont dans « Progrès ».</HelpBubble>}
        <div className="week-days">
          {days.map((k, i) => {
            const future = k > today
            const a = future ? null : dayActivity(prepared, idx, k)
            const fill = a == null ? 0 : Math.round(a * 100)
            return (
              <button key={k} type="button" className={`day${k === today ? ' today' : ''}${future ? ' future' : ''}`}
                aria-pressed={k === day} disabled={future} aria-label={formatDay(k, { weekday: 'long', day: 'numeric', month: 'long' })}
                onClick={() => setDay(k)}>
                {fill > 0 && <span className={`fill${fill >= 100 ? ' full' : ''}`} style={{ '--fill': `${fill}%`, '--i': i }} />}
                <small>{DAYS_SHORT[i]}</small>
                <strong>{fromKey(k).getDate()}</strong>
              </button>
            )
          })}
        </div>
      </section>

      <ErrorBanner message={error} onClose={() => setError('')} />

      <SectionTitle help={<>Coche ou saisis ta journée. Le cadenas indique une habitude que toi seul(e) vois. Pour un autre jour, touche-le dans la semaine ci-dessus.</>}>
        {isToday ? 'Aujourd’hui' : formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}
      </SectionTitle>

      <div className="card tight">
        {loading && <div className="empty">Chargement…</div>}
        {!loading && active.length === 0 && (
          <div className="empty">
            Aucune habitude pour l’instant.
            <div style={{ marginTop: 14 }}><PrimaryButton onClick={() => go('habits')}>Créer ma première habitude</PrimaryButton></div>
          </div>
        )}
        {active.map(h => <HabitRow key={h.id} h={h} day={day} today={today} idx={idx} setDayValue={setDayValue} />)}
      </div>
    </div>
  )
}
