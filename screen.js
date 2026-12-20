// The root element includes both the WebGL canvas and the touch controls.
(() => {
  const root = document.documentElement;
  const buttons = document.querySelectorAll('.screen-toggle');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const touch = navigator.maxTouchPoints || 'ontouchstart' in window || matchMedia('(any-pointer: coarse)').matches;
  if (!touch && !new URLSearchParams(location.search).has('touch')) return;

  const standard = root.requestFullscreen && document.fullscreenEnabled !== false;
  const supported = standard || (root.webkitRequestFullscreen && document.webkitFullscreenEnabled !== false);
  if (!supported && (!ios || installed)) return;

  const active = () => document.fullscreenElement || document.webkitFullscreenElement;
  function refresh() {
    for (const button of buttons) {
      button.hidden = false;
      button.textContent = !supported ? 'Jak ukryć pasek?' : active() ? 'Wróć do okna' : 'Pełny ekran';
      if (supported) button.setAttribute('aria-pressed', !!active());
      else button.setAttribute('aria-haspopup', 'dialog');
    }
  }

  function help() {
    if (document.querySelector('#screen-title')) return;
    const safari = ios && !installed && !active();
    const dialog = document.createElement('dialog');
    dialog.className = 'game-dialog';
    dialog.setAttribute('aria-labelledby', 'screen-title');
    dialog.innerHTML = safari ? `
      <h2 id="screen-title">Więcej miejsca na grę</h2>
      <p>W Safari stuknij ikonę menu strony przy adresie, potem <b>Więcej (…)</b> i <b>Ukryj pasek narzędzi</b>.</p>
      <p>Chcesz grać bez paska za każdym razem? Wróć do wyboru gry i wybierz <b>Dodaj do ekranu</b>. Tam też przeniesiesz wyniki.</p>` : `
      <h2 id="screen-title">Pełny ekran</h2>
      <p>Przeglądarka nie pozwoliła zmienić widoku. Spróbuj ponownie w osobnej karcie lub wróć do gry.</p>`;
    dialog.innerHTML += '<form method="dialog"><button autofocus>Zamknij</button></form>';
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }

  async function toggle() {
    if (!supported) return help();
    try {
      if (active()) {
        if (standard) await document.exitFullscreen();
        else await document.webkitExitFullscreen();
      } else if (standard) {
        await root.requestFullscreen({ navigationUI: 'hide' });
      } else {
        await root.webkitRequestFullscreen();
      }
    } catch {
      help();
    }
  }

  for (const button of buttons) button.addEventListener('click', toggle);
  document.addEventListener('fullscreenchange', refresh);
  document.addEventListener('webkitfullscreenchange', refresh);
  if (!standard) document.addEventListener('webkitfullscreenerror', help);
  refresh();
})();
