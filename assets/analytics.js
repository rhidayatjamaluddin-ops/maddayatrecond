(() => {
  const id = document.querySelector('meta[name="ga4-measurement-id"]')?.content.trim();
  if (!/^G-[A-Z0-9]+$/.test(id ?? '')) return;

  const page = new URL(location.href);
  for (const key of [...page.searchParams.keys()]) {
    if (!/^(utm_(source|medium|campaign|id|term|content)|gclid|gbraid|wbraid)$/.test(key)) {
      page.searchParams.delete(key);
    }
  }
  page.hash = '';

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', id, { page_location: page.href, send_page_view: false });
  window.trackMaddayat = (name, fields = {}) => {
    gtag('event', name, { ...fields, page_location: page.href });
  };
  window.trackMaddayat('page_view');

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link?.hostname !== 'wa.me') return;
    const placement = link.closest('#detail') ? 'unit_details' :
      link.classList.contains('wa') ? 'floating_button' :
      link.closest('section')?.id || 'site';
    window.trackMaddayat('whatsapp_click', { placement });
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.append(script);
})();
