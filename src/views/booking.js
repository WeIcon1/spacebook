import { api } from '../services/api.js';
import { calculatePrice } from '../domain/pricing.js';
import { firstAvailableHour, firstIncompleteStep, validateStep } from '../domain/validation.js';
import { changeRoom, emptyDraft, getDraft, resetDraft, updateDraft } from '../state/draft.js';
import { bookingDetails, element, interval, money } from './content.js';
import { booking, step1, step2, step3, step4 } from './templates.js';

const steps = [step1, step2, step3, step4];
const path = (id, step) => `/booking/${id}/${step}`;
let pendingRequest = null;

export async function renderBooking(app, show, { id, step }, context) {
  const { navigate, isCurrent, state } = context;
  const [rooms, services, tariffs, meta] = await Promise.all([
    api.spaces(), api.services(), api.tariffs(), api.meta(),
  ]);
  if (!isCurrent()) return;

  const room = rooms.find(item => item.id === id);
  if (!room) throw Object.assign(new Error('Помещение не найдено'), { status: 404 });

  const previous = getDraft();
  if (previous.spaceId !== id) {
    if (step > 1) return navigate(path(id, 1), { replace: true });
    updateDraft({ ...emptyDraft(), spaceId: id });
  }

  const rules = { today: meta.today, tariffs };
  const incomplete = firstIncompleteStep(getDraft(), room, rules);
  if (incomplete && incomplete < step) {
    return navigate(path(id, incomplete), { replace: true });
  }

  show(booking, 'Оформление бронирования');
  app.querySelector(`[data-step="${step}"]`).setAttribute('aria-current', 'step');
  const form = app.querySelector('#booking-form');
  const content = app.querySelector('#step-content');
  const message = app.querySelector('#form-error');
  const next = app.querySelector('#next-step');
  const back = app.querySelector('#prev-step');
  const cancel = app.querySelector('#cancel-draft');
  const summary = app.querySelector('#summary');
  const total = app.querySelector('#total');
  const fieldset = app.querySelector('#booking-fields');

  content.innerHTML = steps[step - 1];
  next.textContent = step === 4 ? 'Подтвердить' : 'Продолжить';

  function updateSummary() {
    const draft = getDraft();
    summary.replaceChildren(
      element('p', room.name),
      element('p', `${money(room.hourlyRate)} / час`, 'muted'),
    );
    if (firstIncompleteStep(draft, room, rules)) {
      total.textContent = 'Итого: —';
      return;
    }
    const { rent, discount, extras, total: amount } = calculatePrice(room, draft, services, tariffs);
    const breakdown = element('dl', '', 'breakdown');
    for (const [label, value] of [['Аренда', rent], ['Скидка', -discount], ['Услуги', extras]]) {
      breakdown.append(element('dt', label), element('dd', money(value || 0)));
    }
    summary.append(breakdown);
    total.textContent = `Итого: ${money(amount)}`;
  }

  function showFieldErrors(errors, focus = false) {
    for (const old of content.querySelectorAll('.field-error')) old.remove();
    for (const field of content.querySelectorAll('[aria-invalid]')) {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
    let first;
    for (const [name, error] of Object.entries(errors)) {
      const field = content.querySelector(`[name="${name}"]`);
      const wrapper = field?.closest('label') ?? content.querySelector('fieldset');
      if (!wrapper) continue;
      const note = element('span', error, 'error field-error');
      note.id = `error-${name}`;
      wrapper.append(note);
      if (field) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', note.id);
        first ??= field;
      }
    }
    if (focus) first?.focus();
  }

  const draft = getDraft();
  if (step === 1) {
    const select = form.elements.spaceId;
    for (const choice of rooms) {
      const option = element('option', choice.name);
      option.value = choice.id;
      select.append(option);
    }
    select.value = String(id);
    content.append(element('p', `Вместимость: до ${room.capacity} чел.`, 'muted'));
    select.onchange = () => {
      const selected = rooms.find(item => item.id === Number(select.value));
      changeRoom(selected);
      navigate(path(selected.id, 1), { replace: true });
    };
  }
  if (step === 2) {
    form.elements.date.min = meta.today;
    form.elements.startHour.min = tariffs.openHour;
    form.elements.startHour.max = tariffs.closeHour - 1;
    form.elements.hours.min = tariffs.minHours;
    form.elements.hours.max = tariffs.maxHours;
    form.elements.people.max = room.capacity;
    for (const key of ['date', 'startHour', 'hours', 'people']) {
      const field = form.elements[key];
      field.value = draft[key] ?? '';
      field.oninput = () => {
        const value = key === 'date' ? field.value : field.valueAsNumber;
        updateDraft({ [key]: Number.isNaN(value) ? null : value });
        if (key === 'date' || key === 'hours') app.querySelector('#availability').replaceChildren();
        if (content.querySelector('.field-error')) showFieldErrors(validateStep(2, getDraft(), room, rules).errors);
        updateSummary();
      };
    }
  }
  if (step === 3) {
    const options = app.querySelector('#service-options');
    for (const service of services.filter(item => room.services.includes(item.id))) {
      const label = element('label', '', 'check');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'serviceIds';
      input.value = service.id;
      input.checked = draft.serviceIds.includes(service.id);
      input.onchange = () => {
        const checked = options.querySelectorAll('input:checked');
        updateDraft({ serviceIds: Array.from(checked, item => item.value) });
        showFieldErrors({});
        updateSummary();
      };
      label.append(input, document.createTextNode(`${service.name} · +${money(service.price)}`));
      options.append(label);
    }
    if (!options.childElementCount) options.textContent = 'Для этого помещения дополнительные услуги недоступны.';
  }
  if (step === 4) {
    const result = calculatePrice(room, draft, services, tariffs);
    app.querySelector('#review').append(...bookingDetails(draft, room, services),
      element('p', `Итого: ${money(result.total)}`, 'price'));
  }

  function setPending(busy) {
    fieldset.disabled = busy;
    form.setAttribute('aria-busy', String(busy));
    next.textContent = busy ? 'Отправляем…' : step === 4 ? 'Подтвердить' : 'Продолжить';
  }

  if (pendingRequest) {
    setPending(true);
    pendingRequest.finally(() => {
      if (isCurrent()) setPending(false);
    });
  }

  if (state?.message) {
    message.textContent = state.message;
    message.focus();
  }
  if (step === 2 && state?.conflict) {
    showAvailability(app, draft, tariffs, isCurrent, form);
  }

  updateSummary();
  back.onclick = () => navigate(step === 1 ? `/spaces/${id}` : path(id, step - 1));
  cancel.onclick = () => {
    if (window.confirm('Удалить черновик бронирования?')) {
      resetDraft();
      navigate('/spaces');
    }
  };

  form.onsubmit = async event => {
    event.preventDefault();
    if (pendingRequest) return;
    const payload = getDraft();
    if (step < 4) {
      const { valid, errors } = validateStep(step, payload, room, rules);
      if (!valid) {
        message.textContent = 'Исправьте отмеченные поля.';
        showFieldErrors(errors, true);
        return;
      }
      navigate(path(id, step + 1));
      return;
    }

    const invalid = firstIncompleteStep(payload, room, rules);
    if (invalid) {
      navigate(path(id, invalid), { replace: true, state: { message: 'Проверьте данные на этом шаге.' } });
      return;
    }

    message.textContent = '';
    setPending(true);
    const submission = submitBooking(payload, routeAfterSubmit);
    pendingRequest = submission;
    try {
      await submission;
    } finally {
      pendingRequest = null;
      if (isCurrent()) setPending(false);
    }
  };

  function routeAfterSubmit(result, error, payload) {
    if (result) {
      if (getDraft() === payload) resetDraft();
      if (isCurrent()) navigate(`/confirmation/${result.id}`, { replace: true });
      return;
    }
    if (!isCurrent()) return;

    if (error.status === 409) {
      navigate(path(id, 2), { replace: true, state: { message: error.message, conflict: true } });
    } else if (error.status === 422) {
      const text = error.message.toLowerCase();
      const target = text.includes('помещение') ? 1 : text.includes('услуг') ? 3 : 2;
      navigate(path(id, target), { replace: true, state: { message: error.message } });
    } else {
      message.textContent = error.status ? error.message :
        'Ответ не получен. Проверьте подключение и «Мои бронирования» перед повторной отправкой.';
      message.focus();
    }
  }
}

