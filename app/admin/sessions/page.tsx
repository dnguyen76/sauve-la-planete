'use client'
import { useState, useEffect } from 'react'

interface Session {
  id: number
  nom: string
  prenom: string
  email: string
  startedAt: string
  finishedAt: string | null
  score: number | null
  maxScore: number | null
  pct: number | null
  ipAddress: string
  userAgent: string
}

function formatDate(d: string) {
  return new Date(d).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function ScoreBadge({ pct }: { pct: number | null }) {
  if (pct === null) return <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
  const color = pct >= 70 ? '#43e97b' : pct >= 40 ? '#ffc700' : '#ff6584'
  return (
    <span style={{
      background: `${color}18`, color, border: `1px solid ${color}40`,
      padding: '2px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700,
      fontFamily: 'DM Mono, monospace',
    }}>
      {pct}%
    </span>
  )
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/sessions')
      .then(r => r.json())
      .then(d => { setSessions(d.sessions ?? []); setLoading(false) })
      .catch(() => { setError('Erreur de chargement'); setLoading(false) })
  }, [])

  const filtered = sessions.filter(s =>
    [s.nom, s.prenom, s.email, s.ipAddress].some(v =>
      v.toLowerCase().includes(search.toLowerCase())
    )
  )

  const downloadCSV = () => {
    const header = 'ID,Prénom,Nom,Email,Début,Fin,Score,/,Pct,IP,Navigateur'
    const rows = filtered.map(s => [
      s.id, s.prenom, s.nom, s.email,
      s.startedAt ? formatDate(s.startedAt) : '',
      s.finishedAt ? formatDate(s.finishedAt) : 'En cours',
      s.score ?? '', s.maxScore ?? '', s.pct !== null ? s.pct + '%' : '',
      s.ipAddress,
      '"' + (s.userAgent ?? '').replace(/"/g, "'") + '"'
    ].join(','))
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'sessions-quiz.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main style={{ minHeight: '100vh', background: '#0a0a0f', color: '#e8e8f0', padding: '2rem 1rem', fontFamily: 'DM Mono, monospace' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>

        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: '1.8rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            📊 Sessions Quiz
          </h1>
          <p style={{ color: '#6b6b8a', fontSize: '0.82rem' }}>
            Sauve la planète ! — Historique des participants
          </p>
        </div>

        {/* Barre d'outils */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Rechercher par nom, email, IP…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              flex: 1, minWidth: 200,
              background: '#12121a', border: '1.5px solid #2a2a3d', borderRadius: '0.75rem',
              padding: '0.65rem 1rem', color: '#e8e8f0', fontSize: '0.85rem', outline: 'none',
            }}
          />
          <span style={{ color: '#6b6b8a', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
            {filtered.length} / {sessions.length} session{sessions.length > 1 ? 's' : ''}
          </span>
          <button onClick={downloadCSV} style={{
            fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.8rem',
            padding: '0.65rem 1.25rem', borderRadius: 999, border: '1.5px solid #2a2a3d',
            background: 'transparent', color: '#6b6b8a', cursor: 'pointer', whiteSpace: 'nowrap',
          }}>
            ⬇ Exporter CSV
          </button>
          <a href="/" style={{
            fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.8rem',
            padding: '0.65rem 1.25rem', borderRadius: 999, border: '1.5px solid #2a2a3d',
            background: 'transparent', color: '#6b6b8a', textDecoration: 'none', whiteSpace: 'nowrap',
          }}>
            ← Quiz
          </a>
        </div>

        {/* Résumé */}
        {!loading && sessions.length > 0 && (
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            {[
              { label: 'Total', value: sessions.length, color: '#6c63ff' },
              { label: 'Terminés', value: sessions.filter(s => s.finishedAt).length, color: '#43e97b' },
              { label: 'En cours', value: sessions.filter(s => !s.finishedAt).length, color: '#ffc700' },
              { label: 'Score moy.', value: (() => { const done = sessions.filter(s => s.pct !== null); return done.length ? Math.round(done.reduce((a, s) => a + s.pct!, 0) / done.length) + '%' : '—' })(), color: '#ff6584' },
            ].map(({ label, value, color }) => (
              <div key={label} style={{
                background: '#12121a', border: '1px solid #2a2a3d', borderRadius: '1rem',
                padding: '0.875rem 1.25rem', flex: 1, minWidth: 100,
              }}>
                <div style={{ fontSize: '0.68rem', color: '#6b6b8a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'Syne, sans-serif', color }}>{value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Table */}
        {loading && <p style={{ color: '#6b6b8a', textAlign: 'center', padding: '3rem' }}>Chargement…</p>}
        {error  && <p style={{ color: '#ff6584', textAlign: 'center', padding: '2rem' }}>❌ {error}</p>}
        {!loading && !error && (
          <div style={{ background: '#12121a', border: '1px solid #2a2a3d', borderRadius: '1.25rem', overflow: 'hidden' }}>
            {filtered.length === 0 ? (
              <p style={{ color: '#6b6b8a', textAlign: 'center', padding: '3rem' }}>Aucune session trouvée.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #2a2a3d' }}>
                      {['#', 'Prénom', 'Nom', 'Email', 'Début', 'Fin', 'Score', 'IP'].map(h => (
                        <th key={h} style={{
                          padding: '0.65rem 1rem', textAlign: 'left', fontSize: '0.68rem',
                          color: '#6b6b8a', textTransform: 'uppercase', letterSpacing: '0.08em',
                          fontFamily: 'Syne, sans-serif', whiteSpace: 'nowrap',
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s, i) => (
                      <tr key={s.id} style={{ borderBottom: i < filtered.length - 1 ? '1px solid #1c1c28' : 'none' }}>
                        <td style={{ padding: '0.75rem 1rem', color: '#6b6b8a', fontSize: 12 }}>{s.id}</td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.85rem' }}>{s.prenom}</td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.85rem' }}>{s.nom}</td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.82rem', color: '#6b6b8a' }}>{s.email || '—'}</td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.78rem', color: '#6b6b8a', whiteSpace: 'nowrap' }}>{formatDate(s.startedAt)}</td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.78rem', color: '#6b6b8a', whiteSpace: 'nowrap' }}>
                          {s.finishedAt ? formatDate(s.finishedAt) : <span style={{ color: '#ffc700' }}>En cours</span>}
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          {s.score !== null && s.maxScore !== null
                            ? <>{s.score}/{s.maxScore} <ScoreBadge pct={s.pct} /></>
                            : <span style={{ color: '#6b6b8a', fontSize: 12 }}>—</span>}
                        </td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: '#6b6b8a' }}>{s.ipAddress}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
