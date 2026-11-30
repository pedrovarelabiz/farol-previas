// Folha do pedido (/p/<código>): caixa "Trabalho" com o aviso "estou a caminho", o botão Trabalho feito, o pedido de
// avaliação ao cliente (código QR para quem ainda está com ele, ou mensagem de WhatsApp) e a avaliação que o cliente deixou. Só textContent; os dados vêm do Worker (pedidos.js, dadosFolha).
(function () {
  const D = JSON.parse(document.getElementById("folha-dados").textContent);
  const box = document.getElementById("trabalho");
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const ESPERA_PERGUNTAS = 60000; // ms depois do pedido em que ainda vale a pena esperar pelas perguntas
  const QR_LARGURA = 280; // píxeis; cabe num telemóvel de 320 de largura
  const dia = (ms) => new Date(ms).toLocaleDateString("pt-PT");
  const primeiro = (D.nome || "").trim().split(/\s+/)[0];
  const ola = "Olá" + (primeiro ? " " + primeiro : "");

  function mensagemCliente() {
    return ola + ", obrigado pela confiança.\n\n" +
      "Se gostou do trabalho, a sua opinião no Google ajuda muito. Deixámos tudo preparado, leva 1 minuto:\n" +
      location.origin + "/a/" + D.codigo;
  }

  function mensagemCaminho() {
    return ola + ", estou a caminho. Chego dentro de pouco tempo." + (D.negocio ? "\n" + D.negocio : "");
  }

  function linkWhatsApp(rotulo, classe, msg) {
    const a = el("a", "bt " + classe, rotulo);
    a.href = "https://wa.me/?text=" + encodeURIComponent(msg); a.target = "_blank"; a.rel = "noopener";
    return a;
  }

  // Código QR do endereço da avaliação, desenhado num canvas (qrcode.js). Devolve null se a biblioteca não carregou.
  function codigoQR(texto) {
    if (typeof qrcode !== "function") return null;
    const q = qrcode(0, "M"); q.addData(texto); q.make();
    // Cada módulo tem um número inteiro de píxeis e o canvas não é esticado pelo CSS: módulos desiguais lêem-se mal.
    const n = q.getModuleCount(), margem = 2, lado = Math.max(4, Math.floor(QR_LARGURA / (n + margem * 2))), c = el("canvas", "qr");
    c.width = c.height = (n + margem * 2) * lado;
    c.setAttribute("role", "img"); c.setAttribute("aria-label", "Código QR da avaliação");
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#0f1b2d";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + margem) * lado, (y + margem) * lado, lado, lado);
    return c;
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
      box.appendChild(linkWhatsApp("Avisar que estou a caminho", "b-wa", mensagemCaminho()));
      box.appendChild(el("p", "nota", "Abre o WhatsApp com a mensagem escrita. Escolha a conversa do cliente e envie."));
      box.appendChild(el("p", "ou", "Já fez este trabalho? Marque-o como feito e peça a avaliação no Google enquanto ainda está com o cliente."));
      const b = el("button", "bt b-feito", "Trabalho feito"); b.type = "button"; b.onclick = () => marcarFeito(b, erro);
      box.appendChild(b); box.appendChild(erro);
      const lembrar = el("a", "bt b-linha", "Lembrar-me daqui a " + D.diasLembrete + " dias"); lembrar.href = "/p/" + D.codigo + "/lembrete.ics";
      box.appendChild(lembrar);
      box.appendChild(el("p", "nota", "Fica no calendário do telemóvel, com o link deste pedido."));
      return;
    }
    box.appendChild(el("p", "ok", "Trabalho feito a " + dia(D.feito) + "."));
    if (D.aval) { box.appendChild(blocoAvaliacao()); return; }
    const qr = codigoQR(location.origin + "/a/" + D.codigo);
    if (qr) {
      box.appendChild(el("p", "", "Ainda está com o cliente? Peça-lhe para apontar a câmara do telemóvel a este código."));
      box.appendChild(qr);
      box.appendChild(el("p", "nota", "Abre a avaliação já preparada: o cliente escolhe as estrelas e o que gostou, e o texto fica escrito para publicar no Google."));
    }
    box.appendChild(el("p", qr ? "ou" : "nota", (qr ? "Já saiu? " : "") + "Envie esta mensagem ao cliente. Ao carregar, escolha a conversa dele no WhatsApp."));
    const msg = mensagemCliente();
    box.appendChild(el("div", "msg", msg));
    box.appendChild(linkWhatsApp("Enviar ao cliente pelo WhatsApp", "b-wa", msg));
    const copiar = el("button", "bt b-linha", "Copiar mensagem"); copiar.type = "button";
    copiar.onclick = async () => {
      try { await navigator.clipboard.writeText(msg); copiar.textContent = "Copiada"; } catch (e) { copiar.textContent = "Não deu para copiar"; }
    };
    box.appendChild(copiar);
  }
  render();
  // As perguntas "Ficou por saber" ficam prontas uns segundos depois do pedido. Quem abre a folha antes disso vê-as
  // aparecer sozinhas: a página recarrega de 4 em 4 segundos até o servidor dizer que acabou (com ou sem perguntas),
  // e nunca depois do primeiro minuto do pedido.
  if (D.aEsperaDePerguntas && Date.now() - D.criado < ESPERA_PERGUNTAS) setTimeout(() => location.reload(), 4000);
})();
