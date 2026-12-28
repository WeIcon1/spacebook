// Здесь держу разметку страниц и карточек. Данные и обработчики подключаю в JS-модулях экранов.
export const home = `<section class="panel"><p class="eyebrow">Рабочее пространство без лишних звонков</p><h1>Найдите место для продуктивной работы</h1><p>Выберите помещение, время и услуги. Оформите бронирование онлайн.</p><a class="button" data-route href="/spaces">Открыть каталог</a></section>`;
export const catalog = `
  <h1>Каталог помещений</h1>
  <form class="panel stack" id="budget-form" aria-labelledby="budget-title">
    <h2 id="budget-title">Подбор по бюджету</h2>
    <div class="budget-fields">
      <label>Бюджет, ₽<input name="budget" type="number" min="0" step="1" value="5000" required></label>
      <label>Дата<input name="date" type="date" required></label>
      <label>Длительность, ч<input name="hours" type="number" step="1" value="2" required></label>
      <label>Участники<input name="people" type="number" min="1" step="1" value="2" required></label>
    </div>
    <fieldset>
      <legend>Дополнительные услуги</legend>
      <div class="budget-services" id="budget-services"></div>
    </fieldset>
    <div class="actions budget-actions">
      <button type="submit">Подобрать помещения</button>
      <button type="reset" class="secondary">Сбросить фильтры</button>
    </div>
  </form>
  <p class="muted" id="catalog-count" role="status"></p>
  <p class="notice" id="catalog-empty" hidden>По этим параметрам ничего не найдено. Измените бюджет, длительность или услуги.</p>
  <section class="grid" id="space-list" aria-label="Помещения"></section>`;
export const detail = `<a data-route href="/spaces">← В каталог</a><div class="layout"><section class="panel stack"><div class="thumb">Помещение</div><h1 id="space-name">Помещение</h1><p id="space-description"></p><p id="space-capacity"></p><p id="space-services"></p></section><aside class="panel"><p class="price" id="space-rate"></p><a class="button" id="start-booking" data-route href="#">Забронировать</a></aside></div>`;
export const booking = `<a data-route href="/spaces">← Каталог</a><h1>Оформление бронирования</h1><ol class="steps" aria-label="Этапы"><li data-step="1">1. Помещение</li><li data-step="2">2. Дата и время</li><li data-step="3">3. Услуги</li><li data-step="4">4. Проверка</li></ol><div class="layout"><section class="panel"><form id="booking-form" class="stack" novalidate><fieldset id="booking-fields" class="booking-fields stack"><legend class="sr-only">Параметры бронирования</legend><div id="step-content"></div><p id="form-error" class="error" role="alert" tabindex="-1"></p><div id="availability" role="status"></div><div class="actions"><button type="button" class="secondary" id="prev-step">Назад</button><button type="submit" id="next-step">Продолжить</button></div><button type="button" class="secondary" id="cancel-draft">Отменить оформление</button></fieldset></form></section><aside class="panel" aria-label="Расчёт стоимости"><h2>Ваше бронирование</h2><div id="summary" aria-live="polite"></div><p class="price" id="total">— ₽</p></aside></div>`;
export const step1 = `<h2>Помещение</h2><label>Выбранное помещение<select id="space-select" name="spaceId" required></select></label>`;
export const step2 = `<div class="stack"><h2>Дата и время</h2><label>Дата<input name="date" type="date" required></label><label>Начало (час)<input name="startHour" type="number" min="9" max="19" step="1" required></label><label>Продолжительность (ч)<input name="hours" type="number" min="1" max="8" step="1" required></label><label>Количество участников<input name="people" type="number" min="1" step="1" required></label></div>`;
export const step3 = `<h2>Дополнительные услуги</h2><fieldset><legend>Выберите услуги</legend><div id="service-options" class="stack"></div></fieldset>`;
export const step4 = `<h2>Проверьте данные</h2><div id="review" class="stack"></div>`;
export const confirmation = `<section class="panel"><p class="eyebrow">Успешно</p><h1>Бронирование оформлено</h1><div id="booking-result"></div><div class="actions"><a class="button" data-route href="/my-bookings">Мои бронирования</a><a class="button secondary" data-route href="/spaces">В каталог</a></div></section>`;
export const history = `<h1>Мои бронирования</h1><div id="bookings-list" class="grid"></div>`;
export const notFound = `<section class="panel"><h1>404 — Страница не найдена</h1><a class="button" data-route href="/">На главную</a></section>`;
export const card = ()=>{const el=document.createElement('article');el.className='space-card stack';el.innerHTML='<div class="thumb">Помещение</div><h2></h2><p class="muted"></p><p class="price"></p><a class="button" data-route>Подробнее</a>';return el};
