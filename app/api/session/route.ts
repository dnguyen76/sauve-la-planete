import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// POST /api/session — créer une session au démarrage du quiz
export async function POST(req: NextRequest) {
  try {
    const { nom, prenom, email } = await req.json()
    if (!nom?.trim() || !prenom?.trim()) {
      return NextResponse.json({ error: 'Nom et prénom requis' }, { status: 400 })
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      || req.headers.get('x-real-ip')
      || 'inconnu'

    const userAgent = req.headers.get('user-agent') ?? ''

    const session = await prisma.quizSession.create({
      data: {
        nom: nom.trim(),
        prenom: prenom.trim(),
        email: email?.trim() ?? '',
        ipAddress: ip,
        userAgent,
      }
    })

    return NextResponse.json({ sessionId: session.id })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

// PATCH /api/session — mettre à jour avec le score à la fin
export async function PATCH(req: NextRequest) {
  try {
    const { sessionId, score, maxScore, pct } = await req.json()
    if (!sessionId) return NextResponse.json({ error: 'sessionId requis' }, { status: 400 })

    await prisma.quizSession.update({
      where: { id: sessionId },
      data: {
        finishedAt: new Date(),
        score,
        maxScore,
        pct,
      }
    })

    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
