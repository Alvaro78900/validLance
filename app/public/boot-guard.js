// Vigilante de arranque: si la app no ha arrancado en 15 segundos, enseña un mensaje en vez de una pantalla en blanco.
// Va aparte (sin módulos) para que funcione aunque falle todo lo demás.
(function () {
  'use strict';
  function check() {
    if (document.documentElement.getAttribute('data-ready') === '1') return;
    var box = document.getElementById('boot-fail');
    if (box) box.hidden = false;
  }
  window.setTimeout(check, 15000);
})();
