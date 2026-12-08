/* «Desconecta para Conectar» – lógica de la plataforma. Los datos se guardan solo en este dispositivo. */
(function () {
  'use strict';
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  var D = window.DC;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---------- almacenamiento seguro
  var mem = {};
  function get(k, d) { try { var v = localStorage.getItem('dc_' + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } }
  function set(k, v) { mem[k] = v; try { localStorage.setItem('dc_' + k, JSON.stringify(v)); } catch (e) {} }
  function del(k) { delete mem[k]; try { localStorage.removeItem('dc_' + k); } catch (e) {} }

  // ---------- utilidades
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(m) { m = Math.round(m); var h = Math.floor(m / 60), r = m % 60; return h ? (h + ' h ' + r + ' min') : (r + ' min'); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function hoy() { return iso(new Date()); }
  function diasAtras(n) { var d = new Date(); d.setDate(d.getDate() - n); return d; }
  function fechaLarga(s) { var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); return d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function toast(t) { $$('.toast').forEach(function (x) { x.remove(); }); var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }

  // ---------- enlaces a formularios
  $$('[data-form]').forEach(function (a) { a.href = D.forms[a.dataset.form]; });

  // ---------- navegación
  var ICON = {
    inicio: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    aprende: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
    test: '<path d="M9 3h6v3H9zM6 5h3M15 5h3v16H6V5"/><path d="M9 12l2 2 4-4"/>',
    registro: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    retos: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
    ayuda: '<path d="M12 21s-8-5-8-11a5 5 0 0 1 8-4 5 5 0 0 1 8 4c0 6-8 11-8 11z"/>'
  };
  var TABS = [['inicio', 'Inicio'], ['test', 'Test'], ['registro', 'Registro'], ['retos', 'Retos'], ['ayuda', 'Ayuda']];
  var TOP = [['inicio', 'Inicio'], ['aprende', 'Aprende'], ['test', 'Test'], ['registro', 'Registro'], ['retos', 'Retos'], ['ayuda', 'Ayuda']];
  function svg(id) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[id] + '</svg>'; }
  $('#nav').innerHTML = TABS.map(function (t) { return '<a href="#' + t[0] + '" data-t="' + t[0] + '">' + svg(t[0]) + t[1] + '</a>'; }).join('');
  $('#topnav').innerHTML = TOP.map(function (t) { return '<a href="#' + t[0] + '" data-t="' + t[0] + '">' + t[1] + '</a>'; }).join('');

  var TITLES = { inicio: 'Inicio', aprende: 'Aprende', test: 'Test', registro: 'Registro', retos: 'Retos', ayuda: 'Ayuda', acerca: 'Sobre el proyecto' };
  function route() {
    var id = (location.hash || '#inicio').slice(1);
    if (id === 'privacidad') id = 'acerca';
    if (!TITLES[id]) id = 'inicio';
    $$('main>section').forEach(function (s) { s.classList.toggle('hide', s.id !== id); });
    $$('#nav a, #topnav a').forEach(function (a) {
      var on = a.dataset.t === id || (id === 'aprende' && a.dataset.t === 'inicio' && a.parentNode.id === 'nav') || (id === 'acerca' && a.dataset.t === 'inicio' && a.parentNode.id === 'nav');
      a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = TITLES[id] + ' · Desconecta para Conectar';
    var R = { inicio: renderInicio, aprende: renderAprende, test: renderTest, registro: renderRegistro, retos: renderRetos, ayuda: renderAyuda, acerca: renderAcerca };
    R[id]();
    if (location.hash === '#privacidad') { var p = $('#privacidad'); if (p) p.scrollIntoView(); } else window.scrollTo(0, 0);
    var dd = $('#dd'); if (dd) dd.remove();
  }
  window.addEventListener('hashchange', route);

  // ---------- perfil, menú y bienvenida
  function renderUser() {
    var u = get('user', null);
    $('#userbox').innerHTML = (u ? '<span aria-label="Sesión iniciada como ' + esc(u.alias) + '">👤 ' + esc(u.alias) + '</span>' : '<button class="pill" id="entrar">Crear perfil</button>') +
      '<button class="menu-btn" id="mbtn" aria-label="Menú de la cuenta" aria-haspopup="true" aria-expanded="false">&#9776;</button>';
    if (!u) $('#entrar').onclick = function () { perfil(); };
    $('#mbtn').onclick = function (e) { e.stopPropagation(); menu(); };
    $('#saludo').textContent = u ? 'Hola, ' + u.alias : 'Hola';
  }
  function menu() {
    var d = $('#dd'); if (d) { d.remove(); $('#mbtn').setAttribute('aria-expanded', 'false'); return; }
    var u = get('user', null);
    d = document.createElement('div'); d.id = 'dd'; d.className = 'dd'; d.setAttribute('role', 'menu');
    d.innerHTML = '<div class="hd">' + (u ? 'Sesión: ' + esc(u.alias) + ' · ' + u.edad + ' años' : 'Aún no tienes perfil') + '</div>' +
      '<button role="menuitem" data-m="perfil">👤 ' + (u ? 'Editar mi perfil' : 'Crear perfil') + '</button>' +
      '<a role="menuitem" href="#registro">🎯 Meta diaria: ' + meta() + ' h</a>' +
      '<a role="menuitem" href="#aprende">📚 Aprende</a>' +
      '<a role="menuitem" href="' + D.forms.diag + '" target="_blank" rel="noopener">📝 Encuesta de diagnóstico</a>' +
      '<a role="menuitem" href="' + D.forms.sat + '" target="_blank" rel="noopener">⭐ Encuesta de satisfacción</a>' +
      '<button role="menuitem" data-m="exportar">💾 Guardar copia de mis datos</button>' +
      '<button role="menuitem" data-m="importar">📂 Restaurar copia</button>' +
      '<a role="menuitem" href="#acerca">ℹ️ Sobre el proyecto y privacidad</a>' +
      '<button role="menuitem" data-m="borrar">🗑 Borrar mis datos</button>' +
      (u ? '<button role="menuitem" data-m="salir">↩ Cerrar sesión</button>' : '');
    document.body.appendChild(d); $('#mbtn').setAttribute('aria-expanded', 'true');
    var first = d.querySelector('button,a'); if (first) first.focus();
    $$('[data-m]', d).forEach(function (b) {
      b.addEventListener('click', function () {
        var m = b.dataset.m; d.remove();
        if (m === 'perfil') perfil(u);
        if (m === 'exportar') exportar();
        if (m === 'importar') importar();
        if (m === 'salir' && confirm('¿Cerrar sesión? Tus registros se mantienen en este dispositivo.')) { del('user'); renderUser(); route(); }
        if (m === 'borrar' && confirm('¿Borrar todos tus registros, retos, resultados y logros de este dispositivo? No se puede deshacer.')) {
          ['user', 'reg', 'retos', 'test', 'meta', 'logros', 'enfoque', 'onb'].forEach(del); renderUser(); route(); toast('Datos borrados');
        }
      });
    });
    $$('a', d).forEach(function (a) { a.addEventListener('click', function () { d.remove(); }); });
  }
  document.addEventListener('click', function (e) { var d = $('#dd'); if (d && !d.contains(e.target)) { d.remove(); var b = $('#mbtn'); if (b) b.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var d = $('#dd'); if (d) { d.remove(); $('#mbtn').focus(); } if ($('#modal').innerHTML) cerrarModal(); } });

  function abrirModal(html) {
    var m = $('#modal'); m.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><div class="card">' + html + '</div></div>';
    var f = m.querySelector('input,button'); if (f) setTimeout(function () { f.focus(); }, 30);
    return m;
  }
  function cerrarModal() { $('#modal').innerHTML = ''; }

  function perfil(prev) {
    var m = abrirModal('<h2 id="pT">' + (prev ? 'Editar mi perfil' : 'Crea tu perfil') + '</h2>' +
      '<p style="font-size:14px">Solo pedimos un alias y tu edad. No uses tu nombre completo.</p>' +
      '<div class="row"><label for="pA">Alias</label><input id="pA" maxlength="20" placeholder="Ej.: Cami" autocomplete="nickname" value="' + (prev ? esc(prev.alias) : '') + '"></div>' +
      '<div class="row"><label for="pE">Edad</label><input id="pE" type="number" min="15" max="24" inputmode="numeric" style="width:90px" value="' + (prev ? prev.edad : '') + '"></div>' +
      '<label class="chk hide" id="pM"><input type="checkbox" id="pMc"> Mi padre, madre o apoderado autorizó que use esta plataforma (obligatorio para menores de 18 años).</label>' +
      '<label class="chk"><input type="checkbox" id="pD"' + (prev ? ' checked' : '') + '> Acepto que mis datos se usen solo para fines del proyecto, según la Ley N.° 29733. <a href="#acerca" id="pPriv">Ver privacidad</a></label>' +
      '<div class="wrap mt"><button class="btn" id="pOk">Guardar</button><button class="btn2" id="pNo">Cancelar</button></div>');
    m.querySelector('.modal').setAttribute('aria-labelledby', 'pT');
    var e = $('#pE');
    e.oninput = function () { $('#pM').classList.toggle('hide', !(+e.value && +e.value < 18)); };
    e.oninput();
    if (prev && prev.edad < 18) $('#pMc').checked = true;
    $('#pPriv').onclick = cerrarModal;
    $('#pNo').onclick = cerrarModal;
    $('#pOk').onclick = function () {
      var a = $('#pA').value.trim(), ed = +e.value;
      if (!a) return toast('Escribe un alias');
      if (!(ed >= 15 && ed <= 24)) return toast('La plataforma es para jóvenes de 15 a 24 años');
      if (ed < 18 && !$('#pMc').checked) return toast('Falta la autorización de tu apoderado');
      if (!$('#pD').checked) return toast('Debes aceptar el uso de datos');
      set('user', { alias: a, edad: ed }); cerrarModal(); renderUser(); toast(prev ? 'Perfil actualizado' : 'Perfil creado'); logrosCheck(); route();
    };
  }

  var ONB = [
    ['📱', 'Bienvenido a Desconecta', 'Una herramienta gratuita para que tú decidas cuánto tiempo pasas en redes. No se trata de prohibirlas, sino de usarlas mejor.'],
    ['📊', 'Mide y compara', 'Anota cada día tu tiempo en redes (tu celular ya lo mide) y mira tu avance en el gráfico semanal.'],
    ['🏆', 'Retos y ayuda', 'Haz el test, acepta retos de 7 días y, si lo necesitas, encuentra orientación psicológica gratuita.']
  ];
  function bienvenida(i) {
    i = i || 0; var s = ONB[i];
    abrirModal('<div class="onb-ico" aria-hidden="true">' + s[0] + '</div><h2 style="text-align:center">' + s[1] + '</h2><p style="text-align:center">' + s[2] + '</p>' +
      '<div class="onb-dots" aria-hidden="true">' + ONB.map(function (_, j) { return '<i class="' + (j === i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="wrap" style="justify-content:center"><button class="btn" id="oNext">' + (i < ONB.length - 1 ? 'Siguiente' : 'Crear mi perfil') + '</button><button class="btn3" id="oSkip">Omitir</button></div>');
    $('#oNext').onclick = function () { if (i < ONB.length - 1) bienvenida(i + 1); else { set('onb', 1); perfil(); } };
    $('#oSkip').onclick = function () { set('onb', 1); cerrarModal(); };
  }

  function exportar() {
    var data = {}; ['user', 'reg', 'retos', 'test', 'meta', 'logros', 'enfoque'].forEach(function (k) { var v = get(k, null); if (v !== null) data[k] = v; });
    var blob = new Blob([JSON.stringify({ app: 'desconecta', v: 1, fecha: hoy(), data: data }, null, 1)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'desconecta-copia-' + hoy() + '.json'; document.body.appendChild(a); a.click(); a.remove();
    toast('Copia descargada');
  }
  function importar() {
    var i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = function () {
      var f = i.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () {
        try { var j = JSON.parse(r.result); if (j.app !== 'desconecta' || !j.data) throw 0; Object.keys(j.data).forEach(function (k) { set(k, j.data[k]); }); renderUser(); route(); toast('Datos restaurados'); }
        catch (e) { toast('El archivo no es una copia válida'); }
      };
      r.readAsText(f);
    };
    i.click();
  }

  // ---------- registro de horas
  var REDES = ['TikTok', 'Instagram', 'Facebook', 'WhatsApp', 'YouTube', 'Otras'];
  function reg() { return get('reg', {}); }
  function meta() { return get('meta', 3); }
  function totalDia(d) { var r = reg()[d]; return r ? Object.keys(r).reduce(function (a, k) { return a + r[k]; }, 0) : 0; }
  function racha() {
    var n = 0, mt = meta() * 60, all = reg();
    for (var i = 0; i < 365; i++) { var k = iso(diasAtras(i)); if (!all[k]) { if (i === 0) continue; break; } if (totalDia(k) <= mt) n++; else break; }
    return n;
  }
  function promedio(desde, hasta) { var v = []; for (var i = desde; i <= hasta; i++) { var t = totalDia(iso(diasAtras(i))); if (t) v.push(t); } return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : 0; }

  function renderRegistro() {
    var f = $('#rFecha'); if (!f.value) f.value = hoy(); f.max = hoy();
    function cargar() {
      var r = reg()[f.value] || {};
      $('#rRedes').innerHTML = REDES.map(function (n) {
        var v = r[n] || 0;
        return '<div class="row"><span id="l-' + n + '">' + n + '</span><span><input type="number" min="0" max="24" data-r="' + n + '" data-u="h" value="' + (Math.floor(v / 60) || '') + '" placeholder="0" aria-labelledby="l-' + n + '" aria-label="horas"> h <input type="number" min="0" max="59" data-r="' + n + '" data-u="m" value="' + (v % 60 || '') + '" placeholder="0" aria-label="minutos de ' + n + '"> min</span></div>';
      }).join('');
      $$('#rRedes input').forEach(function (i) { i.oninput = tot; }); tot();
    }
    function leer() { var o = {}; REDES.forEach(function (n) { var h = +$('[data-r="' + n + '"][data-u="h"]').value || 0, m = +$('[data-r="' + n + '"][data-u="m"]').value || 0; if (h || m) o[n] = Math.max(0, h * 60 + m); }); return o; }
    function tot() { var o = leer(); $('#rTotal').textContent = fmt(Object.keys(o).reduce(function (a, k) { return a + o[k]; }, 0)); }
    f.onchange = cargar; cargar();
    $('#regForm').onsubmit = function (e) {
      e.preventDefault();
      var o = leer(), t = Object.keys(o).reduce(function (a, k) { return a + o[k]; }, 0);
      if (t > 24 * 60) return toast('El total no puede superar 24 horas');
      if (f.value > hoy()) return toast('No puedes registrar días futuros');
      var all = reg(); if (t) all[f.value] = o; else delete all[f.value]; set('reg', all);
      toast(t ? 'Registro guardado' : 'Registro eliminado'); logrosCheck(); graficos();
    };
    var mi = $('#meta'); mi.value = meta();
    mi.onchange = function () { var v = Math.round(+mi.value * 2) / 2; if (v >= 0.5 && v <= 12) { set('meta', v); mi.value = v; graficos(); toast('Meta actualizada: ' + v + ' h'); } else mi.value = meta(); };
    $('#csvBtn').onclick = csv;
    graficos();
  }
  function graficos() {
    var ds = []; for (var i = 6; i >= 0; i--) ds.push(diasAtras(i));
    var vals = ds.map(function (d) { return totalDia(iso(d)); }), mt = meta() * 60, mx = Math.max(mt * 1.3, Math.max.apply(null, vals), 60);
    var L = 'DLMMJVS';
    $('#chart').innerHTML = '<div class="meta" style="bottom:' + (mt / mx * 100) + '%"><em>meta ' + meta() + ' h</em></div>' +
      vals.map(function (v) { return '<div class="b ' + (v > mt ? 'over' : '') + '" style="height:' + (v / mx * 100) + '%"><span>' + (v ? (v / 60).toFixed(1).replace('.', ',') : '') + '</span></div>'; }).join('');
    $('#chart').setAttribute('aria-label', 'Horas por día en los últimos 7 días: ' + ds.map(function (d, i) { return d.toLocaleDateString('es-PE', { weekday: 'long' }) + ' ' + (vals[i] ? fmt(vals[i]) : 'sin registro'); }).join(', '));
    $('#days').innerHTML = ds.map(function (d) { return '<span>' + L[d.getDay()] + '<br>' + d.getDate() + '</span>'; }).join('');
    var con = vals.filter(function (v) { return v > 0; }), prom = promedio(0, 6), pp = promedio(7, 13);
    var txt = con.length ? 'Promedio: <b>' + fmt(prom) + '</b> por día (' + con.length + ' día' + (con.length > 1 ? 's' : '') + ' registrado' + (con.length > 1 ? 's' : '') + ').' : 'Aún no tienes registros esta semana.';
    if (con.length && pp) { var df = prom - pp; txt += ' <b style="color:' + (df <= 0 ? '#0F5257' : '#B4462F') + '">' + (df <= 0 ? '−' : '+') + fmt(Math.abs(df)) + '</b> respecto a la semana anterior.'; }
    $('#resumen').innerHTML = txt;
    // por red
    var sum = {}; ds.forEach(function (d) { var r = reg()[iso(d)] || {}; Object.keys(r).forEach(function (k) { sum[k] = (sum[k] || 0) + r[k]; }); });
    var keys = Object.keys(sum).sort(function (a, b) { return sum[b] - sum[a]; }), top = keys.length ? sum[keys[0]] : 1;
    $('#porRed').innerHTML = keys.length ? keys.map(function (k) { return '<div class="hbar"><span>' + k + '</span><div><i style="width:' + (sum[k] / top * 100) + '%"></i></div><b>' + fmt(sum[k]) + '</b></div>'; }).join('') +
      '<p class="muted mt">La red en la que más tiempo pasas es <b>' + keys[0] + '</b>. Prueba ponerle un límite diario desde el celular.</p>' : '<p class="muted">Cuando registres tus horas verás aquí en qué red pasas más tiempo.</p>';
    // historial
    var all = reg(), fechas = Object.keys(all).sort().reverse().slice(0, 14);
    $('#histBox').innerHTML = fechas.length ? '<table class="hist"><thead><tr><th>Día</th><th>Total</th><th>Meta</th><th></th></tr></thead><tbody>' + fechas.map(function (k) {
      var t = totalDia(k); return '<tr><td>' + fechaLarga(k) + '</td><td>' + fmt(t) + '</td><td>' + (t <= mt ? '<span class="tag">Sí</span>' : '<span class="tag c">No</span>') + '</td><td><button class="btn3" data-ed="' + k + '">Editar</button></td></tr>';
    }).join('') + '</tbody></table>' : '<p class="muted">Todavía no hay registros.</p>';
    $$('[data-ed]').forEach(function (b) { b.onclick = function () { $('#rFecha').value = b.dataset.ed; $('#rFecha').onchange(); $('#regForm').scrollIntoView({ behavior: 'smooth' }); }; });
  }
  function csv() {
    var all = reg(), fechas = Object.keys(all).sort();
    if (!fechas.length) return toast('Aún no hay registros para descargar');
    var rows = [['fecha'].concat(REDES).concat(['total_min', 'meta_min'])];
    fechas.forEach(function (k) { var r = all[k]; rows.push([k].concat(REDES.map(function (n) { return r[n] || 0; })).concat([totalDia(k), meta() * 60])); });
    var blob = new Blob(['﻿' + rows.map(function (r) { return r.join(';'); }).join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mi-registro-desconecta.csv'; document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- test
  var PREG = ['¿Revisas tus redes sociales apenas te despiertas?', '¿Usas el celular en la cama antes de dormir?', '¿Pasas en redes más tiempo del que habías planeado?', '¿Revisas tus redes mientras estudias o haces tareas?', '¿Te sientes inquieto si no puedes revisar tus redes?', '¿Has dormido menos de lo necesario por estar conectado?', '¿Te comparas con lo que publican otras personas?', '¿Has intentado reducir tu tiempo en redes sin lograrlo?', '¿Dejas de compartir con tu familia o amigos por estar en el celular?', '¿Abres tus redes cuando te aburres, sin un motivo concreto?'];
  var OPC = ['Nunca', 'Casi nunca', 'A veces', 'Casi siempre', 'Siempre'];
  var tq = 0, tr = [];
  function nivel(p) {
    return p <= 20 ? ['Uso equilibrado', 'Tus hábitos digitales están en equilibrio. Sigue registrando tu tiempo para mantenerlo.', 'tag']
      : p <= 35 ? ['Uso que conviene vigilar', 'Hay hábitos que podrían afectar tu descanso o tus estudios. Te recomendamos empezar un reto.', 'tag c']
        : ['Uso excesivo', 'Las redes ocupan mucho de tu tiempo y podrían estar afectando tu bienestar. Prueba los retos y, si te sientes mal, revisa la sección Ayuda.', 'tag c'];
  }
  function renderTest() {
    var b = $('#testBox');
    if (tq >= PREG.length) {
      var p = tr.reduce(function (a, c) { return a + c + 1; }, 0), n = nivel(p);
      var h = get('test', null); var hist = (h && h.hist) || (h && h.p ? [{ p: h.p, fecha: h.fecha }] : []);
      hist.unshift({ p: p, fecha: hoy() }); hist = hist.slice(0, 10);
      set('test', { p: p, fecha: hoy(), hist: hist }); logrosCheck();
      var alto = tr.map(function (v, i) { return [v, i]; }).filter(function (x) { return x[0] >= 3; }).map(function (x) { return PREG[x[1]]; });
      b.innerHTML = '<span class="k">Tu resultado</span><div class="big">' + p + ' / 50</div><p><span class="' + n[2] + '">' + n[0] + '</span></p><p>' + n[1] + '</p>' +
        (alto.length ? '<p class="muted"><b>Hábitos para trabajar:</b></p><ul class="steps">' + alto.slice(0, 4).map(function (q) { return '<li>' + q + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="wrap"><a class="btn" href="#retos">Ver retos</a>' + (p > 35 ? '<a class="btn2" href="#ayuda">Ir a Ayuda</a>' : '') + '<button class="btn2" id="tAg">Repetir test</button></div>';
      $('#tAg').onclick = function () { tq = 0; tr = []; renderTest(); };
      testHist(); return;
    }
    b.innerHTML = '<p>Pregunta ' + (tq + 1) + ' de ' + PREG.length + '</p><div class="bar" role="progressbar" aria-valuenow="' + tq + '" aria-valuemin="0" aria-valuemax="10" aria-label="Avance del test"><i style="width:' + (tq / PREG.length * 100) + '%"></i></div>' +
      '<h2 style="color:var(--ink);margin-top:12px" id="tq">' + PREG[tq] + '</h2><div role="radiogroup" aria-labelledby="tq">' +
      OPC.map(function (o, i) { return '<button class="opt ' + (tr[tq] === i ? 'sel' : '') + '" role="radio" aria-checked="' + (tr[tq] === i) + '" data-i="' + i + '">' + o + '</button>'; }).join('') + '</div>' +
      '<div class="wrap mt"><button class="btn2" id="tAnt" ' + (tq ? '' : 'disabled') + '>Anterior</button><button class="btn" id="tSig" ' + (tr[tq] === undefined ? 'disabled' : '') + '>' + (tq === PREG.length - 1 ? 'Ver resultado' : 'Siguiente') + '</button></div>';
    $$('.opt', b).forEach(function (x) { x.onclick = function () { tr[tq] = +x.dataset.i; if (tq < PREG.length - 1) { tq++; } renderTest(); var s = $('#tSig'); if (s && !s.disabled) s.focus(); }; });
    $('#tAnt').onclick = function () { tq--; renderTest(); };
    $('#tSig').onclick = function () { tq++; renderTest(); };
    testHist();
  }
  function testHist() {
    var h = get('test', null), hist = (h && h.hist) || (h && h.p ? [{ p: h.p, fecha: h.fecha }] : []);
    $('#testHist').innerHTML = '<span class="k">Mis resultados anteriores</span>' + (hist.length ? '<table class="hist"><tbody>' + hist.map(function (x) { var n = nivel(x.p); return '<tr><td>' + fechaLarga(x.fecha) + '</td><td><b>' + x.p + '</b> / 50</td><td><span class="' + n[2] + '">' + n[0] + '</span></td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">Cuando completes el test, aquí verás tu evolución.</p>');
  }

  // ---------- retos
  function renderRetos() {
    var st = get('retos', {});
    $('#retosBox').innerHTML = D.retos.map(function (rt) {
      var r = st[rt.id], done = r ? r.dias.filter(Boolean).length : 0, comp = retoComp(rt.id);
      return '<div class="card"><div class="row" style="margin-top:0"><h3>' + rt.t + '</h3><span class="' + (r ? 'tag' : 'tag c') + '">' + (r ? (done === 7 ? '¡Completado!' : 'En curso') : (comp ? 'Completado ' + comp + (comp > 1 ? ' veces' : ' vez') : 'Nuevo')) + '</span></div><p>' + rt.d + '</p>' +
        (r ? '<div class="dots" role="group" aria-label="Días cumplidos">' + r.dias.map(function (v, i) { return '<button class="' + (v ? 'on' : '') + '" data-r="' + rt.id + '" data-d="' + i + '" aria-pressed="' + v + '" aria-label="Día ' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div><div class="bar"><i style="width:' + (done / 7 * 100) + '%"></i></div><p class="muted">' + done + ' de 7 días · <button class="btn3" data-x="' + rt.id + '">' + (done === 7 ? 'Terminar y archivar' : 'Dejar reto') + '</button></p>'
          : '<button class="btn2" data-a="' + rt.id + '">Aceptar reto</button>') + '</div>';
    }).join('');
    $$('[data-a]').forEach(function (b) { b.onclick = function () { var s = get('retos', {}); s[b.dataset.a] = { inicio: hoy(), dias: [false, false, false, false, false, false, false] }; set('retos', s); toast('¡Reto aceptado!'); renderRetos(); }; });
    $$('[data-d]').forEach(function (b) {
      b.onclick = function () {
        var s = get('retos', {}), r = s[b.dataset.r]; r.dias[+b.dataset.d] = !r.dias[+b.dataset.d];
        if (r.dias.every(Boolean)) { toast('🏆 ¡Completaste el reto de 7 días!'); var l = get('logros', {}); l.reto = l.reto || hoy(); set('logros', l); }
        set('retos', s); renderRetos();
      };
    });
    $$('[data-x]').forEach(function (b) {
      b.onclick = function () {
        var s = get('retos', {}), r = s[b.dataset.x], c = s[b.dataset.x + '_hist'] || 0;
        if (r && r.dias.every(Boolean)) c++;
        delete s[b.dataset.x];
        if (c) s[b.dataset.x + '_hist'] = c;
        set('retos', s); renderRetos();
      };
    });
    renderLogros(); timerUI();
  }
  function retoComp(id) { var s = get('retos', {}); return (s[id + '_hist'] || 0); }

  // ---------- temporizador de enfoque
  var tm = { min: 25, left: 25 * 60, run: false, id: null, end: 0 };
  function timerUI() {
    var m = Math.floor(tm.left / 60), s = tm.left % 60;
    $('#tmTxt').textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    $('#tmGo').textContent = tm.run ? 'Pausar' : (tm.left < tm.min * 60 ? 'Continuar' : 'Empezar');
    var n = get('enfoque', 0); $('#tmCount').textContent = n ? 'Sesiones de enfoque completadas: ' + n : '';
  }
  function tick() {
    tm.left = Math.max(0, Math.round((tm.end - Date.now()) / 1000));
    if (tm.left === 0) {
      clearInterval(tm.id); tm.run = false;
      if (tm.min >= 25) { set('enfoque', get('enfoque', 0) + 1); var l = get('logros', {}); l.enfoque = l.enfoque || hoy(); set('logros', l); toast('⏱️ ¡Sesión completada! Tómate un descanso.'); }
      else toast('Pausa terminada. ¡A seguir!');
      try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) {}
      tm.left = tm.min * 60; if ($('#retos') && !$('#retos').classList.contains('hide')) renderLogros();
    }
    if ($('#tmTxt')) timerUI();
  }
  $('#tmGo').onclick = function () {
    if (tm.run) { clearInterval(tm.id); tm.run = false; }
    else { tm.end = Date.now() + tm.left * 1000; tm.run = true; tm.id = setInterval(tick, 500); }
    timerUI();
  };
  $('#tmReset').onclick = function () { clearInterval(tm.id); tm.run = false; tm.left = tm.min * 60; timerUI(); };
  $$('#tmChips .chip').forEach(function (c) {
    c.onclick = function () { if (tm.run) return toast('Pausa el temporizador para cambiar la duración'); $$('#tmChips .chip').forEach(function (x) { x.classList.remove('on'); }); c.classList.add('on'); tm.min = +c.dataset.m; tm.left = tm.min * 60; timerUI(); };
  });

  // ---------- logros
  function logrosCheck() {
    var l = get('logros', {}), all = reg(), n = Object.keys(all).length, nuevo = [];
    function on(k) { if (!l[k]) { l[k] = hoy(); nuevo.push(k); } }
    if (get('user', null)) on('perfil');
    if (n >= 1) on('reg1');
    if (n >= 7) on('reg7');
    if (racha() >= 3) on('meta3');
    if (get('test', null)) on('test');
    var pa = promedio(0, 6), pb = promedio(7, 13); if (pa && pb && pa < pb) on('baja');
    set('logros', l);
    nuevo.forEach(function (k) { var x = D.logros.filter(function (y) { return y.id === k; })[0]; if (x && k !== 'perfil') setTimeout(function () { toast(x.i + ' Logro desbloqueado: ' + x.t); }, 900); });
  }
  function renderLogros() {
    var l = get('logros', {});
    $('#badges').innerHTML = D.logros.map(function (x) { return '<div class="badge ' + (l[x.id] ? 'on' : '') + '" title="' + x.d + '"><i aria-hidden="true">' + x.i + '</i><b>' + x.t + '</b><br><span class="muted" style="font-size:12px">' + x.d + '</span><span class="sr">' + (l[x.id] ? ' (conseguido)' : ' (pendiente)') + '</span></div>'; }).join('');
  }

  // ---------- aprende
  var tema = 'Todos';
  function renderAprende() {
    $('#statsBox').innerHTML = D.stats.map(function (s) { return '<div class="stat"><b>' + s.n + '</b><span>' + s.t + '</span><br>' + (s.u ? '<a href="' + s.u + '" target="_blank" rel="noopener">' + s.s + '</a>' : '<span style="font-size:12px">' + s.s + '</span>') + '</div>'; }).join('');
    $('#chips').innerHTML = D.temas.map(function (t) { return '<button class="chip ' + (t === tema ? 'on' : '') + '" aria-pressed="' + (t === tema) + '" data-t="' + t + '">' + t + '</button>'; }).join('');
    $$('#chips .chip').forEach(function (c) { c.onclick = function () { tema = c.dataset.t; renderAprende(); }; });
    var lista = D.articulos.filter(function (a) { return tema === 'Todos' || a.tema === tema; });
    $('#artBox').innerHTML = lista.map(function (a, i) {
      return '<details class="card" data-titulo="' + esc(a.t) + '"><summary><span class="tag">' + a.tema + '</span><h3 style="display:block;margin-top:8px;color:var(--teal)">' + a.t + '</h3><p class="muted" style="margin:0">' + a.r + '</p></summary>' +
        '<div class="mt">' + a.p.map(function (p) { return '<p>' + p + '</p>'; }).join('') + '<p><b>Prueba esto:</b></p><ul class="steps">' + a.h.map(function (h) { return '<li>' + h + '</li>'; }).join('') + '</ul>' +
        '<p class="src">Fuente: ' + (a.u ? '<a href="' + a.u + '" target="_blank" rel="noopener">' + a.f + '</a>' : a.f) + '</p></div></details>';
    }).join('');
    if (pendienteArt) { var d = $('[data-titulo="' + pendienteArt + '"]'); if (d) { d.open = true; setTimeout(function () { d.scrollIntoView({ behavior: 'smooth' }); }, 60); } pendienteArt = null; }
  }
  var pendienteArt = null;
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-art]'); if (a) { pendienteArt = a.dataset.art; tema = 'Todos'; } });

  // ---------- ayuda
  var brId = null;
  function renderAyuda() {
    $('#helpBox').innerHTML = D.ayuda.map(function (h, i) {
      return '<div class="card' + (i === 0 ? ' help' : '') + '"><h3>' + h.t + '</h3><p class="muted" style="margin:0 0 6px">' + h.x + '</p><p>' + h.d + '</p><div class="wrap">' +
        h.a.map(function (a) { var ext = /^https?:/.test(a[1]); return '<a class="' + (a[2] ? 'btn' : 'btn2') + '" href="' + a[1] + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + a[0] + '</a>'; }).join('') + '</div></div>';
    }).join('');
  }
  $('#brGo').onclick = function () {
    var el = $('#breath'), b = $('#brGo');
    if (brId) { clearTimeout(brId); brId = null; el.className = 'breath'; el.textContent = 'Toca «Empezar»'; b.textContent = 'Empezar'; return; }
    b.textContent = 'Detener'; var ciclos = 0;
    (function paso(f) {
      var F = [['in', 'Inhala… 4', 4000], ['hold', 'Sostén… 4', 4000], ['', 'Exhala… 6', 6000]];
      if (f === 0 && ciclos === 4) { el.className = 'breath'; el.textContent = '¡Bien hecho!'; b.textContent = 'Empezar'; brId = null; return; }
      el.className = 'breath ' + F[f][0]; el.textContent = F[f][1];
      brId = setTimeout(function () { var n = (f + 1) % 3; if (n === 0) ciclos++; paso(n); }, F[f][2]);
    })(0);
  };

  // ---------- acerca
  function renderAcerca() { $('#fuentes').innerHTML = D.fuentes.map(function (f) { return '<li>' + f[0] + ' <a href="' + f[1] + '" target="_blank" rel="noopener">Ver fuente</a></li>'; }).join(''); }

  // ---------- inicio
  function renderInicio() {
    var t = totalDia(hoy()), mt = meta() * 60;
    $('#hoyTxt').textContent = fmt(t);
    var bar = $('#hoyBar'); bar.classList.toggle('over', t > mt); bar.querySelector('i').style.width = Math.min(100, t / mt * 100) + '%'; bar.setAttribute('aria-valuenow', Math.round(Math.min(100, t / mt * 100)));
    $('#hoyMeta').textContent = 'Meta diaria: ' + meta() + ' h' + (t ? (t > mt ? ' · Hoy superaste tu meta por ' + fmt(t - mt) + '.' : ' · Te quedan ' + fmt(mt - t) + ' dentro de tu meta.') : ' · Aún no registras el día de hoy.');
    var r = racha(); $('#racha').textContent = r ? '🔥 ' + r + ' día' + (r > 1 ? 's' : '') + ' dentro de tu meta' : ''; $('#racha').classList.toggle('hide', !r);
    var st = get('retos', {}), act = D.retos.filter(function (x) { return st[x.id] && st[x.id].dias && st[x.id].dias.filter(Boolean).length < 7; })[0];
    $('#retoActivo').innerHTML = act ? (function () { var dn = st[act.id].dias.filter(Boolean).length; return '<h3>' + act.t + '</h3><div class="bar"><i style="width:' + (dn / 7 * 100) + '%"></i></div><p class="muted">' + dn + ' de 7 días</p><a class="btn2" href="#retos">Marcar el día</a>'; })()
      : '<p>No tienes un reto activo.</p><a class="btn2" href="#retos">Elegir un reto</a>';
    var tt = get('test', null); $('#testRes').textContent = tt ? 'Tu último resultado: ' + tt.p + '/50 · ' + nivel(tt.p)[0] : '10 preguntas · 3 minutos';
    var d = new Date(), idx = (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % D.consejos.length; $('#consejo').textContent = D.consejos[idx];
  }

  // ---------- app instalable (PWA)
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
  var promptEv = null, instalada = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone || /DesconectaApp/.test(navigator.userAgent);
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); promptEv = e; if (!instalada) $('#instalar').classList.remove('hide'); });
  $('#instBtn').onclick = function () {
    if (promptEv) { promptEv.prompt(); promptEv.userChoice.then(function (r) { if (r.outcome === 'accepted') $('#instalar').classList.add('hide'); promptEv = null; }); }
    else toast('Abre el menú del navegador y elige «Instalar app» o «Agregar a pantalla de inicio»');
  };
  if (!instalada && /iphone|ipad|ipod/i.test(navigator.userAgent)) { $('#instalar').classList.remove('hide'); $('#instTxt').textContent = 'En iPhone: abre esta página en Safari, toca Compartir y luego «Agregar a pantalla de inicio».'; $('#instBtn').classList.add('hide'); }
  window.addEventListener('appinstalled', function () { $('#instalar').classList.add('hide'); toast('¡App instalada!'); });

  // ---------- arranque
  renderUser(); logrosCheck(); route();
  if (!get('onb', 0) && !get('user', null)) setTimeout(function () { bienvenida(0); }, 400);
})();
