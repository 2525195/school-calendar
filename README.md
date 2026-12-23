# School Calendar — Belluzzi da Vinci

Prototipo didattico PWA per consultare il calendario scolastico e archiviare le circolari. L'app segue la relazione tecnica: React + Vite, elaborazione dei documenti nel browser, localStorage e nessun backend/database.

## Avvio in locale

```bash
npm install
npm run dev
```

Credenziali dimostrative:

- Docente: `docente@belluzzi.edu.it` / `docente123`
- Studente: `studente@belluzzi.edu.it` / `studente123`

Le credenziali sono pubbliche nel codice e non costituiscono un'autenticazione sicura.

## Funzioni

- Dashboard, calendario mensile e gestione appuntamenti.
- Filtro classe persistente, applicato ai contrassegni del calendario e ai riepiloghi; i nuovi appuntamenti possono essere associati a una classe.
- Importando una circolare, l'app estrae date, orari e classi riconoscibili e aggiunge gli eventi al calendario; il filtro propone anche le classi trovate nei documenti. Verifica sempre gli eventi estratti, perché i formati delle circolari possono variare.
- Accesso demo anche con pulsanti rapidi Docente/Studente; il modulo normalizza email e spazi ai bordi della password.
- Archivio con ricerca e importazione di PDF testuali, DOCX, PNG, JPG/JPEG e WEBP.
- PDF.js e Mammoth estraggono il testo; Tesseract.js applica OCR tradizionale alle immagini. Non viene usata AI generativa.
- Esempio precaricato: circolare n. 554 del 29 aprile 2025 e i consigli di classe del 5, 7 e 8 maggio 2025, ricavati dall'allegato. La tabella riporta "08/05/24", ma il giorno della settimana e il contesto dell'anno scolastico indicano il 2025.
- Manifest e service worker per l'installazione PWA.

I file vengono processati nel browser. Eventi e testo estratto sono salvati nel localStorage del dispositivo; non vengono sincronizzati. L'OCR può scaricare i dati linguistici italiani al primo utilizzo e richiede una connessione in quel momento; il file immagine resta elaborato nel browser. Il prototipo non è adatto a documenti scolastici riservati. I PDF composti solo da scansioni non hanno OCR automatico: per questi si può importare direttamente l'immagine.

## Pubblicazione GitHub Pages

Il repository include un workflow GitHub Actions che compila e pubblica il sito su Pages ad ogni push su `main`. In **Settings → Pages**, selezionare **GitHub Actions** come sorgente. Il percorso Vite è configurato per il repository `/school-calendar/`.

```bash
npm run build
```

L'URL pubblico sarà `https://2525195.github.io/school-calendar/` una volta completato il primo deploy e abilitato Pages.
