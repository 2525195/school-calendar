import { useMemo, useState } from 'react';
import { extractCircularEvents } from './circularParser.js';

const STORAGE_KEY = 'belluzzi-school-calendar-v1';
const SESSION_KEY = 'belluzzi-school-calendar-session';
const SEED_MARKER_KEY = 'belluzzi-school-calendar-seed-v1';
const CLASS_FILTER_KEY = 'belluzzi-school-calendar-class-v1';
const DEMO_USERS = [
  { email: 'docente@belluzzi.edu.it', password: 'docente123', name: 'Docente', role: 'Docente' },
  { email: 'studente@belluzzi.edu.it', password: 'studente123', name: 'Studente', role: 'Studente' },
];
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const MONTHS = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
];
const CIRCULAR_TEXT = `Circolare n. 554 - Rimini, 29/04/2025
Convocazione dei Consigli di Classe - Adozione libri di testo e redazione del Documento del 15 maggio.

I Consigli di Classe sono convocati in modalità telematica secondo la scansione riportata in calendario.
Ordine del giorno: proposte di nuove adozioni dei libri di testo per l'a.s. 2025/2026; verifica della programmazione di educazione civica; segnalazione alle famiglie di alunni in grave difficoltà; per le classi quinte, elaborazione del Documento del 15 maggio.

Per ogni seduta: i primi 15 minuti (45 minuti per le classi quinte) sono riservati alla componente docenti; negli ultimi 15 minuti genitori e alunni si uniscono alla componente docenti.`;

const CIRCULAR_SESSIONS = [
  ['2025-05-05', '14:45', '15:45', ['5A', '5C-D', '5G', '5J']],
  ['2025-05-05', '15:45', '16:45', ['5B', '5F', '5K']],
  ['2025-05-05', '16:45', '17:45', ['5H', '5L']],
  ['2025-05-05', '17:45', '18:45', ['5E', '5I']],
  ['2025-05-07', '14:45', '15:15', ['2J', '3J']],
  ['2025-05-07', '15:15', '15:45', ['1B', '3I', '4A']],
  ['2025-05-07', '15:45', '16:15', ['1J', '2H']],
  ['2025-05-07', '16:15', '16:45', ['1A', '3P', '4H', '4O']],
  ['2025-05-07', '16:45', '17:15', ['1I', '2B', '3E', '4N']],
  ['2025-05-07', '17:15', '17:45', ['1H', '3H', '4M']],
  ['2025-05-07', '17:45', '18:15', ['1D', '3N', '3O']],
  ['2025-05-07', '18:15', '18:45', ['1G', '2K', '4F']],
  ['2025-05-08', '14:45', '15:15', ['2E', '3L']],
  ['2025-05-08', '15:15', '15:45', ['1F', '2D', '3D-K']],
  ['2025-05-08', '15:45', '16:15', ['2G', '4B', '4D']],
  ['2025-05-08', '16:15', '16:45', ['2F', '3B', '4E']],
  ['2025-05-08', '16:45', '17:15', ['2A', '3G', '4G']],
  ['2025-05-08', '17:15', '17:45', ['2C', '2I', '3C', '4I']],
  ['2025-05-08', '17:45', '18:15', ['1E', '3A', '4C', '4J']],
  ['2025-05-08', '18:15', '18:45', ['1C', '3F']],
  ['2025-05-08', '18:45', '19:15', ['2L']],
];
const CLASS_OPTIONS = [...new Set(CIRCULAR_SESSIONS.flatMap(([, , , classes]) => classes))].sort();

const seedEvents = CIRCULAR_SESSIONS.flatMap(([date, start, end, classes]) =>
  classes.map((className) => ({
    id: `c554-${date}-${start}-${className}`,
    title: `Consiglio di classe ${className}`,
    className,
    date,
    time: start,
    endTime: end,
    place: 'Riunione telematica',
    type: 'Consiglio di classe',
    description: 'Circolare n. 554: adozione libri di testo, educazione civica e attività previste per la classe.',
  })),
);
const initialData = {
  events: seedEvents,
  circulars: [{
    id: 'circular-554',
    name: 'Circolare n. 554 - Consigli di Classe',
    date: '2025-04-29',
    size: null,
    text: CIRCULAR_TEXT,
    source: 'Circolare di esempio',
  }],
};

