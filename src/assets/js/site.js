// Menu do celular
(function () {
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  if (!btn || !menu) return;
  btn.addEventListener('click', function () {
    var aberto = menu.classList.toggle('aberto');
    btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    btn.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
  });
})();

// Tema claro / escuro
(function () {
  var btn = document.querySelector('.tema-btn');
  if (!btn) return;
  btn.addEventListener('click', function () {
    var html = document.documentElement;
    var novo = html.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro';
    html.setAttribute('data-tema', novo);
    try { localStorage.setItem('tema', novo); } catch (e) {}
  });
})();
