/* ANORA · candidature en 4 étapes, envoyée directement dans le Google Forms
   « ENVIE DE DEVENIR CRÉATRICE DE CONTENU ? » (réponses visibles dans l'onglet Réponses du formulaire). */
(function(){
  var ACTION = "https://docs.google.com/forms/d/e/1FAIpQLSeBm1EmQGHxyCij71jIV6C6Oo8cg5Fvvi3m8SyyZS5wNvLaQA/formResponse";
  var E = { name:"entry.877086558", birth:"entry.1498135098", langs:"entry.1560654420", social:"entry.1424661284",
            phone:"entry.659257278", tiktok:"entry.2606285", income:"entry.880892060", address:"entry.1472054144",
            nudity:"entry.880777111", more:"entry.200317690" };

  var D = window.ANORA_I18N, codes = Object.keys(D);
  var form = document.getElementById("form"), steps = [].slice.call(form.querySelectorAll(".step"));
  var sel = document.getElementById("lang"), cur = 0, lang = "en";

  /* ---------- langue ---------- */
  function pick(){
    var q = new URLSearchParams(location.search).get("lang");
    if (q && D[q]) return q;
    var nav = (navigator.languages || [navigator.language || "en"]);
    for (var i=0;i<nav.length;i++){ var c=(nav[i]||"").slice(0,2).toLowerCase(); if (D[c]) return c; }
    return "en";
  }
  function t(k){ return (D[lang] && D[lang][k]) || D.en[k] || ""; }
  function apply(c){
    lang = c; var L = D[c];
    document.documentElement.lang = c;
    document.documentElement.dir = L.dir || "ltr";
    document.title = L.title;
    document.querySelectorAll("[data-i]").forEach(function(el){ var v=t(el.getAttribute("data-i")); if (v) el.textContent=v; });
    document.querySelectorAll("[data-ph]").forEach(function(el){ el.placeholder = t(el.getAttribute("data-ph")); });
    sel.value = c;
    var u = new URL(location.href); u.searchParams.set("lang", c); history.replaceState(null, "", u);
    showAge(); render();
  }
  codes.forEach(function(c){ var o=document.createElement("option"); o.value=c; o.textContent=D[c].name; sel.appendChild(o); });
  sel.addEventListener("change", function(){ apply(sel.value); });

  /* ---------- âge ---------- */
  var birth = document.getElementById("q-birth"), ageOut = document.getElementById("age-out");
  var today = new Date(); birth.max = today.toISOString().slice(0,10); birth.min = "1940-01-01";
  function age(){
    if (!birth.value) return null;
    var b = new Date(birth.value + "T12:00:00"), a = today.getFullYear()-b.getFullYear();
    var m = today.getMonth()-b.getMonth(); if (m<0 || (m===0 && today.getDate()<b.getDate())) a--;
    return a;
  }
  function showAge(){ var a=age(); ageOut.textContent = (a!==null && a>=0) ? t("age").replace("{n}", a) : ""; }
  birth.addEventListener("input", showAge); birth.addEventListener("change", showAge);

  /* ---------- validation ---------- */
  function errOf(el){ var q=el.closest(".q"); return q && q.querySelector(".err"); }
  function setErr(q, msg){ var e=q.querySelector(".err"); if (e) e.textContent = msg || ""; q.classList.toggle("is-bad", !!msg); }
  function check(step){
    var ok = true, first = null;
    step.querySelectorAll(".q").forEach(function(q){
      var msg = "";
      var g = q.getAttribute("data-group");
      if (g === "social"){
        if (!q.querySelector("#q-ig").value.trim() && !q.querySelector("#q-tt").value.trim()) msg = t("err_social");
      } else if (g){
        if (!q.querySelector("input:checked")) msg = t("required");
      } else {
        var el = q.querySelector("input,textarea");
        if (el && el.required){
          if (el.type === "checkbox" ? !el.checked : !el.value.trim()) msg = t("required");
          else if (el === birth){ var a=age(); if (a===null || a<18) msg = t("age_err"); else if (a>90) msg = t("required"); }
        }
      }
      setErr(q, msg);
      if (msg){ ok=false; if(!first) first=q.querySelector("input,textarea"); }
    });
    if (first) first.focus({preventScroll:false});
    return ok;
  }
  form.addEventListener("input", function(e){ var q=e.target.closest(".q"); if (q && q.classList.contains("is-bad")) setErr(q,""); });

  /* ---------- étapes ---------- */
  var bar=document.getElementById("bar"), stepof=document.getElementById("stepof");
  var prev=document.getElementById("prev"), nextT=document.getElementById("next-t");
  function render(){
    steps.forEach(function(s,i){ s.classList.toggle("is-on", i===cur); s.disabled = i!==cur; });
    bar.style.transform = "scaleX(" + ((cur+1)/steps.length) + ")";
    stepof.textContent = t("stepof").replace("{a}", cur+1).replace("{b}", steps.length);
    prev.hidden = cur===0;
    nextT.textContent = cur===steps.length-1 ? t("send") : t("next");
  }
  function go(i){
    cur=i; render();
    var top = form.getBoundingClientRect().top + window.scrollY - 90;
    if (window.scrollY > top) window.scrollTo({top:top, behavior:"smooth"});
    var f = steps[cur].querySelector("input,textarea"); if (f && matchMedia("(min-width: 761px)").matches) f.focus({preventScroll:true});
  }
  prev.addEventListener("click", function(){ if (cur>0) go(cur-1); });

  /* ---------- envoi ---------- */
  function val(n){ var el=form.querySelector('[name="'+n+'"]:checked') || form.querySelector('[name="'+n+'"]'); return el ? el.value.trim() : ""; }
  function fr(d){ var p=d.split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }
  var sending = false;
  form.addEventListener("submit", function(e){
    e.preventDefault();
    if (sending) return;
    if (!check(steps[cur])) return;
    if (cur < steps.length-1){ go(cur+1); return; }

    var ig=val("ig"), tt=val("tt"), social=[];
    if (ig) social.push("Instagram : " + ig);
    if (tt) social.push("TikTok : " + tt);
    var body = new URLSearchParams();
    body.append(E.name, val("name"));
    body.append(E.birth, age() + " ans · né(e) le " + fr(birth.value));
    body.append(E.langs, val("langs"));
    body.append(E.social, social.join(" · "));
    body.append(E.phone, val("phone"));
    body.append(E.tiktok, val("tiktok"));
    body.append(E.income, val("income"));
    body.append(E.address, val("address"));
    body.append(E.nudity, val("nudity"));
    body.append(E.more, "[Formulaire du site, langue : " + D[lang].name + "] " + val("more"));
    body.append("fvv","1"); body.append("pageHistory","0");

    sending = true; form.classList.add("is-sending"); nextT.textContent = t("sending");
    document.getElementById("send-err").textContent = "";
    fetch(ACTION, { method:"POST", mode:"no-cors", body: body })
      .then(function(){
        form.hidden = true;
        var d = document.getElementById("done"); d.hidden = false; d.focus();
        window.scrollTo({top:0, behavior:"smooth"});
      })
      .catch(function(){
        sending = false; form.classList.remove("is-sending"); render();
        document.getElementById("send-err").textContent = t("err_send");
      });
  });

  apply(pick());
})();
