// Folha do pedido (/p/<código>): caixa "Trabalho" com o botão Trabalho feito, o pedido de avaliação ao cliente
// e a avaliação que o cliente deixou. Só textContent; os dados vêm do Worker (pedidos.js, dadosFolha).
(function () {
  const D = JSON.parse(document.getElementById("folha-dados").textContent);
  const box = document.getElementById("trabalho");
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const dia = (ms) => new Date(ms).toLocaleDateString("pt-PT");
  const primeiro = (D.nome || "").trim().split(/\s+/)[0];

  function mensagemCliente() {
    return "Olá " + primeiro + ", obrigado pela confiança.\n\n" +
      "Se gostou do trabalho, a sua opinião no Google ajuda muito. Deixámos tudo preparado, leva 1 minuto:\n" +
      location.origin + "/a/" + D.codigo;
  }

  async function marcarFeito(b, erro) {
    b.disabled = true; b.textContent = "A guardar…";
    try {
      const r = await fetch("/api/p/" + D.codigo + "/feito", { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro || r.status);
      D.feito = j.feito; render();
    } catch (e) {
      b.disabled = false; b.textContent = "Trabalho feito"; erro.textContent = "Não foi possível guardar. Tente outra vez.";
    }
  }

  function blocoAvaliacao() {
    const a = D.aval, c = el("div");
    c.appendChild(el("h2", "", "Avaliação do cliente"));
    c.appendChild(el("p", "estrelas", "★".repeat(a.estrelas) + "☆".repeat(5 - a.estrelas)));
    if (a.gostou.length) c.appendChild(el("p", "", "Gostou: " + a.gostou.join(", ")));
    if (a.texto) c.appendChild(el("div", "msg", a.texto));
    if (a.privado) { c.appendChild(el("p", "nota", "Só para si:")); c.appendChild(el("div", "msg", a.privado)); }
    c.appendChild(el("p", "nota", D.google ? "Abriu o Google para publicar a " + dia(D.google) + "." : "Ainda não abriu o Google para publicar."));
    return c;
  }

  function render() {
    box.textContent = "";
    box.appendChild(el("h2", "", "Trabalho"));
    const erro = el("p", "nota");
    if (!D.feito) {
      box.appendChild(el("p", "", "Já fez este trabalho? Marque-o como feito e envie ao cliente o pedido de avaliação no Google."));
      const b = el("button", "bt b-feito", "Trabalho feito"); b.type = "button"; b.onclick = () => marcarFeito(b, erro);
      box.appendChild(b); box.appendChild(erro);
      const lembrar = el("a", "bt b-linha", "Lembrar-me daqui a " + D.diasLembrete + " dias"); lembrar.href = "/p/" + D.codigo + "/lembrete.ics";
      box.appendChild(lembrar);
      box.appendChild(el("p", "nota", "Fica no calendário do telemóvel, com o link deste pedido."));
      return;
    }
    box.appendChild(el("p", "ok", "Trabalho feito a " + dia(D.feito) + "."));
    if (D.aval) { box.appendChild(blocoAvaliacao()); return; }
    box.appendChild(el("p", "nota", "Envie esta mensagem ao cliente. Ao carregar, escolha a conversa dele no WhatsApp."));
    const msg = mensagemCliente();
    box.appendChild(el("div", "msg", msg));
    const wa = el("a", "bt b-wa", "Enviar ao cliente pelo WhatsApp");
    wa.href = "https://wa.me/?text=" + encodeURIComponent(msg); wa.target = "_blank"; wa.rel = "noopener";
    box.appendChild(wa);
    const copiar = el("button", "bt b-linha", "Copiar mensagem"); copiar.type = "button";
    copiar.onclick = async () => {
      try { await navigator.clipboard.writeText(msg); copiar.textContent = "Copiada"; } catch (e) { copiar.textContent = "Não deu para copiar"; }
    };
    box.appendChild(copiar);
  }
  render();
})();
