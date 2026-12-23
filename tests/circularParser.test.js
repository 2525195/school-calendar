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
