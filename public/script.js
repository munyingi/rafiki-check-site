(function () {
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var form = document.getElementById("join");
  if (!form) return;
  var msg = document.getElementById("form-msg");
  var btn = document.getElementById("join-btn");

  function show(text) { msg.textContent = text; }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { show("Please enter a valid email address."); return; }
    if (!form.consent.checked) { show("Please tick the box to agree to the early access email."); return; }

    btn.disabled = true;
    show("Adding you…");
    try {
      var res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email,
          country: form.country.value,
          consent: true,
          website: form.website.value
        })
      });
      var data = await res.json().catch(function () { return {}; });
      if (res.ok) {
        form.reset();
        show(data.message || "You're on the list. We'll email your invite.");
      } else {
        show(data.message || "Something went wrong. Please try again.");
      }
    } catch (err) {
      show("Couldn't connect. Please check your internet and try again.");
    } finally {
      btn.disabled = false;
    }
  });
})();
