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

  function isName(v) {
    return !/[.\/:]/.test(v) && /^[a-z0-9 -]{1,63}$/i.test(v);
  }

  function chip(f) {
    var c = el("span", "flag f-" + f.status, f.text);
    return c;
  }

  function renderLookup(r) {
    var nodes = [el("div", "example-tag", "Results for “" + r.name + "”")];
    nodes.push(el("p", "lk-head", r.domains.length
      ? "Found " + r.domains.length + " address" + (r.domains.length === 1 ? "" : "es") + " out of " + r.checkedEndings + " common endings:"
      : "No addresses with this name found among " + r.checkedEndings + " common endings."));
    var ul = el("ul", "lk-list");
    r.domains.forEach(function (d) {
      var li = el("li");
      var top = el("div", "lk-row");
      var info = el("div");
      info.appendChild(el("strong", null, d.domain));
      if (d.since) info.appendChild(el("span", "lk-age", " · since " + d.since + " (" + d.age + ")"));
      top.appendChild(info);
      var b = el("button", "btn btn-ghost btn-sm", "Check");
      b.type = "button";
      b.addEventListener("click", function () { input.value = d.domain; check(d.domain); });
      top.appendChild(b);
      li.appendChild(top);
      if (d.flags.length) {
        var fl = el("div", "lk-flags");
        d.flags.forEach(function (f) { fl.appendChild(chip(f)); });
        li.appendChild(fl);
      }
      ul.appendChild(li);
    });
    nodes.push(ul);

    nodes.push(el("p", "lk-head", r.apps.length ? "Apps with this name (App Store):" : "No App Store apps found with this name."));
    if (r.apps.length) {
      var al = el("ul", "lk-list");
      r.apps.forEach(function (a) {
        var li = el("li");
        var link = el("a", null, a.name);
        link.href = a.url; link.target = "_blank"; link.rel = "noopener noreferrer";
        var strong = el("strong"); strong.appendChild(link);
        li.appendChild(strong);
        var meta = "by " + a.developer + (a.since ? " · since " + a.since.slice(0, 4) : "") +
          " · " + (a.ratings ? a.ratings.toLocaleString() + " ratings" + (a.rating ? ", " + a.rating + "★" : "") : "no ratings yet");
        li.appendChild(el("div", "lk-age", meta));
        al.appendChild(li);
      });
      nodes.push(al);
    }
    var play = el("a", null, "Search Google Play for “" + r.name + "”");
    play.href = r.playSearch; play.target = "_blank"; play.rel = "noopener noreferrer";
    var pp = el("p", "lk-head"); pp.appendChild(play); nodes.push(pp);
    nodes.push(el("p", "fine", "A quick look only. Choose Check on any address for the full check. Check that an app's developer name matches the real company."));
    show(nodes);
  }

  function lookup(value) {
    var btn = form.querySelector("button");
    btn.disabled = true; btn.textContent = "Searching…";
    show([el("div", "example-tag", "Searching"), el("p", "loading", "Looking for every address and app called “" + value + "”. This takes a few seconds.")]);
    if (window.matchMedia("(max-width: 960px)").matches) box.scrollIntoView({ behavior: "smooth", block: "start" });
    fetch("/api/lookup?q=" + encodeURIComponent(value))
      .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok || x.j.error) throw new Error(x.j.error || "Something went wrong.");
        renderLookup(x.j);
        try { history.replaceState(null, "", "?q=" + encodeURIComponent(x.j.name)); } catch (e) {}
      })
      .catch(function (e) {
        show([el("div", "example-tag", "Couldn't search"), el("p", "loading", e.message || "Something went wrong. Please try again.")]);
      })
      .then(function () { btn.disabled = false; btn.textContent = "Check now"; });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!v) { input.focus(); return; }
    if (isName(v)) lookup(v); else check(v);
  });

  document.querySelectorAll('a[href="#check"]').forEach(function (a) {
    a.addEventListener("click", function () { setTimeout(function () { input.focus(); }, 350); });
  });

  var params = new URLSearchParams(location.search);
  var pre = params.get("url"), q = params.get("q");
  if (pre) { input.value = pre; check(pre); }
  else if (q) { input.value = q; lookup(q); }
})();
