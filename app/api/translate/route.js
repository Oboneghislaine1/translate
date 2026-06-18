import { NextResponse } from 'next/server'

// Cette route tente d'utiliser le SDK officiel `@google/genai` côté serveur
// mais évite la résolution statique du module pour ne pas casser la build
// si le package n'est pas installé. Si la clé `GEMINI_API_KEY` est absente
// ou si le SDK n'est pas disponible, un mock de traduction est renvoyé
// afin de permettre le développement local.

export async function POST(req) {
  try {
    // Lire le corps comme texte d'abord pour fournir des erreurs de parsing claires
    const rawBody = await req.text()
    let parsed
    try {
      parsed = rawBody ? JSON.parse(rawBody) : {}
    } catch (parseErr) {
      console.error('Erreur parse JSON body:', parseErr, 'rawBody:', rawBody)
      return NextResponse.json({ error: 'Invalid JSON', details: String(parseErr?.message || parseErr), rawPreview: rawBody?.slice(0, 500) }, { status: 400 })
    }
    const { text, sourceLang, targetLang } = parsed
    if (!text) return NextResponse.json({ error: 'Texte manquant' }, { status: 400 })

    const sourceLabel = sourceLang || 'inconnue'
    const targetLabel = targetLang || 'fr'

    const prompt = `Traduis le texte suivant en ${targetLabel} (Langue source d'origine : ${sourceLabel}). Ne renvoie strictement QUE la traduction brute, sans commentaires, sans guillemets autour et sans explications supplémentaires.\n\n${text}`

    let translation = ''

    // Si la clé API n'est pas définie, on retourne immédiatement un mock
    if (!process.env.GEMINI_API_KEY) {
      console.warn('GEMINI_API_KEY non définie — utilisation du mode mock pour /api/translate')
      translation = `[MOCK TRANSLATION] ${text}`
      return NextResponse.json({ translation })
    }

    // Charger le SDK de façon dynamique (compatible ESM) sans casser la build
    try {
      const mod = await import('@google/genai')
      const GoogleGenAI = mod?.GoogleGenAI || mod?.default || mod

      if (!GoogleGenAI) throw new Error('SDK @google/genai introuvable dans le module importé')

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        temperature: 0
      })

      if (response?.text) translation = response.text
      else if (response?.output && response.output[0] && response.output[0].content && response.output[0].content[0]) {
        translation = response.output[0].content[0].text || ''
      } else {
        translation = JSON.stringify(response)
      }
    } catch (sdkErr) {
      // En développement, renvoyer le message d'erreur pour aider au debug.
      console.error('Erreur SDK @google/genai:', sdkErr)
      if (process.env.NODE_ENV !== 'production') {
        return NextResponse.json({ error: 'Erreur SDK', details: String(sdkErr?.message || sdkErr) }, { status: 500 })
      }
      // En production, fallback silencieux vers mock
      translation = `[MOCK TRANSLATION] ${text}`
      translation = translation.trim()
      return NextResponse.json({ translation })
    }
    // Si tout s'est bien passé, renvoyer la traduction
    translation = translation.trim()
    return NextResponse.json({ translation })
  } catch (err) {
    console.error('Erreur /api/translate', err)
    if (process.env.NODE_ENV !== 'production') {
      return NextResponse.json({ error: 'Erreur interne serveur', details: String(err?.message || err) }, { status: 500 })
    }
    return NextResponse.json({ error: 'Erreur interne serveur' }, { status: 500 })
  }
}

// Handler GET pour tests rapides (ex: navigateur ou curl simple)
export async function GET(req) {
  try {
    const url = new URL(req.url)
    const text = url.searchParams.get('text') || ''
    const sourceLang = url.searchParams.get('sourceLang') || 'auto'
    const targetLang = url.searchParams.get('targetLang') || 'fr'

    if (!text) return NextResponse.json({ error: 'Texte manquant' }, { status: 400 })

    // Reuse logic: construct prompt and call SDK or mock
    const prompt = `Traduis le texte suivant en ${targetLang} (Langue source d'origine : ${sourceLang}). Ne renvoie strictement QUE la traduction brute, sans commentaires, sans guillemets autour et sans explications supplémentaires.\n\n${text}`

    // If no key -> mock
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ translation: `[MOCK TRANSLATION] ${text}` })
    }

    try {
      const mod = await import('@google/genai')
      const GoogleGenAI = mod?.GoogleGenAI || mod?.default || mod
      if (!GoogleGenAI) throw new Error('SDK @google/genai introuvable')
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
      const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt, temperature: 0 })
      let translation = ''
      if (response?.text) translation = response.text
      else if (response?.output && response.output[0] && response.output[0].content && response.output[0].content[0]) translation = response.output[0].content[0].text || ''
      else translation = JSON.stringify(response)
      return NextResponse.json({ translation: translation.trim() })
    } catch (e) {
      console.error('GET /api/translate SDK error', e)
      return NextResponse.json({ error: 'SDK_ERROR', details: String(e?.message || e) }, { status: 500 })
    }
  } catch (err) {
    console.error('Erreur GET /api/translate', err)
    return NextResponse.json({ error: 'Erreur interne serveur', details: String(err?.message || err) }, { status: 500 })
  }
}
