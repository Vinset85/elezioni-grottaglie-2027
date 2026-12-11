# Modulo Pre-Adesione · Elezioni Grottaglie 2027

Pagina web per generare il **modulo di pre-adesione** delle liste elettorali per le Amministrative del Comune di Grottaglie (TA).

**Sito online:** https://vinset85.github.io/elezioni-grottaglie-2027/  
**Repository:** https://github.com/Vinset85/elezioni-grottaglie-2027

## Cosa fa

- Nome lista obbligatorio (compila tutti gli spazi previsti)
- Logo / contrassegno facoltativo (se assente lo spazio resta bianco)
- Dati anagrafici facoltativi per PDF precompilato
- Download PDF A4 di **2 pagine** (fronte/retro)
- Elaborazione **solo nel browser**: nessun invio dati a server

## Anteprima locale

```bash
python3 -m http.server 8080
```

Apri `http://localhost:8080`

## Pubblicazione online

Sito statico: nessun backend richiesto.

### Opzione A — Netlify (consigliata)

1. Vai su [app.netlify.com/drop](https://app.netlify.com/drop)
2. Trascina l’intera cartella del progetto
3. Ottieni subito un URL pubblico (es. `https://nome-sito.netlify.app`)

In alternativa, collega il repository Git in Netlify: **Publish directory** = `.` (root).

### Opzione B — Vercel

```bash
npx vercel
```

Oppure importa il repository da [vercel.com/new](https://vercel.com/new).

### Opzione C — GitHub Pages

1. Pubblica il repository su GitHub
2. Settings → Pages → Source: Deploy from branch `main` / root

## Contenuto del PDF

Testo allineato al modulo ufficiale di pre-adesione (documento di riferimento del progetto). Il PDF ha valore organizzativo interno e di consenso privacy: non sostituisce il modello ministeriale (Allegato 7).
