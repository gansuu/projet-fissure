import { useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { signOut } from '../lib/queries'
import { todayKey } from '../lib/dates'
import { prepareHabits, periodScore, activityStreak, pct } from '../lib/scoring'
import { AVATAR_CHOICES } from '../lib/templates'
import { SectionTitle, ToggleRow, Collapsible, ChipRow, Chip } from '../components/Ui'
import Icon from '../components/Icon'
import { StepsSync, BasicFitImport } from '../components/SyncPanel'
import ReminderCard from '../components/ReminderCard'

export default function ProfilePage() {
  const { profile, theme, setTheme, saveProfile } = useAuth()
  const { habits, logs, idx, config } = useData()
  const today = todayKey()
  const year = today.slice(0, 4)

  const prepared = useMemo(() => prepareHabits(habits, idx), [habits, idx])
  const yearScore = periodScore(prepared, idx, `${year}-01-01`, `${year}-12-31`, today)
  const streak = activityStreak(logs, today)
  const activeDays = new Set(logs.filter(l => Number(l.value) > 0).map(l => l.date)).size
  const isDark = theme !== 'light'
  const sharedDefault = profile?.default_visibility === 'group'

  function exportCsv() {
    const byId = Object.fromEntries(habits.map(h => [h.id, h]))
    const lines = ['date;habitude;valeur;note']
    for (const l of logs) lines.push([l.date, `"${(byId[l.habit_id]?.name || '').replace(/"/g, '""')}"`, l.value, `"${(l.note || '').replace(/"/g, '""')}"`].join(';'))
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `fissure-${today}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
        <div className="avatar" style={{ width: 64, height: 64, fontSize: 32 }} aria-hidden="true">{profile?.emoji || '💪'}</div>
        <div style={{ minWidth: 0 }}>
          <h1 className="h1" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile?.username}</h1>
          <div className="muted small">Membre du groupe</div>
        </div>
      </div>

      <div className="card stats" style={{ padding: 0 }}>
        {[
          { val: pct(yearScore), lbl: `Score ${year}` },
          { val: `${streak} j`, lbl: 'Série' },
          { val: activeDays, lbl: 'Jours actifs' },
          { val: habits.filter(h => !h.archived).length, lbl: 'Habitudes' },
        ].map(s => (
          <div key={s.lbl}><b>{s.val}</b><span>{s.lbl}</span></div>
        ))}
      </div>

      <SectionTitle>Mon avatar</SectionTitle>
      <ChipRow>
        {AVATAR_CHOICES.map(e => (
          <Chip key={e} square active={profile?.emoji === e} onClick={() => saveProfile({ emoji: e })}>{e}</Chip>
        ))}
      </ChipRow>

      <SectionTitle>Réglages</SectionTitle>
      <div className="card tight">
        <ToggleRow icon={isDark ? 'moon' : 'sun'} label={isDark ? 'Thème sombre' : 'Thème clair'} on={isDark} onChange={on => setTheme(on ? 'dark' : 'light')} />
        <div style={{ borderTop: '1px solid var(--border)' }} />
        <ToggleRow icon={sharedDefault ? 'users' : 'lock'} label={sharedDefault ? 'Nouvelles habitudes : groupe' : 'Nouvelles habitudes : privées'}
          help={<>Réglage par défaut quand tu crées une habitude. Tu peux le changer habitude par habitude.</>}
          on={sharedDefault} onChange={on => saveProfile({ default_visibility: on ? 'group' : 'private' })} />
      </div>

      <SectionTitle>Connexions</SectionTitle>
      <div className="card" style={{ padding: '0 16px' }}>
        <Collapsible icon="dumbbell" title="Importer Basic-Fit"
          help={<>Ajoute d’un coup tes anciennes séances à partir du fichier de données que Basic-Fit te fournit.</>}>
          <BasicFitImport />
        </Collapsible>
        <Collapsible icon="steps" title="Pas automatiques (iPhone)"
          help={<>Envoie tes pas chaque soir grâce à un Raccourci iOS. Non disponible sur Android.</>}>
          <StepsSync />
        </Collapsible>
        <Collapsible icon="bell" title="Rappel quotidien"
          help={<>Un rappel dans ton agenda, tous les jours, pour cocher tes habitudes.</>}>
          <ReminderCard />
        </Collapsible>
      </div>

      {config.invite_code && (
        <>
          <SectionTitle help={<>Donne ce code à un ami pour qu’il puisse créer son compte.</>}>Inviter un ami</SectionTitle>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1, fontSize: 20, fontWeight: 800, letterSpacing: '.04em', color: 'var(--accent)' }}>{config.invite_code}</div>
            <button type="button" className="btn ghost small" onClick={() => { try { navigator.clipboard.writeText(config.invite_code) } catch { /* sélection manuelle */ } }}>
              <Icon name="copy" size={16} />Copier
            </button>
          </div>
        </>
      )}

      <div className="btn-stack" style={{ marginTop: 20 }}>
        <button type="button" className="btn ghost" onClick={exportCsv}><Icon name="download" size={18} />Exporter mes données (CSV)</button>
        <button type="button" className="btn ghost" onClick={signOut}>Se déconnecter</button>
      </div>
    </div>
  )
}