async function submitBooking(payload, onResult) {
  let result;
  try {
    result = await api.createBooking(payload);
  } catch (error) {
    onResult(null, error, payload);
    return;
  }
  onResult(result, null, payload);
}

async function showAvailability(app, draft, tariffs, isCurrent, form) {
  const box = app.querySelector('#availability');
  box.textContent = 'Проверяем занятые интервалы…';
  let records;
  try {
    records = await api.bookings({ spaceId: draft.spaceId, date: draft.date });
  } catch {
    if (isCurrent()) box.textContent = 'Не удалось получить занятые интервалы. Выберите другое время вручную.';
    return;
  }
  if (!isCurrent() || getDraft().date !== draft.date || getDraft().hours !== draft.hours) return;

  const sorted = records.sort((a, b) => a.startHour - b.startHour);
  const taken = sorted.map(interval).join(', ');
  box.replaceChildren(element('p', taken ? `Занятые интервалы: ${taken}` : 'Занятых интервалов нет.'));
  const start = firstAvailableHour(records, draft.hours, tariffs);
  if (start === null) {
    box.append(element('p', 'Сократите длительность или выберите другую дату.'));
    return;
  }
  const button = element('button', `Выбрать ${interval({ startHour: start, hours: draft.hours })}`, 'secondary');
  button.type = 'button';
  button.onclick = () => {
    const field = form.elements.startHour;
    field.value = start;
    field.dispatchEvent(new Event('input'));
    app.querySelector('#form-error').textContent = '';
    field.focus();
    box.replaceChildren();
  };
  box.append(button);
}
