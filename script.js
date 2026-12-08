'use strict';

// Highlight the current section in the sidebar.
(() => {
  const links = new Map([...document.querySelectorAll('[data-nav]')].map((a) => [a.dataset.nav, a]));
  const sections = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  const mark = (id) => links.forEach((a, key) => {
    a.classList.toggle('on', key === id);
    if (key === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  const pick = () => {
    const line = window.innerHeight * 0.35;
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= line) current = s;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
    mark(current.id);
  };
  let waiting = false;
  window.addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; pick(); }); } }, { passive: true });
  window.addEventListener('resize', pick);
  pick();
})();

// Point the download buttons at the newest release files. If GitHub cannot be reached
// the buttons keep their link to the releases page.
(() => {
  const repos = { android: ['notfuz/QuickScan', /\.apk$/i], windows: ['notfuz/QuickScan-Desktop', /\.exe$/i],
    'linux-appimage': ['notfuz/QuickScan-Desktop', /\.AppImage$/i], 'linux-deb': ['notfuz/QuickScan-Desktop', /\.deb$/i],
    'mac-arm': ['notfuz/QuickScan-Desktop', /-mac-arm64\.dmg$/i], 'mac-intel': ['notfuz/QuickScan-Desktop', /-mac-x64\.dmg$/i] };
  const mb = (bytes) => (bytes / 1048576).toFixed(bytes > 10485760 ? 0 : 1) + ' MB';
  const load = async (key) => {
    const [repo, pattern] = repos[key];
    const cacheKey = 'qs.release.' + repo;
    const verKey = key.split('-')[0];
    let release = null;
    try { release = JSON.parse(sessionStorage.getItem(cacheKey)); } catch (e) { /* no cache */ }
    if (!release) {
      const res = await fetch('https://api.github.com/repos/' + repo + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error('release lookup failed');
      release = await res.json();
      try { sessionStorage.setItem(cacheKey, JSON.stringify({ tag_name: release.tag_name, assets: release.assets.map((a) => ({ name: a.name, size: a.size, browser_download_url: a.browser_download_url })) })); } catch (e) { /* storage blocked */ }
    }
    const asset = (release.assets || []).find((a) => pattern.test(a.name));
    document.querySelectorAll('[data-ver="' + verKey + '"]').forEach((el) => { el.textContent = 'Version ' + String(release.tag_name).replace(/^v/, ''); });
    if (!asset) return;
    document.querySelectorAll('[data-dl="' + key + '"]').forEach((a) => { a.href = asset.browser_download_url; });
    document.querySelectorAll('[data-size="' + key + '"]').forEach((el) => { el.textContent = '(' + mb(asset.size) + ')'; });
  };
  // Load one at a time so the shared release lookup is cached before the next button asks for it.
  (async () => { for (const key of Object.keys(repos)) { try { await load(key); } catch (e) { /* keep releases link */ } } })();
})();
