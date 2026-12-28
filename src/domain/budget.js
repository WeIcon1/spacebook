import { calculatePrice } from './pricing.js';

export function findSpacesWithinBudget(spaces, criteria, services, tariffs) {
  const { budget, people, serviceIds } = criteria;
  return spaces
    .filter(room => room.capacity >= people && serviceIds.every(id => room.services.includes(id)))
    .map(room => ({ room, total: calculatePrice(room, criteria, services, tariffs).total }))
    .filter(({ total }) => total <= budget)
    .sort((a, b) => a.total - b.total || a.room.id - b.room.id);
}
