'use client'
import { useState } from 'react'
import QuizQuestion from '@/components/QuizQuestion'
import Summary from '@/components/Summary'
import { QUESTIONS, QUIZ_TITLE, QUIZ_SUBTITLE, UserAnswer } from '@/lib/questions'

type Phase = 'identification' | 'mistral-question' | 'key' | 'start' | 'quiz' | 'summary'

export default function Home() {
  const [phase, setPhase] = useState<Phase>('identification')
  const [apiKey, setApiKey] = useState('')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<UserAnswer[]>([])
  const [sessionId, setSessionId] = useState<number | null>(null)

  // Formulaire identification
  const [prenom, setPrenom] = useState('')
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [idLoading, setIdLoading] = useState(false)
  const [idError, setIdError] = useState('')

  const handleIdentification = async () => {
    if (!prenom.trim() || !nom.trim()) { setIdError('Prénom et nom sont requis.'); return }
    setIdLoading(true); setIdError('')
    try {
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prenom, nom, email }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Erreur')
      setSessionId(data.sessionId)
      setPhase('mistral-question')
    } catch (e: unknown) {
      setIdError(e instanceof Error ? e.message : 'Erreur serveur')
    } finally {
      setIdLoading(false)
    }
  }

  const handleAnswer = (selectedIds: string[]) => {
    const q = QUESTIONS[currentIndex]
    const answer: UserAnswer = {
      questionId: q.id, selectedIds,
      questionText: q.text, options: q.options, correctIds: q.correctIds,
    }
    const newAnswers = [...answers, answer]
    setAnswers(newAnswers)
    if (currentIndex + 1 < QUESTIONS.length) {
      setCurrentIndex(currentIndex + 1)
    } else {
      setPhase('summary')
    }
  }

  // Appelé par Summary quand le score est calculé
  const handleScoreReady = async (score: number, maxScore: number, pct: number) => {
    if (!sessionId) return
    await fetch('/api/session', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, score, maxScore, pct }),
    }).catch(() => {})
  }

  const restart = () => {
    setPhase('identification')
    setApiKey(''); setPrenom(''); setNom(''); setEmail('')
    setCurrentIndex(0); setAnswers([]); setSessionId(null)
  }

  return (
    <main className="app-container">
      <div className="header">
        <h1>{QUIZ_TITLE}</h1>
        <p className="subtitle">{QUIZ_SUBTITLE} · {QUESTIONS.length} questions</p>
      </div>

      {/* ── Étape 0 : Identification ── */}
      {phase === 'identification' && (
        <div className="key-card">
          <div className="key-icon">👤</div>
          <h2>Qui êtes-vous ?</h2>
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.6 }}>
            Ces informations nous permettent de suivre votre participation.<br />
            Elles ne sont jamais partagées.
          </p>

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label className="id-label">Prénom *</label>
                <input className="key-input" type="text" placeholder="Marie"
                  value={prenom} onChange={e => setPrenom(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleIdentification()} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label className="id-label">Nom *</label>
                <input className="key-input" type="text" placeholder="Dupont"
                  value={nom} onChange={e => setNom(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleIdentification()} />
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label className="id-label">Email <span style={{ opacity: 0.5, fontWeight: 400 }}>(optionnel)</span></label>
              <input className="key-input" type="email" placeholder="marie.dupont@exemple.fr"
                value={email} onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleIdentification()} />
            </div>
          </div>

          {idError && <div style={{ color: '#ff6584', fontSize: '0.82rem', background: 'rgba(255,77,109,0.1)', padding: '0.6rem 0.9rem', borderRadius: '0.6rem', width: '100%' }}>⚠ {idError}</div>}

          <button className="start-btn" onClick={handleIdentification}
            disabled={idLoading || !prenom.trim() || !nom.trim()}
            style={{ width: '100%' }}>
            {idLoading ? '…' : 'Continuer →'}
          </button>
        </div>
      )}

      {/* ── Étape 1 : Clé Mistral ? ── */}
      {phase === 'mistral-question' && (
        <div className="start-screen">
          <div className="mistral-question-card">
            <div className="mistral-q-icon">🤖</div>
            <h2 className="mistral-q-title">Avez-vous une clé Mistral AI ?</h2>
            <p className="mistral-q-text">
              La clé Mistral permet d'activer un assistant IA à la fin du quiz
              pour expliquer vos erreurs et commenter votre score.
            </p>
            <div className="mistral-btns">
              <button type="button" className="mistral-btn-oui" onClick={() => setPhase('key')}>
                ✓ Oui, j'en ai une
              </button>
              <button type="button" className="mistral-btn-non" onClick={() => setPhase('start')}>
                ✗ Non, continuer sans
              </button>
            </div>
            <p className="mistral-q-free">
              Obtenez votre clé gratuite sur{' '}
              <a href="https://console.mistral.ai" target="_blank" rel="noreferrer" className="mistral-link">
                console.mistral.ai
              </a>
            </p>
          </div>
        </div>
      )}

      {/* ── Étape 2 : Saisie clé ── */}
      {phase === 'key' && (
        <div className="key-card">
          <div className="key-icon">🔑</div>
          <h2>Entrez votre clé Mistral AI</h2>
          <p>Votre clé est utilisée uniquement pendant votre session.<br />Elle n'est jamais sauvegardée.</p>
          <input className="key-input" type="password" placeholder="Collez votre clé Mistral ici…"
            value={apiKey} onChange={e => setApiKey(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && apiKey.trim() && setPhase('start')} />
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="start-btn" onClick={() => setPhase('start')} disabled={!apiKey.trim()}>Continuer →</button>
            <button className="start-btn"
              style={{ background: 'transparent', border: '1.5px solid var(--border)', color: 'var(--text-muted)' }}
              onClick={() => setPhase('mistral-question')}>← Retour</button>
          </div>
        </div>
      )}

      {/* ── Étape 3 : Démarrage ── */}
      {phase === 'start' && (
        <div className="start-screen">
          <p>
            Testez vos connaissances sur le climat et l'environnement.<br /><br />
            <strong>{QUESTIONS.length} questions</strong>, certaines à choix unique, d'autres à <strong>choix multiples</strong>.<br />
            Votre score sera calculé à la fin.
            {!apiKey && (
              <><br /><br /><span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                ℹ️ Mode sans assistant Mistral — le chatbot ne sera pas disponible à la fin.
              </span></>
            )}
          </p>
          <button className="start-btn" onClick={() => setPhase('quiz')}>Commencer le quiz →</button>
        </div>
      )}

      {/* ── Quiz ── */}
      {phase === 'quiz' && (
        <QuizQuestion key={currentIndex} question={QUESTIONS[currentIndex]}
          questionIndex={currentIndex} totalQuestions={QUESTIONS.length} onAnswer={handleAnswer} />
      )}

      {/* ── Résultats ── */}
      {phase === 'summary' && (
        <Summary answers={answers} apiKey={apiKey} onRestart={restart} onScoreReady={handleScoreReady} />
      )}
    </main>
  )
}
