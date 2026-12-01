import { useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { todayKey, addDays, mondayOf, formatDay, weekDays, fromKey, DAYS_SHORT } from '../lib/dates'
import {
  prepareHabits, weekScore, activityStreak, dayVal, dayActivity, weekSum, targetOf, unitLabel, fmt, pct, extraVal, norm,
} from '../lib/scoring'
import { ErrorBanner, PrimaryButton, HelpButton, HelpBubble, SectionTitle } from '../components/Ui'
import { MuscleSheet, BikeSheet } from '../components/DaySheets'
import FriendsStrip from '../components/FriendsStrip'
import Icon from '../components/Icon'

const isSteps = h => h.kind === 'count' && norm(h.unit) === 'pas'

function HabitTile({ h, day, idx, extraIdx, logs, setDayValue, patchDay, onMuscles, onBike }) {
  const [draft, setDraft] = useState(null)
  const isDayHabit = h.target_period === 'day'
  const total = dayVal(h, idx, day)
  const extra = extraVal(h, extraIdx, day)
  const wsum = weekSum(h, idx, mondayOf(day))
  const target = targetOf(h)
  const progress = isDayHabit ? total : wsum
  const ratio = target ? Math.min(1, progress / target) : 0
  const unit = unitLabel(h)
  const log = logs.find(l => l.habit_id === h.id && l.date === day)
  const lock = h.visibility !== 'group'

  const Top = ({ right }) => (
    <div className="tile-top">
      <span className="emo" aria-hidden="true">{h.emoji || '🎯'}</span>
      <span>{right}</span>
    </div>
  )
  const Name = () => (
    <div className="tile-name">
      <span>{h.name}</span>
      {lock && <span className="muted" title="Privée" aria-label="Privée" style={{ display: 'grid' }}><Icon name="lock" size={13} /></span>}
    </div>
  )

  // ── Habitude à cocher ──
  if (h.kind === 'check') {
    const done = total > 0
    const weekInfo = isDayHabit ? '' : `${fmt(wsum)} sur ${fmt(target)}`
    const muscles = log?.muscles || []
    return (
      <div className={`tile-card${done ? ' done' : ''}`}>
        <Top right={weekInfo} />
        <Name />
        {done && h.track_muscles
          ? <button type="button" className="tile-sub" style={{ textAlign: 'left', textDecoration: 'underline', textUnderlineOffset: 3 }}
              onClick={() => onMuscles(h, day, muscles)}>{muscles.length ? muscles.join(', ') : 'Choisir les muscles'}</button>
          : <div className="tile-sub">{done ? 'Fait' : isDayHabit ? 'À faire' : ''}</div>}
        {done ? (
          <button type="button" className="tile-done-btn" aria-pressed="true" aria-label={`${h.name} : fait, toucher pour annuler`}
            onClick={() => setDayValue(h, day, 0)}>
            <Icon name="check" size={18} strokeWidth={3} />Fait
          </button>
        ) : (
          <button type="button" className="tile-todo-btn" aria-pressed="false" aria-label={`${h.name} : marquer comme fait`}
            onClick={() => { setDayValue(h, day, 1); if (h.track_muscles) onMuscles(h, day, []) }}>
            Fait
          </button>
        )}
      </div>
    )
  }

  // ── Quantité ou durée : une case où l'on tape son chiffre ──
  const commit = () => {
    if (draft === null) return
    const typed = Math.max(0, Number(String(draft).replace(/\s/g, '').replace(',', '.')) || 0)
    // Le champ affiche le total du jour (pas réels + vélo) : on garde la part vélo, sauf si le total tapé est plus petit.
    if (extra > 0) patchDay(h, day, { value: Math.max(0, typed - extra), extra_value: Math.min(extra, typed) })
    else setDayValue(h, day, typed)
    setDraft(null)
  }
  const sub = isDayHabit ? `sur ${fmt(target)} ${unit}` : `${fmt(wsum)} sur ${fmt(target)} ${unit} cette sem.`
  return (
    <div className="tile-card">
      <Top right={target ? sub : ''} />
      <label htmlFor={`v-${h.id}`} className="tile-name" style={{ cursor: 'text' }}>
        <span>{h.name}</span>
        {lock && <span className="muted" title="Privée" aria-label="Privée" style={{ display: 'grid' }}><Icon name="lock" size={13} /></span>}
      </label>
      {target > 0 && <div className="tile-bar"><i style={{ width: `${Math.round(ratio * 100)}%` }} /></div>}
      <div className="num-row">
        <input id={`v-${h.id}`} className="num-input" type="text" inputMode="decimal" autoComplete="off"
          value={draft ?? (total ? String(Math.round(total)) : '')} placeholder={unit}
          aria-label={`${h.name}, ${unit} du jour`}
          onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => e.key === 'Enter' && e.target.blur()} />
        {isSteps(h) && (
          <button type="button" className="bike-btn" aria-label="Ajouter une sortie à vélo, convertie en pas" onClick={() => onBike(h, day, extra)}>
            <Icon name="bike" size={22} />
          </button>
        )}
      </div>
      <div className="extra-note">{extra > 0 ? `dont ${fmt(extra)} grâce au vélo` : ''}</div>
    </div>
  )
}

