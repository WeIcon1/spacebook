export function matchRoute(path) {
  const routes = [
    ['home', /^\/$/],
    ['catalog', /^\/spaces\/?$/],
    ['detail', /^\/spaces\/([1-9]\d*)\/?$/],
    ['booking', /^\/booking\/([1-9]\d*)\/([1-4])\/?$/],
    ['confirmation', /^\/confirmation\/([1-9]\d*)\/?$/],
    ['history', /^\/my-bookings\/?$/],
  ];

  for (const [name, pattern] of routes) {
    const match = pattern.exec(path);
    if (match) return { name, id: Number(match[1]), step: Number(match[2]) };
  }
  return { name: 'notFound' };
}

export function startRouter(render) {
  let revision = 0;

  function show(state) {
    const currentRevision = ++revision;
    render(matchRoute(location.pathname), {
      navigate,
      state,
      isCurrent: () => currentRevision === revision,
    });
  }

  function navigate(url, { replace = false, state = null } = {}) {
    if (replace) history.replaceState(null, '', url);
    else if (url !== location.pathname + location.search + location.hash) {
      history.pushState(null, '', url);
    }
    show(state);
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-route][href]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

    const url = new URL(link.href);
    if (url.origin !== location.origin) return;
    event.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  });

  window.addEventListener('popstate', () => show());
  show();
}
