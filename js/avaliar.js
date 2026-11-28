// Página de avaliação do cliente final (/a/<código>). O texto é montado só a partir das escolhas do cliente, com frases
// sorteadas para não sair sempre igual, e fica editável. O botão do Google aparece a todos, com qualquer número de
// estrelas (o Google proíbe pedir avaliação só aos satisfeitos). Só textContent; dados do Worker (avaliacoes.js).
(function () {
  const D = JSON.parse(document.getElementById("aval-dados").textContent);
  const raiz = document.getElementById("aval");
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
  const baralha = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const S = { estrelas: 0, gostou: new Set(), extra: "", texto: "", privado: "", passo: 1 };

  // Frases por escolha (tem de bater com GOSTOU em avaliacoes.js).
  const FRASES = {
    "Pontual": ["Foi pontual.", "Chegou à hora combinada.", "Cumpriu o horário que tinha dito."],
    "Resolveu à primeira": ["Resolveu o problema à primeira.", "Ficou resolvido logo na primeira visita."],
    "Preço justo": ["O preço foi justo.", "Preço honesto pelo trabalho feito.", "Cobrou o que tinha dito."],
    "Limpo e arrumado": ["Deixou tudo limpo e arrumado.", "Trabalho limpo, sem deixar confusão."],
    "Explicou tudo": ["Explicou bem o que estava a fazer.", "Explicou tudo com clareza."],
    "Simpático": ["Muito simpático e educado.", "Foi sempre simpático e prestável."],
    "Rápido a responder": ["Respondeu depressa ao meu pedido.", "Foi rápido a responder."],
  };
  const problema = (D.problema || "").replace(/^./, (c) => c.toLowerCase());
  const ABERTURAS = [
    () => "Tive um problema em casa (" + problema + ") e pedi ajuda.",
    () => "Precisei de um profissional por causa disto: " + problema + ".",
    () => "Contactei por causa de um problema: " + problema + ".",
  ];
  const FECHOS = { 5: ["Recomendo.", "Recomendo sem hesitar.", "Voltaria a chamar.", "Fico com o contacto para a próxima."], 4: ["Recomendo.", "Bom serviço."] };

  function rascunho() {
    const partes = [];
    if (problema) partes.push(sorteia(ABERTURAS)());
    baralha([...S.gostou]).forEach((g) => partes.push(sorteia(FRASES[g])));
    if (S.extra.trim()) partes.push(S.extra.trim());
    if (FECHOS[S.estrelas]) partes.push(sorteia(FECHOS[S.estrelas]));
    return partes.join(" ");
  }

  async function guardar(extra) {
    const corpo = JSON.stringify({ estrelas: S.estrelas, gostou: [...S.gostou], texto: S.texto, privado: S.privado, ...extra });
    try { await fetch("/api/p/" + D.codigo + "/avaliacao", { method: "POST", body: corpo }); } catch (e) { /* a avaliação no Google não depende disto */ }
  }

  function estrelas(box) {
    const e = el("div", "est");
    for (let n = 1; n <= 5; n++) {
      const b = el("button", n <= S.estrelas ? "on" : "", "★"); b.type = "button"; b.setAttribute("aria-label", n + " estrelas");
      b.onclick = () => { S.estrelas = n; if (S.passo < 2) S.passo = 2; render(); };
      e.appendChild(b);
    }
    box.appendChild(e);
  }

  function passoGostou(box) {
    box.appendChild(el("h2", "", S.estrelas >= 3 ? "O que gostou mais?" : "Houve alguma coisa boa?"));
    const c = el("div", "chips");
    D.gostou.forEach((g) => {
      const b = el("button", "chip", g); b.type = "button"; b.setAttribute("aria-pressed", S.gostou.has(g) ? "true" : "false");
      b.onclick = () => { S.gostou.has(g) ? S.gostou.delete(g) : S.gostou.add(g); render(); };
      c.appendChild(b);
    });
    box.appendChild(c);
    box.appendChild(el("p", "passo", "Quer acrescentar alguma coisa por palavras suas? (opcional)"));
    const t = el("textarea"); t.style.minHeight = "80px"; t.value = S.extra; t.oninput = () => { S.extra = t.value; };
    box.appendChild(t);
    const b = el("button", "bt b-g", "Preparar a minha opinião"); b.type = "button";
    b.onclick = () => { S.texto = rascunho(); S.passo = 3; guardar(); render(); };
    box.appendChild(b);
  }

  function passoGoogle(box) {
    box.appendChild(el("h2", "", "A sua opinião"));
    box.appendChild(el("p", "passo", "Escrita a partir das suas respostas. Mude o que quiser."));
    const t = el("textarea"); t.value = S.texto; t.oninput = () => { S.texto = t.value; }; box.appendChild(t);
    if (D.placeid) {
      const g = el("button", "bt b-g", "Copiar e abrir o Google"); g.type = "button";
      g.onclick = async () => {
        try { await navigator.clipboard.writeText(S.texto); } catch (e) { /* o cliente pode copiar à mão */ }
        guardar();
        fetch("/api/p/" + D.codigo + "/google", { method: "POST" }).catch(() => {});
        window.open("https://search.google.com/local/writereview?placeid=" + encodeURIComponent(D.placeid), "_blank", "noopener");
        g.textContent = "Texto copiado. No Google, escolha as estrelas e cole o texto.";
      };
      box.appendChild(g);
    }
    if (S.estrelas <= 3) {
      box.appendChild(el("p", "passo", "Quer dizer alguma coisa só a " + (D.negocio || "este profissional") + "? (não é publicado)"));
      const p = el("textarea"); p.style.minHeight = "80px"; p.value = S.privado; p.oninput = () => { S.privado = p.value; };
      box.appendChild(p);
      const b = el("button", "bt b-linha", "Enviar só ao profissional"); b.type = "button";
      b.onclick = async () => { await guardar(); b.textContent = "Enviado. Obrigado."; };
      box.appendChild(b);
    }
  }

  function render() {
    raiz.textContent = "";
    raiz.appendChild(el("h1", "", "Como correu o trabalho" + (D.negocio ? " de " + D.negocio : "") + "?"));
    raiz.appendChild(el("p", "sub", "Olá " + D.nome + ". A sua opinião ajuda outras pessoas a escolher e leva 1 minuto."));
    const c1 = el("div", "cx"); c1.appendChild(el("h2", "", "Quantas estrelas dá?")); estrelas(c1); raiz.appendChild(c1);
    if (S.passo >= 2) { const c2 = el("div", "cx"); passoGostou(c2); raiz.appendChild(c2); }
    if (S.passo >= 3) { const c3 = el("div", "cx"); passoGoogle(c3); raiz.appendChild(c3); c3.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }
  render();
})();
