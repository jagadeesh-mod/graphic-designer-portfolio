// Copy the email address
document.querySelectorAll('[data-copy]').forEach(function (b) {
  var label = b.textContent;
  b.addEventListener('click', function () {
    navigator.clipboard.writeText(b.dataset.copy).then(function () {
      b.textContent = 'Copied'; setTimeout(function () { b.textContent = label; }, 1800);
    }, function () { b.textContent = 'Press and hold the address to copy it'; });
  });
});
// Type tester: grow with the text
document.querySelectorAll('.tester textarea').forEach(function (t) {
  function grow() { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  t.addEventListener('input', grow); addEventListener('resize', grow);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(grow);
});
