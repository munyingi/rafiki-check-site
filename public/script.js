(function () {
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var form = document.getElementById("checker");
  var input = document.getElementById("link");
  var box = document.getElementById("result");
  if (!form || !input || !box) return;

  var ICON = { bad: "✕", warn: "!", good: "✓", info: "i" };
  var HEAD = {
    no: { label: "No", line: "Serious warning signs. Don't pay, log in or share codes here." },
    maybe: { label: "Maybe", line: "No serious warning signs in our checks. That is not the same as safe. Check more before you pay." }
  };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function show(nodes) {
    box.textContent = "";
    nodes.forEach(function (n) { box.appendChild(n); });
  }

  function render(r) {
    var bar = el("div", "bar");
    bar.appendChild(document.createTextNode("🔗 "));
    bar.appendChild(el("strong", null, r.host));
    if (r.finalHost) bar.appendChild(el("span", "goes", "→ " + r.finalHost));

    var h = HEAD[r.verdict] || HEAD.maybe;
    var v = el("div", "verdict " + r.verdict);
    var top = el("div", "top");
    top.appendChild(el("span", "label", h.label));
    v.appendChild(top);
    v.appendChild(el("p", "headline", h.line));
    var ul = el("ul", "reasons");
    r.facts.forEach(function (f) {
      var li = el("li", "f-" + f.status);
      li.appendChild(el("span", "ic", ICON[f.status] || "i"));
      li.appendChild(el("span", null, f.text));
      ul.appendChild(li);
    });
    v.appendChild(ul);

    var fine = el("p", "fine", r.note + " ");
    var a = el("a", null, "Think this is wrong?");
    a.href = "/ratings-and-appeals.html";
    fine.appendChild(a);
    show([el("div", "example-tag", "Result · " + new Date(r.checkedAt).toLocaleString()), bar, v, fine]);
  }

  function check(value) {
    var btn = form.querySelector("button");
    btn.disabled = true; btn.textContent = "Checking…";
    show([el("div", "example-tag", "Checking"), el("p", "loading", "Checking public blocklists, domain records, certificate history and the page itself. This usually takes about ten seconds.")]);
    if (window.matchMedia("(max-width: 960px)").matches) box.scrollIntoView({ behavior: "smooth", block: "start" });

    fetch("/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: value })
    })
      .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok || x.j.error) throw new Error(x.j.error || "Something went wrong.");
        render(x.j);
        try { history.replaceState(null, "", "?url=" + encodeURIComponent(x.j.checked)); } catch (e) {}
      })
      .catch(function (e) {
        show([el("div", "example-tag", "Couldn't check"), el("p", "loading", e.message || "Something went wrong. Please try again.")]);
      })
      .then(function () { btn.disabled = false; btn.textContent = "Check now"; });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!v) { input.focus(); return; }
    check(v);
  });

  document.querySelectorAll('a[href="#check"]').forEach(function (a) {
    a.addEventListener("click", function () { setTimeout(function () { input.focus(); }, 350); });
  });

  var pre = new URLSearchParams(location.search).get("url");
  if (pre) { input.value = pre; check(pre); }
})();
