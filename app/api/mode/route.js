import { NextResponse } from 'next/server'

export function GET() {
  const mode = process.env.GEMINI_API_KEY ? 'live' : 'mock'
  return NextResponse.json({ mode })
}
