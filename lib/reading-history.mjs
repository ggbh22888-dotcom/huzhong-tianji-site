export const HISTORY_KEY = 'hztj.history.v1';
export const PERSON_KEY = 'hztj.lastPerson.v1';
export const SAVE_KEY = 'hztj.saveReadings.v1';

export function loadHistory(storage) {
  try {
    const value = JSON.parse(storage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(value) ? value.filter(x => x && x.charts && typeof x.reading === 'string').slice(0, 20) : [];
  } catch { return []; }
}
export function saveReading(storage, entry, person) {
  if (storage.getItem(SAVE_KEY) !== 'true') return false;
  storage.setItem(HISTORY_KEY, JSON.stringify([entry, ...loadHistory(storage)].slice(0, 20)));
  if (person) storage.setItem(PERSON_KEY, JSON.stringify(person));
  return true;
}
export function clearReadings(storage) {
  // Stop future writes before removing existing data, including in-flight responses.
  storage.setItem(SAVE_KEY, 'false');
  storage.removeItem(HISTORY_KEY);
  storage.removeItem(PERSON_KEY);
}
