/* Shared by the Academy and the host. Each document supplies its own build
   fingerprint and public release file. Embedded rooms use the parent's notice. */
(() => {
  const { release, manifest } = document.currentScript.dataset;
  if (window.top !== window.self || !release || !manifest) return;

  let banner;
  let offered;
  let dismissed;
  let checking = false;
  const dismissalKey = 'incommon.update.later:' + manifest;
  try { dismissed = sessionStorage.getItem(dismissalKey); } catch {}

  // The signed-in Timekeeper opens in a native modal. The notice and its
  // controls must be in the active dialog while the rest of the page is inert.
  function placeBanner() {
    if (!banner) return;
    const dialogs = document.querySelectorAll('dialog:modal');
    const parent = dialogs[dialogs.length - 1] || document.body;
    if (banner.parentElement !== parent) parent.append(banner);
  }
  const dialogChanges = new MutationObserver(placeBanner);

  function closeBanner() {
    dialogChanges.disconnect();
    banner?.remove();
    banner = null;
    offered = null;
  }

  function offer(version) {
    if (version === release || version === dismissed) {
      closeBanner();
      return;
    }
    if (version === offered) return;
    offered = version;
    if (banner) return;

    banner = document.createElement('aside');
    const zh = document.documentElement.lang.startsWith('zh');
    banner.setAttribute('aria-label', zh ? '網站更新' : 'Site update');
    const root = banner.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      :host { all: initial; position: fixed; z-index: 2147483647;
        inset-inline: max(12px, env(safe-area-inset-left)) max(12px, env(safe-area-inset-right));
        bottom: max(12px, env(safe-area-inset-bottom)); margin-inline: auto; width: fit-content;
        max-width: calc(100% - 24px); color-scheme: dark; }
      section { box-sizing: border-box; display: flex; align-items: center; flex-wrap: wrap;
        gap: 4px 16px; padding: 8px 12px; background: #20231e; color: #faf7ef;
        border: 1px solid #878b79; border-radius: 8px; box-shadow: 0 2px 12px #0004;
        font: 16px/1.4 system-ui, sans-serif; }
      span { display: flex; gap: 4px; }
      button { min-width: 44px; min-height: 44px; padding: 0 12px; font: inherit;
        cursor: pointer; color: inherit; background: transparent; border: 0; border-radius: 4px; }
      button:first-child { color: #132318; background: #2fff8f; font-weight: 600; }
      button:focus-visible { outline: 2px solid white; outline-offset: 1px; }
    </style><section><div role="status"></div><span><button type="button"></button><button type="button"></button></span></section>`;
    const [refresh, later] = root.querySelectorAll('button');
    refresh.textContent = zh ? '重新整理' : 'Refresh';
    later.textContent = zh ? '稍後' : 'Later';
    refresh.onclick = () => location.reload();
    later.onclick = () => {
      dismissed = offered;
      try { sessionStorage.setItem(dismissalKey, dismissed); } catch {}
      closeBanner();
    };
    placeBanner();
    dialogChanges.observe(document.body, { childList: true });
    root.querySelector('[role="status"]').textContent = zh
      ? '網站已更新。重新整理即可查看。' : 'A site update is ready. Refresh to see what’s new.';
  }

  async function check() {
    if (checking || document.hidden || !navigator.onLine) return;
    checking = true;
    try {
      const response = await fetch(manifest, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(15000) });
      if (response.ok) {
        const { version } = await response.json();
        if (typeof version === 'string' && /^[0-9a-f]{20}$/.test(version)) offer(version);
      }
    } catch { /* A failed check leaves the current page usable. */ }
    finally { checking = false; }
  }

  document.addEventListener('toggle', placeBanner, true);
  document.addEventListener('close', placeBanner, true);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('offline', closeBanner);
  window.addEventListener('pageshow', check);
  window.addEventListener('online', check);
  window.addEventListener('focus', check);
  setInterval(check, 120000);
  check();
})();