export default function TodayPage({ go }) {
  const { profile } = useAuth()
  const { habits, logs, idx, extraIdx, loading, error, setError, setDayValue, patchDay } = useData()
  const today = todayKey()
  const [day, setDay] = useState(today)
  const [scoreHelp, setScoreHelp] = useState(false)
  const [muscleFor, setMuscleFor] = useState(null) // { habit, day, initial }
  const [bikeFor, setBikeFor] = useState(null) // { habit, day, current }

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

  // Ai-je déjà fait cette habitude aujourd'hui ? (pour la phrase « à ton tour »)
  const myDone = name => active.some(h => norm(h.name) === norm(name) && dayVal(h, idx, today) > 0)

  return (
    <div className="page">
      <div className="hello">
        <div className="avatar" aria-hidden="true">{profile?.emoji || '💪'}</div>
        <div className="who">
          <small>{formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}</small>
          <h1>Salut {profile?.username || ''}</h1>
        </div>
        <span className={`pill${streak > 0 ? ' flame' : ''}`} title="Jours de suite avec une activité (un jour de repos par semaine est pardonné)">
          <Icon name="flame" size={15} />{streak} jour{streak > 1 ? 's' : ''}
        </span>
      </div>

      <FriendsStrip today={today} myDone={myDone} />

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

      <SectionTitle help={<>Touche <b>Fait</b> pour une habitude à cocher, ou tape ton chiffre dans la case. Le petit vélo convertit une sortie en pas équivalents. Le cadenas indique une habitude que toi seul(e) vois.</>}>
        {isToday ? 'Aujourd’hui' : formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}
      </SectionTitle>

      {loading && <div className="card"><div className="empty">Chargement…</div></div>}
      {!loading && active.length === 0 && (
        <div className="card">
          <div className="empty">
            Aucune habitude pour l’instant.
            <div style={{ marginTop: 14 }}><PrimaryButton onClick={() => go('habits')}>Créer ma première habitude</PrimaryButton></div>
          </div>
        </div>
      )}
      <div className="tiles">
        {active.map(h => (
          <HabitTile key={h.id + day} h={h} day={day} idx={idx} extraIdx={extraIdx} logs={logs} setDayValue={setDayValue} patchDay={patchDay}
            onMuscles={(habit, d, initial) => setMuscleFor({ habit, day: d, initial })}
            onBike={(habit, d, current) => setBikeFor({ habit, day: d, current })} />
        ))}
      </div>

      {muscleFor && (
        <MuscleSheet habit={muscleFor.habit} initial={muscleFor.initial}
          onSave={(habit, muscles) => patchDay(habit, muscleFor.day, { muscles })}
          onClose={() => setMuscleFor(null)} />
      )}
      {bikeFor && (
        <BikeSheet habit={bikeFor.habit} current={bikeFor.current}
          onSave={(habit, extra) => patchDay(habit, bikeFor.day, { extra_value: extra })}
          onClose={() => setBikeFor(null)} />
      )}
    </div>
  )
}
