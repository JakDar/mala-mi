// Register on direct game visits as well as in the catalog.
(() => {
  const status = document.getElementById('offline');
  function report(message) {
    if (status) status.textContent = message;
  }
  if (!('serviceWorker' in navigator)) {
    report('W tej przeglądarce do gry potrzebujesz internetu.');
    return;
  }
  report('Pobieram obie gry…');
  const failed = () => report('Gry działają online. Odśwież stronę, żeby pobrać je na później.');
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(registration => {
    const pending = registration.installing;
    if (pending && !registration.active) {
      pending.addEventListener('statechange', () => {
        if (pending.state === 'redundant' && !registration.active) failed();
      });
    }
    return navigator.serviceWorker.ready;
  }).then(() => report('✓ Możesz grać bez internetu.'), failed);
})();
