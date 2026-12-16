/* Aviso de cookies. Independe do app.js: funciona mesmo se as animações não carregarem.
   Sem a meta "catta-ads" ele é só informativo. Com ela (ver ADS no _src/build.py), pede permissão
   e só então carrega a tag do Google Ads, que conta cada conversa aberta no WhatsApp ou pelo formulário. */
(() => {
  const ADS = document.querySelector('meta[name="catta-ads"]')?.content;
  const KEY = ADS ? 'catta-ads' : 'catta-cookie-notice';
  const lang = (location.pathname.match(/^\/(pt|es)\//) || [])[1] || 'en';
  const dict = (window.CATTA_I18N || {})[lang] || {};
  const EN = {
    'consent.text': 'This site uses no tracking cookies or analytics. It only keeps your language and that you closed this notice in your browser.',
    'consent.ads': 'May I measure whether Catta’s ads work? It uses Google Ads cookies and only runs if you accept.',
    'consent.yes': 'Accept', 'consent.no': 'Decline',
    'consent.close': 'Close', 'consent.more': 'Privacy policy', 'consent.label': 'Cookie notice',
  };
  const t = (k) => dict[k] || EN[k];

  function loadAds() {
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied', analytics_storage: 'denied' });
    gtag('js', new Date());
    gtag('config', ADS.split('/')[0]);
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ADS.split('/')[0]}`;
    document.head.append(s);
    const lead = () => gtag('event', 'conversion', { send_to: ADS });
    document.addEventListener('click', (e) => e.target.closest('a[href^="https://wa.me/"]') && lead());
    document.addEventListener('catta:lead', lead);
  }

  // "mudar minha escolha", na página de privacidade: apaga a resposta e os cookies da tag
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-consent-reset]')) return;
    try { localStorage.removeItem(KEY); } catch (err) { /* sem armazenamento */ }
    document.cookie.split('; ').map((c) => c.split('=')[0]).filter((n) => n.startsWith('_gcl')).forEach((n) => {
      ['', `; domain=${location.hostname}`].forEach((d) => (document.cookie = `${n}=; max-age=0; path=/${d}`));
    });
    location.reload();
  });

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* sem armazenamento: mostra o aviso */ }
  if (saved) {
    if (ADS && saved === 'yes') loadAds();
    return;
  }

  function show() {
    const box = document.createElement('section');
    box.className = 'consent';
    box.setAttribute('aria-label', t('consent.label'));
    const base = lang === 'en' ? '/' : `/${lang}/`;
    const buttons = ADS ? [['yes', 'consent.yes'], ['no', 'consent.no']] : [['1', 'consent.close']];
    box.innerHTML = `<p>${t(ADS ? 'consent.ads' : 'consent.text')} <a href="${base}privacy/">${t('consent.more')}</a></p>
      <div class="consent__row">${buttons.map(([v, k]) => `<button type="button" value="${v}">${t(k)}</button>`).join('')}</div>`;
    box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      try { localStorage.setItem(KEY, b.value); } catch (e) { /* sem armazenamento */ }
      if (ADS && b.value === 'yes') loadAds();
      box.remove();
    }));
    // no início do body: quem navega por teclado chega nele primeiro
    document.body.prepend(box);
  }

  // espera a abertura terminar para não disputar atenção com ela
  const body = document.body;
  if (!body.classList.contains('is-loading')) return show();
  const mo = new MutationObserver(() => {
    if (body.classList.contains('is-loading')) return;
    mo.disconnect();
    clearTimeout(fallback);
    show();
  });
  const fallback = setTimeout(() => { mo.disconnect(); show(); }, 8000);
  mo.observe(body, { attributes: true, attributeFilter: ['class'] });
})();
