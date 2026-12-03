(function () {
  if (new URLSearchParams(location.search).get('sent') === '1') {
    var ok = document.querySelector('.sent-ok');
    var form = document.querySelector('.apply-form form');
    if (ok) ok.hidden = false;
    if (form) form.hidden = true;
  }
  var files = document.querySelectorAll('.apply-form input[type=file]');
  files.forEach(function (inp) {
    inp.addEventListener('change', function () {
      var f = inp.files[0];
      inp.setCustomValidity(f && f.size > 5 * 1024 * 1024 ? 'Please upload a file under 5 MB.' : '');
    });
  });
  var status = document.querySelector('.apply-form select[name=Status]');
  var letter = document.querySelector('.apply-form input[name="Lecturer letter"]');
  if (status && letter) status.addEventListener('change', function () {
    letter.required = /attachment/i.test(status.value);
  });
})();
(function () {
  var role = new URLSearchParams(location.search).get('role');
  var sel = document.querySelector('.apply-form select[name=Role]');
  if (role && sel) [].forEach.call(sel.options, function (o) { if (o.text === role) sel.value = o.value || o.text; });
})();
