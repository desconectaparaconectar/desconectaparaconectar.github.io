// App instalable (PWA) para «Desconecta para Conectar»
(function () {
  function add(tag, attrs) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); document.head.appendChild(e); }
  add('link', { rel: 'manifest', href: 'manifest.json' });
  add('meta', { name: 'theme-color', content: '#0F5257' });
  add('link', { rel: 'apple-touch-icon', href: 'apple-touch-icon.png' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Desconecta' });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  var ref = document.getElementById('fDiag');
  var after = ref ? ref.closest('.card') : null;
  var card = document.createElement('div');
  card.className = 'card hide'; card.id = 'instalar';
  card.style.cssText = 'margin-top:14px;border-left:5px solid var(--mint)';
  card.innerHTML = '<span class="k">App para tu celular</span><p id="instTxt">Instala «Desconecta» en tu celular: se abre desde la pantalla de inicio, a pantalla completa, y funciona sin internet.</p><button class="btn" id="instBtn">Instalar app</button>';
  if (after) after.parentNode.insertBefore(card, after);
  var btn = card.querySelector('#instBtn'), promptEv = null;
  var instalada = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  function aviso(t) { var d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); promptEv = e; if (!instalada) card.classList.remove('hide'); });
  btn.onclick = function () {
    if (promptEv) { promptEv.prompt(); promptEv.userChoice.then(function (r) { if (r.outcome === 'accepted') card.classList.add('hide'); promptEv = null; }); }
    else aviso('Abre el menú del navegador y elige «Instalar app» o «Agregar a pantalla de inicio»');
  };
  if (!instalada && /iphone|ipad|ipod/i.test(navigator.userAgent)) {
    card.classList.remove('hide');
    card.querySelector('#instTxt').textContent = 'En iPhone: abre esta página en Safari, toca Compartir y luego «Agregar a pantalla de inicio».';
    btn.classList.add('hide');
  }
  window.addEventListener('appinstalled', function () { card.classList.add('hide'); aviso('¡App instalada!'); });
})();
