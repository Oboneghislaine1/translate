# Next Translate — Application de traduction (Next.js + Tailwind)

Ceci est une application d'exemple qui utilise Next.js (App Router) et `@google/genai` pour appeler le modèle Gemini côté serveur.

Important — sécurité :
- NE stockEZ PAS votre clé API dans le code ni dans le dépôt.
- Définissez la variable d'environnement `GEMINI_API_KEY` localement (voir `.env.example`).

Installation :

```bash
cd "d:/react projet/next-translate"
npm install
```

Développement :

```bash
npm run dev
```

API server-side :
- Route POST `/api/translate`
  - Body JSON attendu : `{ "text": "...", "sourceLang": "auto|en|fr|...", "targetLang": "fr|en|..." }`
  - Réponse : `{ "translation": "..." }`

Fichiers :
- `app/components/Translator.jsx` : composant client React (UI, appels fetch)
- `app/api/translate/route.js` : route API server-side qui appelle `@google/genai`

Configuration locale (`.env.example`) :

```
GEMINI_API_KEY=your_key_here
```

Ne commitez jamais la vraie clé.

Remarque : le projet suppose que le SDK `@google/genai` lit la clé passée via `apiKey` ou `process.env.GEMINI_API_KEY`.