function readData() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored && Array.isArray(stored.events) && Array.isArray(stored.circulars)) {
      if (!localStorage.getItem(SEED_MARKER_KEY)) {
        const eventIds = new Set(stored.events.map((event) => event.id));
        const circularIds = new Set(stored.circulars.map((circular) => circular.id));
        const migrated = {
          ...stored,
          events: [
            ...stored.events,
            ...seedEvents.filter((event) => !eventIds.has(event.id)),
          ],
          circulars: [
            ...stored.circulars,
            ...initialData.circulars.filter((circular) => !circularIds.has(circular.id)),
          ],
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        localStorage.setItem(SEED_MARKER_KEY, 'true');
        return migrated;
      }
      return stored;
    }
    localStorage.setItem(SEED_MARKER_KEY, 'true');
  } catch (error) {
    console.error('Impossibile leggere i dati salvati:', error);
  }
  return initialData;
}

function readClassFilter() {
  try {
    const stored = localStorage.getItem(CLASS_FILTER_KEY);
    const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const options = new Set([
      ...CLASS_OPTIONS,
      ...(Array.isArray(savedData?.events) ? savedData.events.map(getEventClass).filter(Boolean) : []),
    ]);
    return stored === 'all' || options.has(stored) ? stored : 'all';
  } catch (error) {
    console.error('Impossibile leggere il filtro classe:', error);
    return 'all';
  }
}

function getEventClass(event) {
  if (event.className) return event.className;
  return event.title.match(/consiglio di classe\s+([0-9][a-z](?:-[a-z])?)/i)?.[1]?.toUpperCase() ?? '';
}

function matchesSelectedClass(event, selectedClass) {
  const eventClass = getEventClass(event);
  return selectedClass === 'all' || eventClass === selectedClass;
}

function formatItalianDate(value, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return new Intl.DateTimeFormat('it-IT', options).format(new Date(`${value}T12:00:00`));
}

function getFileExtension(name) {
  return name.split('.').pop()?.toLowerCase() ?? '';
}

