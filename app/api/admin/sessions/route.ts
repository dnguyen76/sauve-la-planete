import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const sessions = await prisma.quizSession.findMany({
      orderBy: { startedAt: 'desc' },
      take: 500,
    })
    return NextResponse.json({ sessions })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
