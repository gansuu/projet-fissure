import { useMemo, useState } from 'react'
import { useData } from '../context/DataContext'
import { todayKey, addDays, mondayOf, formatDay } from '../lib/dates'
import {
  prepareHabits, buildSeries, weekScore, periodScore, dayVal, weekSum, targetOf, unitLabel, fmt, pct,
} from '../lib/scoring'
import { SectionTitle, Chip, ChipRow, Bar, Heading, Segmented } from '../components/Ui'
import Icon from '../components/Icon'
import LineChart from '../components/LineChart'
import Heatmap from '../components/Heatmap'

const SCALES = [
  { key: 'day', label: 'Jour', hint: '30 derniers jours' },
  { key: 'week', label: 'Semaine', hint: '12 dernières semaines' },
  { key: 'month', label: 'Mois', hint: '12 derniers mois' },
  { key: 'year', label: 'Année', hint: 'mois de l’année choisie' },
]

export default function ProgressPage() {
  const { habits, idx, startDate } = useData()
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
  const values = series.map(s => s.value).filter(v => v != null)
  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
  const yearScore = periodScore(used, idx, `${year}-01-01`, `${year}-12-31`, today)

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
                    <div className="muted small" style={{ fontWeight: 600 }}>{scale === 'year' ? `Score ${year}` : `Moyenne, ${SCALES.find(s => s.key === scale).hint}`}</div>
                    <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-.04em', color: 'var(--accent)', lineHeight: 1.1 }}>
                      {pct(scale === 'year' ? yearScore : avg)}
                    </div>
                  </div>
                  {scale === 'year' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button type="button" className="icon-btn" aria-label="Année précédente" disabled={year <= firstYear} style={{ opacity: year <= firstYear ? .35 : 1 }} onClick={() => setYear(y => y - 1)}><Icon name="left" size={16} /></button>
                      <b style={{ fontSize: 17 }}>{year}</b>
                      <button type="button" className="icon-btn" aria-label="Année suivante" disabled={year >= thisYear} style={{ opacity: year >= thisYear ? .35 : 1 }} onClick={() => setYear(y => y + 1)}><Icon name="right" size={16} /></button>
                    </div>
                  )}
                </div>
                <LineChart key={scale + habitId + year} points={series} />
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
                  <div className="small" style={{ fontWeight: 600, color: delta == null ? 'var(--muted)' : delta >= 0 ? 'var(--accent)' : 'var(--accent2)' }}>
                    {delta == null ? '' : `${delta >= 0 ? '+' : ''}${delta} pts sur la semaine dernière`}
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
            </div>
          </div>
        </>
      )}
    </div>
  )
}
