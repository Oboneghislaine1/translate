'use client'
import React, { useState, useEffect } from 'react'

const LANGUAGES = [
  { code: 'auto', label: 'Détection automatique' },
  { code: 'en', label: 'Anglais' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Espagnol' },
  { code: 'de', label: 'Allemand' },
  { code: 'ar', label: 'Arabe' }
]

export default function Translator() {
  const [sourceText, setSourceText] = useState('')
  const [sourceLang, setSourceLang] = useState('auto')
  const [targetLang, setTargetLang] = useState('fr')
  const [translated, setTranslated] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [mode, setMode] = useState('unknown')

  async function handleTranslate() {
    setError(null)
    if (!sourceText.trim()) {
      setTranslated('')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sourceText, sourceLang, targetLang })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Erreur inconnue')
      setTranslated(data.translation || '')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function handleSwap() {
    const prevSource = sourceLang
    setSourceLang(targetLang === 'auto' ? 'auto' : targetLang)
    setTargetLang(prevSource === 'auto' ? 'fr' : prevSource)
    setTranslated('')
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
      {mode === 'mock' && (
        <div className="mb-3 p-2 rounded bg-yellow-50 text-yellow-800 border border-yellow-200">
          Mode mock activé — la traduction est simulée côté serveur (GEMINI_API_KEY non défini).
        </div>
      )}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex gap-2">
          <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value)} className="border rounded p-2 bg-white dark:bg-gray-700">
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
          <button onClick={handleSwap} className="px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded">Inverser</button>
          <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="border rounded p-2 bg-white dark:bg-gray-700">
            {LANGUAGES.filter(l => l.code !== 'auto').map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>
        <div className="ml-auto">
          <button onClick={handleTranslate} disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded disabled:opacity-60">{loading ? 'Traduction…' : 'Traduire'}</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <textarea value={sourceText} onChange={(e) => setSourceText(e.target.value)} placeholder="Entrez le texte à traduire" className="w-full h-64 p-3 border rounded resize-none bg-gray-50 dark:bg-gray-900" />
        <div className="w-full h-64 p-3 border rounded bg-gray-50 dark:bg-gray-900">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <svg className="animate-spin h-8 w-8 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
              </svg>
            </div>
          ) : (
            <pre className="whitespace-pre-wrap">{translated}</pre>
          )}
        </div>
      </div>

      {error && <p className="mt-3 text-red-600">Erreur: {error}</p>}

      <p className="mt-3 text-sm text-gray-500">Note: la clé API doit rester côté serveur (voir README).</p>
    </div>
  )
}

// Récupère le mode (mock/live) côté serveur
function useServerMode(setMode) {
  useEffect(() => {
    let mounted = true
    fetch('/api/mode')
      .then((r) => r.json())
      .then((d) => {
        if (mounted && d?.mode) setMode(d.mode)
      })
      .catch(() => {
        if (mounted) setMode('unknown')
      })
    return () => {
      mounted = false
    }
  }, [setMode])
}
