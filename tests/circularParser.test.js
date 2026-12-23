import test from 'node:test';
import assert from 'node:assert/strict';
import { extractCircularEvents } from '../src/circularParser.js';

test('extracts dated class appointments without mistaking the circular issue date for an event', () => {
  const text = [
    'Circolare n. 12 - Rimini, 29/04/2025',
    '05/05/2025 14:45 - 15:45 Consigli di classe 5A, 5C-D',
    '07/05/2025 09:00 Riunione famiglie',
  ].join('\n');

  const events = extractCircularEvents(text, 'circolare.pdf');

  assert.deepEqual(events.map(({ date, time, endTime, className }) => ({ date, time, endTime, className })), [
    { date: '2025-05-05', time: '14:45', endTime: '15:45', className: '5A' },
    { date: '2025-05-05', time: '14:45', endTime: '15:45', className: '5C-D' },
    { date: '2025-05-07', time: '09:00', endTime: '', className: '' },
  ]);
});

test('uses the year stated in a month-name date and avoids duplicate imports', () => {
  const text = 'Convocazione: 5 maggio 2026 alle 10:30';
  const firstImport = extractCircularEvents(text, 'convocazione.docx');

  assert.equal(firstImport[0].date, '2026-05-05');
  assert.equal(firstImport[0].time, '10:30');
  assert.deepEqual(extractCircularEvents(text, 'convocazione.docx', firstImport), []);
});

test('does not turn a date mentioned in descriptive circular text into a class appointment', () => {
  const text = [
    'Circolare n. 12 - Rimini, 29/04/2025',
    'Nel documento del 15 maggio si descrivono le modalità.',
    'Per ogni seduta i primi 15 minuti (45 minuti per le classi quinte) sono riservati ai docenti.',
  ].join('\n');

  assert.deepEqual(extractCircularEvents(text, 'circolare.pdf'), []);
});

test('reads appointments arranged as dated table rows and keeps their class association', () => {
  const text = [
    'Circolare n. 30 - Rimini, 20/03/2026',
    'Consigli di classe',
    'Data | Orario | Classe',
    '05/04/2026 | 14:30 - 15:00 | 4A',
    '05/04/2026 | 15:00 - 15:30 | 4B',
  ].join('\n');

  const events = extractCircularEvents(text, 'consigli.pdf');

  assert.deepEqual(events.map(({ date, time, endTime, className, title }) => ({
    date, time, endTime, className, title,
  })), [
    { date: '2026-04-05', time: '14:30', endTime: '15:00', className: '4A', title: 'Consiglio di classe 4A' },
    { date: '2026-04-05', time: '15:00', endTime: '15:30', className: '4B', title: 'Consiglio di classe 4B' },
  ]);
});

test('optionally imports only the chosen class and assigns general events to it', () => {
  const text = [
    'Circolare n. 9 - Rimini, 01/03/2026',
    'Consigli di classe',
    '05/04/2026 | 14:30 | 4A, 4B',
    'Riunione genitori 06/04/2026 alle 17:00',
  ].join('\n');

  const events = extractCircularEvents(text, 'circolare.pdf', [], '4B');

  assert.deepEqual(events.map(({ date, className }) => ({ date, className })), [
    { date: '2026-04-05', className: '4B' },
    { date: '2026-04-06', className: '4B' },
  ]);
});
