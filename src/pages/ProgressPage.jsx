import { useMemo, useState } from 'react'
import { useData } from '../context/DataContext'
import { todayKey, addDays, mondayOf, formatDay } from '../lib/dates'
import {
  prepareHabits, buildSeries, weekScore, periodScore, dayVal, weekSum, targetOf, unitLabel, fmt, pct,
  activityStreak, bestStreak, muscleCounts, SCORE_GOAL,
} from '../lib/scoring'
import { SectionTitle, Chip, ChipRow, Bar, Heading, Segmented } from '../components/Ui'
import Icon from '../components/Icon'
import LineChart from '../components/LineChart'
import Heatmap from '../components/Heatmap'

const SCALES = [
  { key: 'day', label: 'Jour', now: 'Aujourd’hui', unit: ['jour', 'jours'] },
  { key: 'week', label: 'Semaine', now: 'Cette semaine', unit: ['semaine', 'semaines'] },
  { key: 'month', label: 'Mois', now: 'Ce mois-ci', unit: ['mois', 'mois'] },
  { key: 'year', label: 'Année', now: 'Cette année', unit: ['mois', 'mois'] },
]
const pc = v => `${Math.round(v * 100)} %`

export default function ProgressPage() {
  const { habits, logs, idx, startDate } = useData()
  const today = todayKey()
  const thisYear = Number(today.slice(0, 4))
  const firstYear = Math.min(Number(startDate.slice(0, 4)), thisYear)

  const [scale, setScale] = useState('week')
  const [habitId, setHabitId] = useState('all')
  const [year, setYear] = useState(thisYear)
  const [selDay, setSelDay] = useState(null)

  const prepared = useMemo(() => prepareHabits(habits, idx), [habits, idx])
  const used = useMemo(() => (habitId === 'all' ? prepared : prepared.filter(h => h.id === habitId)), [prepared, habitId])

  const series = useMemo(
    () => buildSeries({ habits: used, idx, scale, today, year }),
    [used, idx, scale, today, year],
  )
  const scaleInfo = SCALES.find(s => s.key === scale)
  const yearScore = periodScore(used, idx, `${year}-01-01`, `${year}-12-31`, today)

  // Phrase d'explication : d'où tu viens, où tu es, quel est l'objectif
  const pts = series.map((s, i) => ({ ...s, i })).filter(s => s.value != null)
  const first = pts[0]
  const last = pts[pts.length - 1]
  const before = pts.length > 1 ? pts[pts.length - 2] : null
  const headline = scale === 'year' ? yearScore : last?.value ?? null
  const spans = first && last ? last.i - first.i : 0
  let sentence = null
  if (first && last && spans > 0) {
    const diff = last.value - first.value
    const lead = diff >= 0.03 ? 'Tu progresses.' : diff <= -0.03 ? 'Ça baisse un peu.' : 'Tu es stable.'
    const unit = scaleInfo.unit[spans > 1 ? 1 : 0]
    sentence = (
      <><b>{lead}</b> <span>Il y a {spans} {unit}, tu étais à {pc(first.value)}.
        {' '}{last.value >= SCORE_GOAL ? `Objectif de ${pc(SCORE_GOAL)} atteint.` : `Objectif : ${pc(SCORE_GOAL)}.`}</span></>
    )
  }
  const streak = useMemo(() => activityStreak(logs, today), [logs, today])
  const record = useMemo(() => Math.max(bestStreak(logs, today), streak), [logs, today, streak])
  const monthScore = periodScore(prepared, idx, `${today.slice(0, 7)}-01`, today, today)
  const mus = useMemo(() => muscleCounts(logs, mondayOf(today), addDays(mondayOf(today), 6)), [logs, today])
  const musMax = Math.max(3, ...mus.map(m => m[1]))

  // Bilan hebdomadaire
  const mon = mondayOf(today)
  const cur = weekScore(prepared, idx, mon, today)
  const prev = weekScore(prepared, idx, addDays(mon, -7), today)
  const delta = cur != null && prev != null ? Math.round((cur - prev) * 100) : null
  const weekRows = prepared.map(h => {
    const t = targetOf(h)
    const v = h.target_period === 'day'
      ? Array.from({ length: 7 }, (_, i) => Math.min(dayVal(h, idx, addDays(mon, i)), t)).reduce((a, b) => a + b, 0)
      : weekSum(h, idx, mon)
    const total = h.target_period === 'day' ? t * 7 : t
    return { h, v, total, ratio: Math.min(1, v / (total || 1)) }
  })
  const best = [...weekRows].sort((a, b) => b.ratio - a.ratio)[0]
  const worst = [...weekRows].sort((a, b) => a.ratio - b.ratio)[0]

  const noHabits = prepared.length === 0

  return (
    <div className="page wide">
      <Heading help={<>La courbe montre la part de tes objectifs atteints (100 % = tout est rempli) : <b>Jour</b> sur 30 jours, <b>Semaine</b> sur 12 semaines, <b>Mois</b> sur 12 mois, <b>Année</b> mois par mois. Dans le calendrier, plus la case est colorée, plus la journée est remplie : touche une case pour le détail.</>}>Mes progrès</Heading>

      {noHabits ? (
        <div className="card"><div className="empty">Crée une habitude pour voir ta courbe.</div></div>
      ) : (
        <>
          <Segmented options={SCALES.map(s => [s.key, s.label])} value={scale} onChange={setScale} />
          <ChipRow>
            <Chip active={habitId === 'all'} onClick={() => setHabitId('all')}>Toutes</Chip>
            {prepared.map(h => <Chip key={h.id} active={habitId === h.id} onClick={() => setHabitId(h.id)}>{h.emoji} {h.name}</Chip>)}
          </ChipRow>

          <div className="grid-2">
            <div>
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div>
                    <div className="muted small" style={{ fontWeight: 600 }}>{scale === 'year' ? `Score ${year}` : `Score : ${scaleInfo.now.toLowerCase()}`}</div>
                    <div className="score-big">{headline == null ? '—' : Math.round(headline * 100)}{headline != null && <small>%</small>}</div>
                  </div>
                  {scale !== 'year' && before && (
                    <span className={`badge-prev${last.value > before.value ? ' up' : ''}`}>{pc(before.value)} avant</span>
                  )}
                  {scale === 'year' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button type="button" className="icon-btn" aria-label="Année précédente" disabled={year <= firstYear} style={{ opacity: year <= firstYear ? .35 : 1 }} onClick={() => setYear(y => y - 1)}><Icon name="left" size={16} /></button>
                      <b style={{ fontSize: 17 }}>{year}</b>
                      <button type="button" className="icon-btn" aria-label="Année suivante" disabled={year >= thisYear} style={{ opacity: year >= thisYear ? .35 : 1 }} onClick={() => setYear(y => y + 1)}><Icon name="right" size={16} /></button>
                    </div>
                  )}
                </div>
                {sentence && <div className="sentence">{sentence}</div>}
                <LineChart key={scale + habitId + year} points={series} goal={SCORE_GOAL} />
              </div>

              <div className="mini-stats" style={{ marginTop: 4 }}>
                <div><b>{streak}</b><span>jours de suite</span></div>
                <div><b>{record}</b><span>record</span></div>
                <div><b>{pct(monthScore)}</b><span>ce mois-ci</span></div>
              </div>

              <SectionTitle>Calendrier</SectionTitle>
              <div className="card" style={{ padding: '14px 10px' }}>
                <Heatmap habits={used} idx={idx} today={today} selected={selDay} onSelect={setSelDay} />
                {selDay && (
                  <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
                      {formatDay(selDay, { weekday: 'long', day: 'numeric', month: 'long' })}
                    </div>
                    {used.map(h => {
                      const v = dayVal(h, idx, selDay)
                      return (
                        <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '4px 0', color: v ? 'var(--text)' : 'var(--muted)' }}>
                          <span>{h.emoji} {h.name}</span>
                          <span>{h.kind === 'check' ? (v ? 'Fait' : '—') : `${fmt(v)} ${unitLabel(h)}`}</span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            <div>
              <SectionTitle>Bilan de la semaine</SectionTitle>
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
                  <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-.04em', color: 'var(--accent)', lineHeight: 1 }}>{pct(cur)}</div>
                  <div className="small" style={{ fontWeight: 600, color: delta == null ? 'var(--muted)' : delta >= 0 ? 'var(--good)' : 'var(--accent2)' }}>
                    {prev == null ? '' : `${pct(prev)} la semaine dernière`}
                  </div>
                </div>
                {weekRows.map(r => (
                  <div key={r.h.id} style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 5 }}>
                      <span>{r.h.emoji} {r.h.name}</span>
                      <span className="muted">{fmt(r.v)} / {fmt(r.total)} {unitLabel(r.h)}</span>
                    </div>
                    <Bar ratio={r.ratio} height={7} />
                  </div>
                ))}
                {weekRows.length > 1 && best && worst && best.h.id !== worst.h.id && (
                  <div className="muted small" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                    Meilleure : <b style={{ color: 'var(--text)' }}>{best.h.name}</b> ({pct(best.ratio)}). À relancer : <b style={{ color: 'var(--text)' }}>{worst.h.name}</b> ({pct(worst.ratio)}).
                  </div>
                )}
              </div>

              {mus.length > 0 && (
                <>
                  <SectionTitle>Muscles travaillés cette semaine</SectionTitle>
                  <div className="card">
                    {mus.slice(0, 6).map(([name, count]) => (
                      <div key={name} className="mus-row">
                        <span>{name}</span>
                        <Bar ratio={count / musMax} height={8} done />
                        <b>{count}</b>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
