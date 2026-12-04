(function () {
  var params = new URLSearchParams(location.search);
  var wrap = document.querySelector('.apply-form');
  if (!wrap) return;
  var form = wrap.querySelector('form');
  var steps = [].slice.call(form.querySelectorAll('.af-step'));
  var dots = [].slice.call(wrap.querySelectorAll('.af-progress li'));
  var back = form.querySelector('.af-back'), next = form.querySelector('.af-next'), send = form.querySelector('.af-send');
  var err = form.querySelector('.af-error');
  var cur = 0;

  if (params.get('sent') === '1') {
    wrap.querySelector('.sent-ok').hidden = false;
    form.hidden = true; wrap.querySelector('.af-progress').hidden = true;
    return;
  }

  var role = params.get('role'), sel = form.querySelector('select[name=Role]');
  if (role && sel) [].forEach.call(sel.options, function (o) { if (o.text === role) sel.value = o.value || o.text; });

  var status = form.querySelector('select[name=Status]');
  var letter = form.querySelector('input[name="Lecturer letter"]');
  function syncLetter() { letter.required = /attachment/i.test(status.value); }
  status.addEventListener('change', syncLetter);

  [].forEach.call(form.querySelectorAll('input[type=file]'), function (inp) {
    inp.addEventListener('change', function () {
      var f = inp.files[0];
      inp.setCustomValidity(f && f.size > 5 * 1024 * 1024 ? 'Please upload a file under 5 MB.' : '');
      var lab = inp.closest('.drop'); if (lab) lab.classList.toggle('has-file', !!f);
    });
  });

  function show(i) {
    cur = i;
    steps.forEach(function (s, k) { s.hidden = k !== i; });
    dots.forEach(function (d, k) { d.className = k < i ? 'done' : (k === i ? 'on' : ''); });
    back.hidden = i === 0; next.hidden = i === steps.length - 1; send.hidden = i !== steps.length - 1;
    err.hidden = true;
  }
  function valid(i) {
    syncLetter();
    var bad = [].slice.call(steps[i].querySelectorAll('input,select,textarea')).filter(function (el) { return !el.checkValidity(); });
    if (!bad.length) return true;
    err.textContent = bad[0].validationMessage || 'Please complete the required fields.';
    err.hidden = false; bad[0].focus();
    return false;
  }
  next.addEventListener('click', function () { if (valid(cur)) { show(cur + 1); wrap.scrollIntoView({ behavior: 'smooth' }); } });
  back.addEventListener('click', function () { show(cur - 1); });
  form.addEventListener('submit', function (e) {
    for (var i = 0; i < steps.length; i++) { if (!valid(i)) { e.preventDefault(); show(i); valid(i); return; } }
    send.disabled = true; send.textContent = 'Sending...';
  });
  show(0);
})();
