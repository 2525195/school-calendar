function parseCircularDate(value, year) {
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const numeric = value.match(/^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/);
  const italian = value.toLowerCase().match(/^(\d{1,2})\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+(\d{4}))?$/);
  const monthNames = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  let dateYear = year;
  let month;
  let day;
  if (iso) {
    [, dateYear, month, day] = iso;
  } else if (numeric) {
    [, day, month] = numeric;
    dateYear = numeric[3] ?? year;
  } else if (italian) {
    day = italian[1];
    month = String(monthNames.indexOf(italian[2]) + 1);
    dateYear = italian[3] ?? year;
  } else {
    return null;
  }
  dateYear = Number(dateYear);
  if (dateYear < 100) dateYear += 2000;
  const parsed = new Date(dateYear, Number(month) - 1, Number(day));
  if (parsed.getFullYear() !== dateYear || parsed.getMonth() !== Number(month) - 1 || parsed.getDate() !== Number(day)) return null;
  return `${dateYear}-${String(Number(month)).padStart(2, '0')}-${String(Number(day)).padStart(2, '0')}`;
}

function getEventClass(event) {
  if (event.className) return event.className;
  return event.title.match(/consiglio di classe\s+([0-9][a-z](?:-[a-z])?)/i)?.[1]?.toUpperCase() ?? '';
}

export function extractCircularEvents(text, fileName, existingEvents = [], targetClass = '') {
  const datePattern = /\b(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?|\d{1,2}\s+(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+\d{4})?)\b/gi;
  const classPattern = /(?<![A-Z0-9])([1-5])\s*([A-Z])(?:\s*[-/]\s*([A-Z]))?(?![A-Za-z0-9])/gi;
  const timePattern = /\b(?:[01]?\d|2[0-3])[:.][0-5]\d\b/g;
  const eventWords = /\b(convocazione|convocati|riunione|consigli? di classe|incontro|assemblea|uscita|sospensione|esame|verifica|scadenza|termine|evento|open\s*day|lezione|colloqui|scrutini)\b/i;
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const explicitYears = [...text.matchAll(/\b(?:19|20)\d{2}\b/g)].map((match) => Number(match[0]));
  const inferredYear = explicitYears[0] ?? new Date().getFullYear();
  const events = [];
  let activeDate = null;
  let activeTitle = '';

  for (const line of lines) {
    if (eventWords.test(line)) {
      activeTitle = line.match(/consigli? di classe/i)?.[0]
        ? 'Consiglio di classe'
        : line.match(eventWords)?.[0] ?? '';
    }
    const dateMatches = [...line.matchAll(datePattern)];
    let eventDates = [];
    if (dateMatches.length) {
      eventDates = dateMatches
        .map((match) => parseCircularDate(match[0], inferredYear))
        .filter(Boolean);
      activeDate = eventDates.at(-1) ?? null;
      const hasScheduleDetails = line.match(timePattern) || line.match(classPattern) || eventWords.test(line);
      const remainingText = line
        .replace(datePattern, '')
        .replace(/\b(luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica|il|data)\b/gi, '')
        .replace(/[\s:;,–-]/g, '');
      if (!hasScheduleDetails && remainingText) {
        activeDate = null;
        eventDates = [];
      }
    } else if (activeDate) {
      eventDates = [activeDate];
    }

    if (!eventDates.length) continue;
    classPattern.lastIndex = 0;
    timePattern.lastIndex = 0;
    const classes = [...line.matchAll(classPattern)].map((match) =>
      `${match[1]}${match[2].toUpperCase()}${match[3] ? `-${match[3].toUpperCase()}` : ''}`,
    );
    const times = [...line.matchAll(timePattern)].map((match) => match[0].replace('.', ':'));
    if (!classes.length && !times.length && !eventWords.test(line)) continue;

    const titleText = line
      .replace(datePattern, '')
      .replace(timePattern, '')
      .replace(classPattern, '')
      .replace(/[\t|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[\s:;,–-]+|[\s:;,–-]+$/g, '');
    const title = titleText.slice(0, 100) || activeTitle || (classes.length ? 'Appuntamento' : fileName.replace(/\.[^.]+$/, ''));
    for (const date of eventDates) {
      const eventClasses = targetClass
        ? classes.length
          ? classes.includes(targetClass) ? [targetClass] : []
          : [targetClass]
        : (classes.length ? [...new Set(classes)] : ['']);
      for (const className of eventClasses) {
        const eventTitle = className ? `${title} ${className}` : title;
        const time = times[0] ?? '';
        const endTime = times[1] ?? '';
        const duplicate = existingEvents.some((item) =>
          item.date === date && item.time === time && getEventClass(item) === className && item.title === eventTitle,
        ) || events.some((item) => item.date === date && item.time === time && item.className === className && item.title === eventTitle);
        if (duplicate) continue;
        events.push({
          id: crypto.randomUUID(),
          title: eventTitle,
          className,
          date,
          time,
          endTime,
          place: '',
          type: /consigli? di classe/i.test(title) ? 'Consiglio di classe' : 'Appuntamento',
          description: `Estratto automaticamente dalla circolare: ${line}`,
        });
      }
    }
  }
  return events;
}