async function extractDocumentText(file, onProgress) {
  const extension = getFileExtension(file.name);
  if (extension === 'pdf') {
    const [pdfjsLib, workerUrl] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.default;
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    let ocrWorker = null;
    try {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        const rows = [];
        for (const item of content.items) {
          if (!item.str.trim()) continue;
          const x = item.transform?.[4] ?? 0;
          const y = item.transform?.[5] ?? 0;
          let row = rows.find((candidate) => Math.abs(candidate.y - y) <= 2.5);
          if (!row) {
            row = { y, items: [] };
            rows.push(row);
          }
          row.items.push({ x, text: item.str });
        }
        const pageText = rows
          .sort((a, b) => b.y - a.y)
          .map((row) => row.items.sort((a, b) => a.x - b.x).map((item) => item.text).join(' '))
          .join('\n');
        if (pageText.trim().length >= 30) {
          pages.push(pageText);
        } else {
          if (!ocrWorker) {
            const { createWorker } = await import('tesseract.js');
            onProgress('PDF senza testo: avvio OCR italiano...');
            ocrWorker = await createWorker('ita', 1, {
              logger: ({ status, progress }) => onProgress(`${status}${progress ? ` ${Math.round(progress * 100)}%` : ''}`),
            });
          }
          const viewport = page.getViewport({ scale: 1.7 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext('2d');
          if (!context) throw new Error('Impossibile preparare la pagina PDF per il riconoscimento del testo.');
          await page.render({ canvasContext: context, viewport }).promise;
          const recognized = await ocrWorker.recognize(canvas);
          pages.push(recognized.data.text || pageText);
          canvas.width = 0;
          canvas.height = 0;
        }
        onProgress(`Lettura PDF: pagina ${pageNumber} di ${pdf.numPages}`);
      }
    } finally {
      if (ocrWorker) await ocrWorker.terminate();
    }
    return pages.join('\n\n');
  }
  if (extension === 'docx') {
    const mammothModule = await import('mammoth');
    const mammoth = mammothModule.default ?? mammothModule;
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  }
  if (['png', 'jpg', 'jpeg', 'webp'].includes(extension)) {
    const { createWorker } = await import('tesseract.js');
    onProgress('Avvio OCR tradizionale in italiano...');
    const worker = await createWorker('ita', 1, {
      logger: ({ status, progress }) => onProgress(`${status}${progress ? ` ${Math.round(progress * 100)}%` : ''}`),
    });
    try {
      const result = await worker.recognize(file);
      return result.data.text;
    } finally {
      await worker.terminate();
    }
  }
  throw new Error('Formato non supportato. Seleziona un PDF, DOCX o un’immagine PNG/JPG/WEBP.');
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  });
  const [data, setData] = useState(readData);
  const [selectedClass, setSelectedClass] = useState(readClassFilter);
  const [activePage, setActivePage] = useState('calendar');
  const [loginError, setLoginError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCircular, setSelectedCircular] = useState(null);
  const [toast, setToast] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [calendarFocusDate, setCalendarFocusDate] = useState('');
  const classOptions = useMemo(
    () => [...new Set([...CLASS_OPTIONS, ...data.events.map(getEventClass).filter(Boolean)])].sort(),
    [data.events],
  );

  function saveData(nextData) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
      setData(nextData);
      return true;
    } catch (error) {
      console.error('Salvataggio locale non riuscito:', error);
      setToast('Spazio locale insufficiente: esporta o rimuovi alcune circolari.');
      return false;
    }
  }

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(''), 3500);
  }

  function loginAs(match) {
    if (!match) {
      setLoginError('Credenziali non corrette. Usa uno dei profili dimostrativi.');
      return;
    }
    const safeUser = { name: match.name, role: match.role, email: match.email };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    setUser(safeUser);
    setLoginError('');
  }

  function handleLogin(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim().toLowerCase();
    const password = String(form.get('password')).trim();
    loginAs(DEMO_USERS.find((candidate) => candidate.email === email && candidate.password === password));
  }

  function changeClassFilter(className) {
    try {
      localStorage.setItem(CLASS_FILTER_KEY, className);
      setSelectedClass(className);
    } catch (error) {
      console.error('Salvataggio del filtro classe non riuscito:', error);
      notify('Impossibile salvare la preferenza classe in questo browser.');
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  function addEvent(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const eventItem = {
      id: crypto.randomUUID(),
      title: String(form.get('title')).trim(),
      date: String(form.get('date')),
      time: String(form.get('time')),
      endTime: String(form.get('endTime')),
      type: String(form.get('type')),
      className: String(form.get('className')),
      place: String(form.get('place')).trim(),
      description: String(form.get('description')).trim(),
    };
    if (!eventItem.title || !eventItem.date) return;
    saveData({ ...data, events: [...data.events, eventItem] });
    event.currentTarget.reset();
    notify('Appuntamento salvato nel calendario.');
  }

  function deleteEvent(id) {
    saveData({ ...data, events: data.events.filter((item) => item.id !== id) });
  }

  async function importCircular(event, targetClass = '') {
    const file = event.target.files?.[0];
    if (!file) return null;
    const maxSize = 15 * 1024 * 1024;
    if (file.size > maxSize) {
      notify('Il file supera il limite di 15 MB.');
      event.target.value = '';
      return null;
    }
    setToast('Estrazione del testo in corso...');
    try {
      const text = await extractDocumentText(file, setToast);
      if (!text.trim()) {
        throw new Error('Non è stato trovato testo nella circolare. Prova con un PDF più leggibile o un’immagine nitida.');
      }
      const extractedEvents = extractCircularEvents(text, file.name, data.events, targetClass);
      const circular = {
        id: crypto.randomUUID(),
        name: file.name,
        date: new Date().toISOString().slice(0, 10),
        size: file.size,
        text,
        source: 'Importata dal dispositivo',
        extractedEvents: extractedEvents.length,
      };
      const saved = saveData({ ...data, events: [...data.events, ...extractedEvents], circulars: [circular, ...data.circulars] });
      if (!saved) return null;
      if (targetClass) changeClassFilter(targetClass);
      if (extractedEvents.length) {
        const firstEvent = [...extractedEvents].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];
        setCalendarFocusDate(firstEvent.date);
        setActivePage('calendar');
      }
      notify(extractedEvents.length
        ? `Circolare importata: aggiunti automaticamente ${extractedEvents.length} eventi al calendario.`
        : targetClass
          ? `Circolare archiviata. Non ho trovato eventi riconoscibili per la classe ${targetClass}; controlla il testo estratto.`
          : 'Circolare archiviata, ma non sono stati riconosciuti nuovi eventi. Potrebbero essere già presenti o il formato potrebbe non essere leggibile.');
      return extractedEvents;
    } catch (error) {
      console.error('Importazione circolare non riuscita:', error);
      notify(error.message || 'Impossibile leggere il documento.');
      return null;
    } finally {
      event.target.value = '';
    }
  }

  function deleteCircular(id) {
    saveData({ ...data, circulars: data.circulars.filter((item) => item.id !== id) });
    if (selectedCircular?.id === id) setSelectedCircular(null);
  }

  if (!user) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand-mark">SC</div>
          <p className="eyebrow">ISTITUTO BELLUZZI DA VINCI</p>
          <h1>School Calendar</h1>
          <p className="muted">Il calendario degli impegni e delle circolari scolastiche.</p>
          <form onSubmit={handleLogin} className="login-form">
            <label>Email<input name="email" type="email" autoComplete="username" required placeholder="nome@belluzzi.edu.it" /></label>
            <label>Password<input name="password" type="password" autoComplete="current-password" required placeholder="Inserisci la password" /></label>
            {loginError && <p className="form-error" role="alert">{loginError}</p>}
            <button className="button button-primary full-width" type="submit">Accedi alla piattaforma <span aria-hidden="true">→</span></button>
          </form>
          <div className="demo-box">
            <strong>Entra subito con un profilo demo</strong>
            <div className="demo-actions">
              <button type="button" onClick={() => loginAs(DEMO_USERS[0])}>Continua come Docente</button>
              <button type="button" onClick={() => loginAs(DEMO_USERS[1])}>Continua come Studente</button>
            </div>
            <span>Docente: docente@belluzzi.edu.it · docente123</span>
            <span>Studente: studente@belluzzi.edu.it · studente123</span>
          </div>
          <p className="privacy-note">Prototipo didattico: le credenziali non proteggono dati reali.</p>
        </section>
      </main>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Panoramica', icon: '⌂' },
    { id: 'calendar', label: 'Calendario', icon: '▦' },
    { id: 'circulars', label: 'Circolari', icon: '▤' },
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <a className="sidebar-brand" href="#dashboard" onClick={() => setActivePage('dashboard')}>
          <span className="brand-mark small">SC</span>
          <span><strong>School Calendar</strong><small>Belluzzi da Vinci</small></span>
        </a>
        <div className="nav-caption">MENU PRINCIPALE</div>
        <nav aria-label="Navigazione principale">
          {navItems.map((item) => (
            <button
              className={`nav-link ${activePage === item.id ? 'nav-active' : ''}`}
              key={item.id}
              onClick={() => { setActivePage(item.id); setMenuOpen(false); }}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
              {item.id === 'circulars' && <span className="nav-count">{data.circulars.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="offline-card"><span className="online-dot" /> PWA pronta all’uso<small>Alcune funzioni richiedono internet</small></div>
          <div className="user-card">
            <div className="avatar">{user.name[0]}</div>
            <div className="user-info"><strong>{user.name}</strong><small>{user.role}</small></div>
            <button className="logout-button" onClick={handleLogout} aria-label="Esci">↗</button>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Apri navigazione">☰</button>
          <div className="breadcrumb">Area personale <span>/</span> {navItems.find((item) => item.id === activePage)?.label}</div>
          <div className="topbar-date">{formatItalianDate(new Date().toISOString().slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        </header>

        <div className="page-content">
          {activePage === 'dashboard' && (
            <Dashboard
              user={user}
              events={data.events.filter((item) => matchesSelectedClass(item, selectedClass))}
              circulars={data.circulars}
              setActivePage={setActivePage}
              setSelectedCircular={setSelectedCircular}
            />
          )}
          {activePage === 'calendar' && (
            <CalendarPage
              events={data.events}
              selectedClass={selectedClass}
              classOptions={classOptions}
              calendarFocusDate={calendarFocusDate}
              onChangeClass={changeClassFilter}
              onImportCircular={importCircular}
              onAddEvent={addEvent}
              onDeleteEvent={deleteEvent}
            />
          )}
          {activePage === 'circulars' && (
            <CircularsPage
              circulars={data.circulars}
              search={search}
              setSearch={setSearch}
              onImport={importCircular}
              onDelete={deleteCircular}
              onSelect={setSelectedCircular}
            />
          )}
        </div>
        <footer className="page-footer">School Calendar <span>•</span> Progetto didattico · Istituto Belluzzi da Vinci</footer>
      </main>
      {selectedCircular && <CircularModal circular={selectedCircular} onClose={() => setSelectedCircular(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="page-heading">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="muted">{description}</p></div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}

function Dashboard({ user, events, circulars, setActivePage, setSelectedCircular }) {
  const upcoming = useMemo(
    () => events.filter((item) => item.date >= new Date().toISOString().slice(0, 10))
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)).slice(0, 4),
    [events],
  );
  const monthEvents = events.filter((item) => item.date.startsWith(new Date().toISOString().slice(0, 7))).length;
  return (
    <>
      <section className="welcome-banner">
        <div><span className="welcome-label">BENVENUTO NELLA TUA AREA</span><h1>Ciao, {user.name} <span aria-hidden="true">✦</span></h1><p>Tieni sotto controllo gli appuntamenti e le comunicazioni della scuola.</p></div>
        <div className="welcome-illustration" aria-hidden="true"><span>▦</span><i>✦</i></div>
      </section>
      <div className="stats-grid">
        <StatCard label="Impegni questo mese" value={monthEvents} detail="Nel calendario" icon="▦" tone="red" />
        <StatCard label="Circolari archiviate" value={circulars.length} detail="Disponibili offline" icon="▤" tone="gold" />
        <StatCard label="Prossimi appuntamenti" value={upcoming.length} detail="Da consultare" icon="◷" tone="blue" />
      </div>
      <div className="dashboard-grid">
        <section className="panel upcoming-panel">
          <div className="panel-heading"><div><h2>Prossimi appuntamenti</h2><p>Le attività in programma</p></div><button className="text-button" onClick={() => setActivePage('calendar')}>Apri calendario →</button></div>
          {upcoming.length === 0 ? <EmptyState title="Nessun impegno in programma" text="Aggiungi un appuntamento dal calendario." /> : (
            <div className="upcoming-list">
              {upcoming.map((item) => <EventRow key={item.id} event={item} />)}
            </div>
          )}
        </section>
        <section className="panel circular-panel">
          <div className="panel-heading"><div><h2>Ultime circolari</h2><p>Comunicazioni a portata di mano</p></div><button className="text-button" onClick={() => setActivePage('circulars')}>Vedi archivio →</button></div>
          <div className="recent-circulars">
            {circulars.slice(0, 3).map((item) => (
              <button className="recent-circular" key={item.id} onClick={() => setSelectedCircular(item)}>
                <span className="document-icon">▤</span><span className="recent-circular-text"><strong>{item.name}</strong><small>{formatItalianDate(item.date)}</small></span><span className="row-arrow">→</span>
              </button>
            ))}
          </div>
        </section>
      </div>
      <section className="tip-banner"><span className="tip-icon">i</span><div><strong>Un unico spazio per la scuola</strong><p>Importa PDF testuali, documenti DOCX o immagini: il testo viene estratto direttamente nel tuo browser.</p></div><button className="button button-secondary" onClick={() => setActivePage('circulars')}>Importa circolare</button></section>
    </>
  );
}

function StatCard({ label, value, detail, icon, tone }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div></article>;
}

function EventRow({ event, onDelete }) {
  return (
    <article className="event-row">
      <div className="event-date"><strong>{new Date(`${event.date}T12:00:00`).getDate()}</strong><small>{MONTHS[new Date(`${event.date}T12:00:00`).getMonth()].slice(0, 3)}</small></div>
      <div className="event-info"><strong>{event.title}</strong><small>{event.time}{event.endTime ? ` – ${event.endTime}` : ''} · {event.place || 'Luogo da definire'}</small></div>
      {onDelete && <button className="icon-button danger" onClick={() => onDelete(event.id)} aria-label={`Elimina ${event.title}`}>×</button>}
    </article>
  );
}

function CalendarPage({ events, selectedClass, classOptions, calendarFocusDate, onChangeClass, onImportCircular, onAddEvent, onDeleteEvent }) {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initialDate = calendarFocusDate ? new Date(`${calendarFocusDate}T12:00:00`) : new Date();
    return new Date(initialDate.getFullYear(), initialDate.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => calendarFocusDate || new Date().toISOString().slice(0, 10));
  const [showForm, setShowForm] = useState(false);
  const [importClass, setImportClass] = useState('');
  const monthYear = `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, '0')}`;
  const days = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const firstDay = (new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1).getDay() + 6) % 7;
  const visibleEvents = events.filter((item) => matchesSelectedClass(item, selectedClass));
  const monthEvents = visibleEvents.filter((item) => item.date.startsWith(monthYear));
  const dayEvents = visibleEvents.filter((item) => item.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time));
  function moveMonth(amount) {
    setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + amount, 1));
  }
  async function handleCircularImport(event) {
    const extractedEvents = await onImportCircular(event, importClass);
    if (!extractedEvents?.length) return;
    const firstEvent = [...extractedEvents].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];
    setVisibleMonth(new Date(`${firstEvent.date}T12:00:00`));
    setSelectedDate(firstEvent.date);
  }
  return (
    <>
      <PageHeading eyebrow="CALENDARIO SCOLASTICO" title="I tuoi impegni" description="Importa una circolare: gli eventi riconosciuti compariranno subito nel calendario." actions={<button className="button button-secondary" onClick={() => setShowForm(!showForm)}>＋ Aggiungi evento</button>} />
      {showForm && <EventForm classOptions={classOptions} onSubmit={(event) => { onAddEvent(event); setShowForm(false); }} onCancel={() => setShowForm(false)} />}
      <div className="calendar-workspace">
        <section className="panel calendar-panel">
          <div className="calendar-toolbar"><div><span className="calendar-kicker">VISTA MENSILE</span><h2>{MONTHS[visibleMonth.getMonth()]} <span>{visibleMonth.getFullYear()}</span></h2><p>{monthEvents.length} eventi {selectedClass === 'all' ? 'in questo mese' : `per la classe ${selectedClass}`}</p></div><div className="month-controls"><button className="icon-button" onClick={() => moveMonth(-1)} aria-label="Mese precedente">‹</button><button className="today-button" onClick={() => { const today = new Date(); setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(today.toISOString().slice(0, 10)); }}>Oggi</button><button className="icon-button" onClick={() => moveMonth(1)} aria-label="Mese successivo">›</button></div></div>
          <div className="calendar-grid" role="grid" aria-label={`${MONTHS[visibleMonth.getMonth()]} ${visibleMonth.getFullYear()}`}>
            {WEEKDAYS.map((day) => <div className="weekday" key={day}>{day}</div>)}
            {Array.from({ length: firstDay }, (_, index) => <div className="day-cell empty" key={`empty-${index}`} />)}
            {Array.from({ length: days }, (_, index) => {
              const date = `${monthYear}-${String(index + 1).padStart(2, '0')}`;
              const dayItems = visibleEvents.filter((item) => item.date === date);
              return <button key={date} className={`day-cell ${selectedDate === date ? 'day-selected' : ''} ${date === new Date().toISOString().slice(0, 10) ? 'day-today' : ''} ${dayItems.length ? 'day-has-events' : ''}`} onClick={() => setSelectedDate(date)} aria-label={`${index + 1} ${MONTHS[visibleMonth.getMonth()]}, ${dayItems.length} appuntamenti`}>
                <span>{index + 1}</span>{dayItems.length > 0 && <i className="day-dot" aria-hidden="true" />}
              </button>;
            })}
          </div>
          <div className="calendar-legend"><span className="legend-dot" /> Giorno con eventi</div>
        </section>
        <aside className="calendar-aside">
          <section className="panel class-picker-panel">
            <span className="side-card-icon">⌕</span>
            <div><p className="eyebrow">PERSONALIZZA LA VISTA</p><h2>La tua classe</h2></div>
            <label className="side-field-label" htmlFor="calendar-class">Mostra solo gli eventi di</label>
            <select id="calendar-class" value={selectedClass} onChange={(event) => onChangeClass(event.target.value)}>
              <option value="all">Tutte le classi</option>
              {classOptions.map((className) => <option key={className} value={className}>{className}</option>)}
            </select>
            <p className="side-card-note">{selectedClass === 'all' ? 'Seleziona la tua classe per nascondere gli altri eventi.' : `Il calendario mostra solo gli eventi della ${selectedClass}.`}</p>
          </section>
          <section className="panel import-panel">
            <span className="side-card-icon upload">↥</span>
            <p className="eyebrow">AGGIORNA IL CALENDARIO</p>
            <h2>Carica una circolare</h2>
            <p className="import-description">Leggo il documento e inserisco automaticamente gli appuntamenti riconosciuti.</p>
            <label className="side-field-label" htmlFor="circular-class">Filtra questa circolare per classe <span>facoltativo</span></label>
            <select id="circular-class" value={importClass} onChange={(event) => setImportClass(event.target.value)}>
              <option value="">Rileva tutte le classi</option>
              {classOptions.map((className) => <option key={className} value={className}>{className}</option>)}
            </select>
            <label className="upload-dropzone">
              <input type="file" accept=".pdf,.docx,.png,.jpg,.jpeg,.webp" onChange={handleCircularImport} />
              <span className="upload-drop-icon">＋</span>
              <strong>Scegli un documento</strong>
              <small>PDF, DOCX o immagine · max 15 MB</small>
            </label>
            <p className="side-card-note">Il file resta sul tuo dispositivo. Dopo l’importazione apro il primo evento trovato.</p>
          </section>
          <section className="panel day-panel">
            <div className="panel-heading"><div><p className="eyebrow">IL GIORNO SELEZIONATO</p><h2>{formatItalianDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}</h2></div><span className="day-count">{dayEvents.length}</span></div>
            {dayEvents.length ? <div className="day-event-list">{dayEvents.map((item) => <EventRow event={item} key={item.id} onDelete={onDeleteEvent} />)}</div> : <EmptyState title="Nessun evento" text="Carica una circolare o scegli un altro giorno." />}
          </section>
        </aside>
      </div>
    </>
  );
}

function EventForm({ onSubmit, onCancel, classOptions }) {
  return (
    <form className="panel event-form" onSubmit={onSubmit}>
      <div className="panel-heading"><div><h2>Nuovo appuntamento</h2><p>Inserisci i dettagli dell’attività.</p></div></div>
      <div className="form-grid">
        <label className="span-two">Titolo<input name="title" required maxLength="120" placeholder="Es. Riunione dipartimento" /></label>
        <label>Data<input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label>
        <label>Tipologia<select name="type"><option>Riunione</option><option>Consiglio di classe</option><option>Attività didattica</option><option>Scadenza</option><option>Altro</option></select></label>
        <label>Classe<select name="className" defaultValue=""><option value="">Nessuna / tutte</option>{classOptions.map((className) => <option key={className} value={className}>{className}</option>)}</select></label>
        <label>Ora di inizio<input name="time" type="time" required /></label>
        <label>Ora di fine<input name="endTime" type="time" /></label>
        <label className="span-two">Luogo<input name="place" maxLength="120" placeholder="Aula, sede o link telematico" /></label>
        <label className="span-two">Descrizione<textarea name="description" rows="2" maxLength="500" placeholder="Note aggiuntive (facoltative)" /></label>
      </div>
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={onCancel}>Annulla</button><button className="button button-primary" type="submit">Salva appuntamento</button></div>
    </form>
  );
}

function CircularsPage({ circulars, search, setSearch, onImport, onDelete, onSelect }) {
  const filtered = circulars.filter((item) => `${item.name} ${item.text}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <PageHeading eyebrow="DOCUMENTI SCOLASTICI" title="Archivio circolari" description="Importa, cerca e consulta i documenti scolastici. I file vengono elaborati sul dispositivo." actions={<label className="button button-primary upload-button">＋ Importa documento<input type="file" accept=".pdf,.docx,.png,.jpg,.jpeg,.webp" onChange={onImport} /></label>} />
      <section className="upload-hint"><span className="upload-hint-icon">↥</span><div><strong>Gli eventi finiscono in calendario da soli</strong><p>Leggo testo, date, orari e classi del documento e aggiungo gli appuntamenti riconosciuti. PDF testuali, DOCX e immagini PNG/JPG/WEBP · massimo 15 MB. Per i PDF scansionati carica un’immagine della pagina.</p></div></section>
      <section className="panel archive-panel">
        <div className="archive-toolbar"><div><h2>Tutti i documenti <span className="soft-count">{filtered.length}</span></h2><p>Ricerca per titolo o contenuto estratto</p></div><label className="search-field"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cerca circolari..." aria-label="Cerca circolari" /></label></div>
        {filtered.length === 0 ? <EmptyState title="Nessuna circolare trovata" text={search ? 'Prova con un altro termine di ricerca.' : 'Importa un documento per creare il tuo archivio.'} /> : (
          <div className="circular-list">
            {filtered.map((item) => <article className="circular-row" key={item.id}>
              <span className="document-icon large">▤</span>
              <button className="circular-main" onClick={() => onSelect(item)}><strong>{item.name}</strong><small>{formatItalianDate(item.date)} · {item.source}{item.size ? ` · ${formatBytes(item.size)}` : ''}{item.extractedEvents ? ` · ${item.extractedEvents} eventi aggiunti` : ''}</small><span>{item.text.slice(0, 170).replace(/\s+/g, ' ')}{item.text.length > 170 ? '…' : ''}</span></button>
              <button className="icon-button danger" onClick={() => onDelete(item.id)} aria-label={`Elimina ${item.name}`}>×</button>
            </article>)}
          </div>
        )}
      </section>
    </>
  );
}

function CircularModal({ circular, onClose }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div className="modal-heading"><div><p className="eyebrow">DOCUMENTO · {formatItalianDate(circular.date)}</p><h2 id="modal-title">{circular.name}</h2></div><button className="icon-button" onClick={onClose} aria-label="Chiudi">×</button></div>
    <div className="modal-text">{circular.text || 'Nessun testo estratto disponibile.'}</div>
    <div className="modal-actions"><span>Testo archiviato in questo browser</span><button className="button button-primary" onClick={onClose}>Chiudi</button></div>
  </section></div>;
}

function EmptyState({ title, text }) {
  return <div className="empty-state"><span aria-hidden="true">▧</span><strong>{title}</strong><p>{text}</p></div>;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default App;
