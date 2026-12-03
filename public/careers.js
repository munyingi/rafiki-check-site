(function () {
  if (new URLSearchParams(location.search).get('sent') === '1') {
    var ok = document.querySelector('.sent-ok');
    var form = document.querySelector('.apply-form form');
    if (ok) ok.hidden = false;
    if (form) form.hidden = true;
  }
  var cv = document.querySelector('.apply-form input[type=file]');
  if (cv) cv.addEventListener('change', function () {
    var f = cv.files[0];
    cv.setCustomValidity(f && f.size > 5 * 1024 * 1024 ? 'Please upload a CV under 5 MB.' : '');
  });
})();
