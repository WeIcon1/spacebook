export const DRAFT_KEY = 'spacebook:draft:v1';
export const emptyDraft = () => ({
  spaceId: null, date: '', startHour: 9, hours: 1, people: 1, serviceIds: [],
});

let draft = loadDraft();

function loadDraft() {
  const fallback = emptyDraft();
  try {
    const stored = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (stored?.version !== 1 || !Number.isSafeInteger(stored.spaceId) || stored.spaceId < 1) {
      return fallback;
    }
    return {
      spaceId: stored.spaceId,
      date: typeof stored.date === 'string' ? stored.date : '',
      startHour: Number.isFinite(stored.startHour) ? stored.startHour : null,
      hours: Number.isFinite(stored.hours) ? stored.hours : null,
      people: Number.isFinite(stored.people) ? stored.people : null,
      serviceIds: Array.isArray(stored.serviceIds) && stored.serviceIds.every(id => typeof id === 'string')
        ? stored.serviceIds : [],
    };
  } catch {
    return fallback;
  }
}

export function getDraft() {
  return draft;
}

export function updateDraft(patch) {
  draft = { ...draft, ...patch };
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: 1, ...draft }));
  } catch {
    // Если localStorage недоступен, храню черновик в памяти до перезагрузки.
  }
  return draft;
}

export function resetDraft() {
  draft = emptyDraft();
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Черновик в памяти уже сбросил. Ошибка localStorage не мешает продолжить.
  }
}

export function changeRoom(room) {
  return updateDraft({
    spaceId: room.id,
    serviceIds: getDraft().serviceIds.filter(id => room.services.includes(id)),
  });
}
