/* ==========================================================================
   Plural (por adageovb) — Lógica principal do blog (js/main.js)
   JavaScript puro (Vanilla JS), sem dependências externas.
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     CONFIGURAÇÃO DO FORMULÁRIO DE RECOMENDAÇÃO DE ÁLBUNS (ESPAÇO PESSOAL)
     Troque emailDestino pelo seu e-mail (para envio via mailto:) ou preencha
     endpointUrl com um serviço externo (ex.: https://formspree.io/f/SEU_ID).
     ------------------------------------------------------------------------ */
  const ALBUM_RECOMMENDATION_CONFIG = {
    emailDestino: "adageovb@gmail.com",
    endpointUrl: ""
  };

  const CLASSES_TEMA = [
    "tema-publicitaria",
    "tema-fotografia",
    "tema-documental",
    "tema-poetica",
    "tema-ficcao"
  ];

  const PREFERE_MOVIMENTO_REDUZIDO =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     UTILITÁRIOS
     ------------------------------------------------------------------------ */
  function normalizarTexto(texto) {
    return String(texto || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function escaparHTML(texto) {
    return String(texto || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Aplica a classe de cor da linguagem no <body>.
   * Quando paginaInteira === true (post.html), ativa o fundo da artboard na página toda.
   */
  function aplicarTemaPagina(tema, paginaInteira) {
    CLASSES_TEMA.forEach(function (cls) {
      document.body.classList.remove(cls);
    });
    document.body.classList.remove("is-linguagem-page");

    if (tema && CLASSES_TEMA.includes("tema-" + tema)) {
      document.body.classList.add("tema-" + tema);
      if (paginaInteira) {
        document.body.classList.add("is-linguagem-page");
      }
    }
  }

  /* ------------------------------------------------------------------------
     1. MENU RESPONSIVO (HAMBÚRGUER NO MOBILE)
     ------------------------------------------------------------------------ */
  function initMenuResponsivo() {
    const botao = document.getElementById("menu-toggle");
    const menu = document.getElementById("nav-menu");

    if (!botao || !menu) return;

    function fecharMenu() {
      menu.classList.remove("is-open");
      botao.setAttribute("aria-expanded", "false");
      botao.setAttribute("aria-label", "Abrir menu de navegação");
    }

    function alternarMenu() {
      const aberto = menu.classList.toggle("is-open");
      botao.setAttribute("aria-expanded", String(aberto));
      botao.setAttribute(
        "aria-label",
        aberto ? "Fechar menu de navegação" : "Abrir menu de navegação"
      );
    }

    botao.addEventListener("click", alternarMenu);

    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape" && menu.classList.contains("is-open")) {
        fecharMenu();
        botao.focus();
      }
    });

    document.addEventListener("click", function (evento) {
      if (
        menu.classList.contains("is-open") &&
        !menu.contains(evento.target) &&
        !botao.contains(evento.target)
      ) {
        fecharMenu();
      }
    });

    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", fecharMenu);
    });
  }

  /* ------------------------------------------------------------------------
     1B. MENU DISCRETO DA PRIMEIRA PÁGINA (index.html)
     ------------------------------------------------------------------------ */
  function initLandingMenu() {
    const botao = document.getElementById("landing-menu-btn");
    const gaveta = document.getElementById("landing-drawer");

    if (!botao || !gaveta) return;

    function fechar() {
      gaveta.classList.remove("is-open");
      botao.setAttribute("aria-expanded", "false");
      botao.setAttribute("aria-label", "Abrir menu de navegação");
    }

    botao.addEventListener("click", function () {
      const aberto = gaveta.classList.toggle("is-open");
      botao.setAttribute("aria-expanded", String(aberto));
      botao.setAttribute(
        "aria-label",
        aberto ? "Fechar menu de navegação" : "Abrir menu de navegação"
      );
    });

    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape" && gaveta.classList.contains("is-open")) {
        fechar();
        botao.focus();
      }
    });

    document.addEventListener("click", function (evento) {
      if (
        gaveta.classList.contains("is-open") &&
        !gaveta.contains(evento.target) &&
        !botao.contains(evento.target)
      ) {
        fechar();
      }
    });

    gaveta.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", fechar);
    });
  }

  /* ------------------------------------------------------------------------
     2. RELÓGIO AO VIVO — HORÁRIO DE BRASÍLIA E DATA
     ------------------------------------------------------------------------ */
  function initRelogioBrasilia() {
    const camposHora = document.querySelectorAll("[data-clock-time]");
    const camposData = document.querySelectorAll("[data-clock-date]");

    if (!camposHora.length && !camposData.length) return;

    function atualizar() {
      const agora = new Date();
      const formatadorHora = new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
      const formatadorData = new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });

      const horaTexto = formatadorHora.format(agora);
      const dataTexto = formatadorData.format(agora);

      camposHora.forEach(function (el) {
        el.textContent = horaTexto;
      });
      camposData.forEach(function (el) {
        el.textContent = dataTexto;
      });
    }

    atualizar();
    setInterval(atualizar, 1000);
  }

  /* ------------------------------------------------------------------------
     3. CANVAS DE PARTÍCULAS — "Plural" NA PRIMEIRA PÁGINA
     Renderiza "Plural" em Bitcount, amostra os pixels em pontos e afasta as
     partículas do cursor (ou toque), retornando suavemente ao formato original.
     Respeita prefers-reduced-motion exibindo a palavra estática.
     ------------------------------------------------------------------------ */
  function initPluralParticles() {
    const canvas = document.getElementById("plural-canvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let largura = 0;
    let altura = 0;
    let particulas = [];
    let rafId = null;
    let ponteiro = { x: -9999, y: -9999, ativo: false };

    function construirParticulas() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      largura = Math.round(rect.width);
      altura = Math.round(rect.height);

      canvas.width = largura * dpr;
      canvas.height = altura * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Canvas auxiliar para desenhar "Plural" na Bitcount Prop Single (peso 300) e amostrar pixels
      const offscreen = document.createElement("canvas");
      offscreen.width = largura;
      offscreen.height = altura;
      const offCtx = offscreen.getContext("2d");

      const tamanhoFonte = Math.round(largura * 0.27);
      offCtx.clearRect(0, 0, largura, altura);
      offCtx.fillStyle = "#00FF00";
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.font =
        '300 ' + tamanhoFonte + 'px "Bitcount Prop Single", "IBM Plex Mono", monospace';
      offCtx.fillText("Plural", largura / 2, altura / 2);

      const dados = offCtx.getImageData(0, 0, largura, altura).data;
      // Passo proporcional ao tamanho do círculo para manter densidade equilibrada do mobile ao desktop
      const passo = Math.max(2, Math.round(largura / 145));
      const raioPonto = Math.max(1.25, passo * 0.48);
      particulas = [];

      for (let y = 0; y < altura; y += passo) {
        for (let x = 0; x < largura; x += passo) {
          const alpha = dados[(y * largura + x) * 4 + 3];
          // Limiar recalibrado para captar nitidamente as bolinhas leves do peso 300
          if (alpha > 55) {
            particulas.push({
              x: x,
              y: y,
              homeX: x,
              homeY: y,
              vx: 0,
              vy: 0,
              raio: raioPonto
            });
          }
        }
      }

      desenharFrameUnico();
    }

    function desenharFrameUnico() {
      ctx.clearRect(0, 0, largura, altura);
      ctx.fillStyle = "#00FF00";

      for (let i = 0; i < particulas.length; i++) {
        const p = particulas[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.raio, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function animar() {
      let emMovimento = false;
      const raioRepulsao = Math.max(64, Math.min(largura * 0.22, 135));
      const raioSq = raioRepulsao * raioRepulsao;

      ctx.clearRect(0, 0, largura, altura);
      ctx.fillStyle = "#00FF00";

      for (let i = 0; i < particulas.length; i++) {
        const p = particulas[i];

        if (ponteiro.ativo) {
          const dx = p.x - ponteiro.x;
          const dy = p.y - ponteiro.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < raioSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const forca = (1 - dist / raioRepulsao) * 14;
            p.vx += (dx / dist) * forca;
            p.vy += (dy / dist) * forca;
          }
        }

        // Retorno suave com easing e amortecimento
        p.vx += (p.homeX - p.x) * 0.085;
        p.vy += (p.homeY - p.y) * 0.085;
        p.vx *= 0.82;
        p.vy *= 0.82;

        p.x += p.vx;
        p.y += p.vy;

        if (
          Math.abs(p.vx) > 0.08 ||
          Math.abs(p.vy) > 0.08 ||
          Math.abs(p.homeX - p.x) > 0.25 ||
          Math.abs(p.homeY - p.y) > 0.25
        ) {
          emMovimento = true;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.raio, 0, Math.PI * 2);
        ctx.fill();
      }

      if (emMovimento || ponteiro.ativo) {
        rafId = window.requestAnimationFrame(animar);
      } else {
        rafId = null;
      }
    }

    function garantirLoop() {
      if (PREFERE_MOVIMENTO_REDUZIDO) return;
      if (!rafId) {
        rafId = window.requestAnimationFrame(animar);
      }
    }

    function atualizarPonteiro(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ponteiro.x = clientX - rect.left;
      ponteiro.y = clientY - rect.top;
      ponteiro.ativo = true;
      garantirLoop();
    }

    // Dispara dispersão suave em telas touch (toque simples ou arrasto)
    function dispararPulsoTouch(clientX, clientY) {
      if (PREFERE_MOVIMENTO_REDUZIDO) return;
      const rect = canvas.getBoundingClientRect();
      const tx = clientX - rect.left;
      const ty = clientY - rect.top;
      const raio = Math.min(largura * 0.34, 130);

      for (let i = 0; i < particulas.length; i++) {
        const p = particulas[i];
        const dx = p.x - tx;
        const dy = p.y - ty;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < raio) {
          const impulso = (1 - dist / raio) * 26;
          p.vx += (dx / dist) * impulso;
          p.vy += (dy / dist) * impulso;
        }
      }
      garantirLoop();
    }

    if (!PREFERE_MOVIMENTO_REDUZIDO) {
      canvas.addEventListener("pointermove", function (e) {
        atualizarPonteiro(e.clientX, e.clientY);
      });

      canvas.addEventListener("pointerleave", function () {
        ponteiro.ativo = false;
        garantirLoop();
      });

      canvas.addEventListener(
        "touchstart",
        function (e) {
          if (e.touches && e.touches[0]) {
            dispararPulsoTouch(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );

      canvas.addEventListener(
        "touchmove",
        function (e) {
          if (e.touches && e.touches[0]) {
            atualizarPonteiro(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );

      canvas.addEventListener("touchend", function () {
        ponteiro.ativo = false;
        garantirLoop();
      });
    }

    // Aguarda a fonte Bitcount carregar antes de amostrar os pixels
    const iniciar = function () {
      construirParticulas();
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(iniciar);
    } else {
      window.addEventListener("load", iniciar);
    }

    let resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(construirParticulas, 140);
    });
  }

  /* ------------------------------------------------------------------------
     4. ANIMAÇÃO INTERATIVA DA PALAVRA "design" (ex.: "tudo é design")
     Rotaciona e aumenta suavemente ao entrar na viewport e acompanha o mouse.
     ------------------------------------------------------------------------ */
  function initMagicDesignWords() {
    const palavras = document.querySelectorAll("[data-design-word]");
    if (!palavras.length || PREFERE_MOVIMENTO_REDUZIDO) return;

    // Animação ao entrar na viewport
    if ("IntersectionObserver" in window) {
      const observador = new IntersectionObserver(
        function (entradas) {
          entradas.forEach(function (entrada) {
            if (entrada.isIntersecting) {
              const el = entrada.target;
              el.classList.remove("is-entering");
              void el.offsetWidth;
              el.classList.add("is-entering");
            }
          });
        },
        { threshold: 0.55 }
      );

      palavras.forEach(function (el) {
        observador.observe(el);
      });
    }

    // Rotação e escala responsivas acompanhando o movimento do mouse/toque
    palavras.forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        const rect = el.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;
        const angulo = Math.round(relX * 26 - relY * 10);
        el.classList.add("is-hovered");
        el.style.transform = "rotate(" + angulo + "deg) scale(1.18)";
      });

      el.addEventListener("pointerleave", function () {
        el.classList.remove("is-hovered");
        el.style.transform = "";
      });

      el.addEventListener("click", function () {
        el.classList.remove("is-entering");
        void el.offsetWidth;
        el.classList.add("is-entering");
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. BOLHAS PRETAS SUTIS DE FUNDO NA LINGUAGEM PUBLICITÁRIA (#000000)
     Aceita container opcional (na home scrollável fica contido só na seção verde).
     ------------------------------------------------------------------------ */
  function initBubblesPublicitaria(containerAlvo) {
    if (PREFERE_MOVIMENTO_REDUZIDO) return;
    const alvo = containerAlvo || document.body;
    if (alvo.querySelector(".bubbles-layer")) return;

    const camada = document.createElement("div");
    camada.className = "bubbles-layer";
    camada.setAttribute("aria-hidden", "true");

    // 20 bolhas pretas sutis (#000000) — quantidade dobrada, tamanhos e velocidades variados
    const bolhas = [
      { left: "3%", size: 44, dur: 20, delay: -3, opacity: 0.19 },
      { left: "8%", size: 78, dur: 27, delay: -12, opacity: 0.13 },
      { left: "13%", size: 28, dur: 16, delay: -7, opacity: 0.21 },
      { left: "18%", size: 58, dur: 24, delay: -17, opacity: 0.15 },
      { left: "23%", size: 96, dur: 30, delay: -5, opacity: 0.11 },
      { left: "28%", size: 36, dur: 18, delay: -11, opacity: 0.20 },
      { left: "33%", size: 64, dur: 23, delay: -19, opacity: 0.14 },
      { left: "39%", size: 24, dur: 15, delay: -4, opacity: 0.21 },
      { left: "44%", size: 88, dur: 28, delay: -14, opacity: 0.12 },
      { left: "49%", size: 46, dur: 21, delay: -9, opacity: 0.17 },
      { left: "54%", size: 104, dur: 31, delay: -21, opacity: 0.10 },
      { left: "59%", size: 32, dur: 17, delay: -6, opacity: 0.20 },
      { left: "64%", size: 72, dur: 25, delay: -16, opacity: 0.14 },
      { left: "69%", size: 40, dur: 19, delay: -2, opacity: 0.18 },
      { left: "74%", size: 84, dur: 26, delay: -13, opacity: 0.13 },
      { left: "79%", size: 26, dur: 15, delay: -8, opacity: 0.21 },
      { left: "84%", size: 62, dur: 22, delay: -18, opacity: 0.15 },
      { left: "89%", size: 48, dur: 20, delay: -10, opacity: 0.18 },
      { left: "93%", size: 74, dur: 27, delay: -15, opacity: 0.13 },
      { left: "96%", size: 30, dur: 16, delay: -1, opacity: 0.20 }
    ];

    bolhas.forEach(function (cfg) {
      const b = document.createElement("span");
      b.className = "soap-bubble";
      b.style.left = cfg.left;
      b.style.width = cfg.size + "px";
      b.style.height = cfg.size + "px";
      b.style.opacity = String(cfg.opacity);
      b.style.animationDuration = cfg.dur + "s";
      b.style.animationDelay = cfg.delay + "s";
      camada.appendChild(b);
    });

    alvo.prepend(camada);
  }

  /* ------------------------------------------------------------------------
     6. QUEDA GUIADA PELO SCROLL DA POLAROID VERMELHA (LINGUAGEM FOTOGRÁFICA)
     Move a polaroid para baixo girando levemente até pousar junto ao texto.
     ------------------------------------------------------------------------ */
  function initScrollPolaroid() {
    if (PREFERE_MOVIMENTO_REDUZIDO) return;

    const zona = document.getElementById("polaroid-drop-zone");
    const polaroid = document.getElementById("polaroid-scroll-card");
    if (!zona || !polaroid) return;

    let agendado = false;

    function atualizarPosicao() {
      agendado = false;
      const rect = zona.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      // Progresso de 0 (acima da área de pouso) até 1 (pousada ao lado do texto)
      const inicio = vh * 0.92;
      const fim = vh * 0.28;
      const progressoBruto = (inicio - rect.top) / (inicio - fim);
      const t = Math.max(0, Math.min(1, progressoBruto));

      // Curva de desaceleração suave (ease-out cúbico)
      const suave = 1 - Math.pow(1 - t, 3);

      const deslocamentoY = (-90 + 90 * suave).toFixed(1);
      const rotacao = (-9 + 10.5 * suave).toFixed(2);

      polaroid.style.setProperty("--drop-y", deslocamentoY + "px");
      polaroid.style.setProperty("--drop-rot", rotacao + "deg");
    }

    function aoRolar() {
      if (!agendado) {
        agendado = true;
        window.requestAnimationFrame(atualizarPosicao);
      }
    }

    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar, { passive: true });
    atualizarPosicao();
  }

  /* ------------------------------------------------------------------------
     7. HOME — RENDERIZAÇÃO DAS 5 LINGUAGENS, BUSCA E FILTRO POR CATEGORIA
     ------------------------------------------------------------------------ */
  function initHome() {
    const gridPosts = document.getElementById("posts-grid");
    const barraFiltros = document.getElementById("category-filters");
    const campoBusca = document.getElementById("search-input");
    const btnLimparBusca = document.getElementById("search-clear");
    const textoContagem = document.getElementById("results-meta");

    if (!gridPosts || !Array.isArray(window.BLOG_POSTS)) return;

    const posts = window.BLOG_POSTS;
    let categoriaAtiva = "Todas";
    let termoBusca = "";

    const mapaCategorias = {};
    posts.forEach(function (post) {
      if (!mapaCategorias[post.categoria]) {
        mapaCategorias[post.categoria] = {
          tema: post.tema,
          cor: post.corCard,
          corTexto: post.corTextoCard
        };
      }
    });

    const categorias = ["Todas"].concat(Object.keys(mapaCategorias));

    function renderizarFiltros() {
      if (!barraFiltros) return;

      barraFiltros.innerHTML = categorias
        .map(function (categoria) {
          const ativa = categoria === categoriaAtiva;
          const meta = mapaCategorias[categoria];
          const estiloBtn = meta
            ? ' style="--btn-accent: ' +
              escaparHTML(meta.cor) +
              "; --btn-accent-text: " +
              escaparHTML(meta.corTexto) +
              ';"'
            : "";

          return (
            '<button type="button" class="filter-btn' +
            (ativa ? " is-active" : "") +
            '" data-category="' +
            escaparHTML(categoria) +
            '" aria-pressed="' +
            String(ativa) +
            '"' +
            estiloBtn +
            ">" +
            escaparHTML(categoria) +
            "</button>"
          );
        })
        .join("");

      barraFiltros.querySelectorAll(".filter-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          categoriaAtiva = btn.getAttribute("data-category") || "Todas";
          renderizarFiltros();
          renderizarPosts();
        });
      });
    }

    function renderizarPosts() {
      const buscaNorm = normalizarTexto(termoBusca);

      const filtrados = posts.filter(function (post) {
        const bateCategoria =
          categoriaAtiva === "Todas" || post.categoria === categoriaAtiva;
        const bateTitulo =
          buscaNorm === "" || normalizarTexto(post.titulo).includes(buscaNorm);
        return bateCategoria && bateTitulo;
      });

      if (btnLimparBusca) {
        btnLimparBusca.classList.toggle("is-visible", termoBusca.length > 0);
      }

      if (textoContagem) {
        if (filtrados.length === posts.length) {
          textoContagem.textContent =
            "Exibindo todas as " + posts.length + " linguagens de design do Plural.";
        } else if (filtrados.length === 1) {
          textoContagem.textContent =
            "1 linguagem encontrada para o filtro selecionado.";
        } else if (filtrados.length > 1) {
          textoContagem.textContent =
            filtrados.length + " linguagens encontradas para o filtro selecionado.";
        } else {
          textoContagem.textContent = "Nenhum artigo encontrado.";
        }
      }

      if (filtrados.length === 0) {
        gridPosts.innerHTML =
          '<div class="empty-state" role="status">' +
          "<h3>Nenhum artigo encontrado</h3>" +
          "<p>Não há títulos correspondentes a <strong>“" +
          escaparHTML(termoBusca) +
          "”</strong> na categoria <strong>" +
          escaparHTML(categoriaAtiva) +
          "</strong>. Experimente outro termo ou limpe os filtros.</p>" +
          '<button type="button" class="btn-primary" id="reset-filters-btn">Mostrar todas as 5 linguagens</button>' +
          "</div>";

        const btnReset = document.getElementById("reset-filters-btn");
        if (btnReset) {
          btnReset.addEventListener("click", function () {
            categoriaAtiva = "Todas";
            termoBusca = "";
            if (campoBusca) campoBusca.value = "";
            renderizarFiltros();
            renderizarPosts();
            if (campoBusca) campoBusca.focus();
          });
        }
        return;
      }

      gridPosts.innerHTML = filtrados
        .map(function (post, indice) {
          const urlPost = "post.html?id=" + encodeURIComponent(post.id);
          const numero = String(indice + 1).padStart(2, "0");

          return (
            '<article class="post-card" style="--card-accent: ' +
            escaparHTML(post.corCard) +
            "; --card-accent-text: " +
            escaparHTML(post.corTextoCard) +
            ';">' +
            '<div class="post-card-ribbon">' +
            '<span class="post-card-tag">' +
            escaparHTML(post.categoria) +
            "</span>" +
            "<span>#" +
            numero +
            "</span>" +
            "</div>" +
            '<a class="post-card-media" href="' +
            urlPost +
            '" tabindex="-1" aria-hidden="true">' +
            '<img src="' +
            escaparHTML(post.imagemCapa) +
            '" alt="' +
            escaparHTML(post.altCapa) +
            '" loading="lazy">' +
            "</a>" +
            '<div class="post-card-body">' +
            '<div class="post-card-meta">' +
            '<time datetime="' +
            escaparHTML(post.dataISO) +
            '">' +
            escaparHTML(post.data) +
            "</time>" +
            "<span>•</span>" +
            "<span>" +
            escaparHTML(post.tempoLeitura) +
            "</span>" +
            "</div>" +
            '<h3 class="post-card-title">' +
            '<a href="' +
            urlPost +
            '">' +
            escaparHTML(post.titulo) +
            "</a>" +
            "</h3>" +
            '<p class="post-card-excerpt">' +
            escaparHTML(post.resumo) +
            "</p>" +
            '<div class="post-card-footer">' +
            '<a class="btn-read-more" href="' +
            urlPost +
            '">Continuar lendo <span aria-hidden="true">→</span></a>' +
            "</div>" +
            "</div>" +
            "</article>"
          );
        })
        .join("");
    }

    if (campoBusca) {
      campoBusca.addEventListener("input", function (evento) {
        termoBusca = evento.target.value;
        renderizarPosts();
      });
    }

    if (btnLimparBusca && campoBusca) {
      btnLimparBusca.addEventListener("click", function () {
        termoBusca = "";
        campoBusca.value = "";
        renderizarPosts();
        campoBusca.focus();
      });
    }

    renderizarFiltros();
    renderizarPosts();
  }

  /* ------------------------------------------------------------------------
     8. FORMULÁRIO DE RECOMENDAÇÃO DE ÁLBUNS (ESPAÇO PESSOAL NA HOME)
     ------------------------------------------------------------------------ */
  function initAlbumRecommendationForm() {
    const form = document.getElementById("album-rec-form");
    if (!form) return;

    const campoNome = document.getElementById("rec-nome");
    const campoAlbum = document.getElementById("rec-album");
    const campoArtista = document.getElementById("rec-artista");
    const campoExtra = document.getElementById("rec-extra");
    const feedback = document.getElementById("album-rec-feedback");

    function marcarErro(campo, msg) {
      const idErro = campo.getAttribute("aria-describedby");
      const elErro = idErro ? document.getElementById(idErro) : null;
      campo.setAttribute("aria-invalid", msg ? "true" : "false");
      if (elErro) elErro.textContent = msg || "";
    }

    function validarObrigatorio(campo, rotulo) {
      if (!campo.value.trim()) {
        marcarErro(campo, "Informe " + rotulo + " para enviar sua indicação.");
        return false;
      }
      marcarErro(campo, "");
      return true;
    }

    [campoAlbum, campoArtista].forEach(function (campo) {
      if (!campo) return;
      campo.addEventListener("input", function () {
        if (campo.getAttribute("aria-invalid") === "true") {
          marcarErro(campo, "");
        }
      });
    });

    form.addEventListener("submit", function (evento) {
      evento.preventDefault();

      const okAlbum = validarObrigatorio(campoAlbum, "o nome do álbum");
      const okArtista = validarObrigatorio(campoArtista, "o nome do artista");

      if (!okAlbum || !okArtista) {
        if (feedback) {
          feedback.className = "form-feedback is-error";
          feedback.textContent =
            "Preencha os campos obrigatórios (álbum e artista) para enviar sua recomendação.";
        }
        (!okAlbum ? campoAlbum : campoArtista).focus();
        return;
      }

      const dados = {
        nome: (campoNome && campoNome.value.trim()) || "Visitante do Plural",
        album: campoAlbum.value.trim(),
        artista: campoArtista.value.trim(),
        extra: (campoExtra && campoExtra.value.trim()) || "Sem comentário adicional"
      };

      // Caso um endpoint HTTP (ex.: Formspree) seja configurado na constante do topo
      if (ALBUM_RECOMMENDATION_CONFIG.endpointUrl) {
        fetch(ALBUM_RECOMMENDATION_CONFIG.endpointUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(dados)
        })
          .then(function () {
            if (feedback) {
              feedback.className = "form-feedback is-success";
              feedback.innerHTML =
                "<strong>Indicação recebida!</strong> Obrigada por recomendar <em>" +
                escaparHTML(dados.album) +
                "</em> (" +
                escaparHTML(dados.artista) +
                "). Já vai entrar na fila de escuta do Plural.";
            }
            form.reset();
          })
          .catch(function () {
            if (feedback) {
              feedback.className = "form-feedback is-error";
              feedback.textContent =
                "Não foi possível enviar para o endpoint configurado. Verifique sua conexão e tente novamente.";
            }
          });
        return;
      }

      // Envio padrão via mailto: usando o endereço definido em ALBUM_RECOMMENDATION_CONFIG
      const assunto = encodeURIComponent(
        "[Plural] Recomendação de álbum: " + dados.album + " — " + dados.artista
      );
      const corpo = encodeURIComponent(
        "Recomendação enviada pelo blog Plural:\n\n" +
          "Nome: " + dados.nome + "\n" +
          "Álbum: " + dados.album + "\n" +
          "Artista: " + dados.artista + "\n" +
          "Link / comentário: " + dados.extra + "\n"
      );

      const linkMailto =
        "mailto:" +
        ALBUM_RECOMMENDATION_CONFIG.emailDestino +
        "?subject=" +
        assunto +
        "&body=" +
        corpo;

      if (feedback) {
        feedback.className = "form-feedback is-success";
        feedback.innerHTML =
          "<strong>Indicação pronta!</strong> Obrigada por recomendar <em>" +
          escaparHTML(dados.album) +
          "</em>, de " +
          escaparHTML(dados.artista) +
          '. Seu aplicativo de e-mail será aberto para concluir o envio — ou <a href="' +
          linkMailto +
          '" style="text-decoration:underline;">clique aqui para abrir o rascunho</a>.';
      }

      window.location.href = linkMailto;
      form.reset();
    });
  }

  /* ------------------------------------------------------------------------
     9. POST INDIVIDUAL (post.html?id=...) — PÁGINA INTEIRA NA COR DA ARTBOARD
     ------------------------------------------------------------------------ */
  function montarPalcoEditorial(post) {
    const ab = post.artboard;

    // 3.1 Publicitária (Prancha 2 — verde #3CD261, sem as barras pretas sólidas superior e inferior)
    if (post.tema === "publicitaria") {
      return (
        '<section class="artboard-stage" aria-label="Destaque visual de linguagem publicitária">' +
        '<div class="stage-publicitaria">' +
        '<div class="pub-left">' +
        '<span class="linguagem-tag">' + escaparHTML(ab.tag) + "</span>" +
        '<div class="pub-pill-bar pub-pill-bar--outline" aria-hidden="true"></div>' +
        '<div class="pub-title-pill"><h1>' + escaparHTML(ab.nomeDestaque) + "</h1></div>" +
        '<div class="pub-handle-row">' +
        '<span class="pub-handle-pill">' + escaparHTML(ab.arroba) + "</span>" +
        "</div>" +
        '<div class="pub-bio-box"><p>' + escaparHTML(ab.bioOriginal) + "</p></div>" +
        '<div class="pub-pill-bar pub-pill-bar--outline" aria-hidden="true"></div>' +
        "</div>" +
        '<div class="pub-middle">' +
        '<div class="pub-middle-copy">' +
        ab.textoCentroOriginal
          .map(function (p) {
            return "<p>" + escaparHTML(p) + "</p>";
          })
          .join("") +
        "</div>" +
        '<img class="pub-ig-shot" src="' +
        escaparHTML(ab.imgInstagram) +
        '" alt="' +
        escaparHTML(ab.altInstagram) +
        '">' +
        "</div>" +
        '<div class="pub-right">' +
        '<figure class="pub-campaign-figure">' +
        '<figcaption class="pub-campaign-caption">' +
        escaparHTML(ab.campanha1Legenda) +
        "</figcaption>" +
        '<img src="' +
        escaparHTML(ab.campanha1Img) +
        '" alt="' +
        escaparHTML(ab.campanha1Alt) +
        '">' +
        "</figure>" +
        '<figure class="pub-campaign-figure">' +
        '<img src="' +
        escaparHTML(ab.campanha2Img) +
        '" alt="' +
        escaparHTML(ab.campanha2Alt) +
        '">' +
        '<figcaption class="pub-campaign-caption">' +
        escaparHTML(ab.campanha2Legenda) +
        "</figcaption>" +
        "</figure>" +
        "</div>" +
        "</div>" +
        "</section>"
      );
    }

    // 3.2 Fotográfica (Pranchas 3, 4 e 5 — preto #000000 + polaroid no scroll + vídeos Gawx)
    if (post.tema === "fotografia") {
      const cardsVideos = ab.videos
        .map(function (vid) {
          const buscaCanal =
            ab.canalGawxUrl +
            "/search?query=" +
            encodeURIComponent(vid.titulo);

          const midiaHTML = vid.youtubeId
            ? '<iframe src="https://www.youtube.com/embed/' +
              encodeURIComponent(vid.youtubeId) +
              '" title="' +
              escaparHTML(vid.titulo) +
              '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>'
            : '<a class="video-thumb-link" href="' +
              escaparHTML(buscaCanal) +
              '" target="_blank" rel="noopener noreferrer" aria-label="Assistir ' +
              escaparHTML(vid.titulo) +
              ' no canal Gawx Art no YouTube">' +
              '<img src="' +
              escaparHTML(vid.img) +
              '" alt="' +
              escaparHTML(vid.alt) +
              '" loading="lazy">' +
              '<span class="video-play-pill">▶ Ver no @GawxArt ↗</span>' +
              "</a>";

          return (
            '<article class="video-rec-card">' +
            '<div class="video-embed-frame">' +
            midiaHTML +
            "</div>" +
            '<div class="video-rec-info">' +
            "<h3>" +
            escaparHTML(vid.titulo) +
            "</h3>" +
            '<p class="video-rec-desc">' +
            escaparHTML(vid.descricao) +
            "</p>" +
            "<span>▷ " +
            escaparHTML(vid.meta) +
            "</span>" +
            "</div>" +
            "</article>"
          );
        })
        .join("");

      return (
        '<section class="artboard-stage stage-fotografia" aria-label="Destaque visual de linguagem fotográfica">' +
        '<div class="foto-inner">' +
        '<div><span class="linguagem-tag">' +
        escaparHTML(ab.tag) +
        "</span></div>" +
        '<div class="foto-collage-block">' +
        '<h1 class="sr-only">' +
        escaparHTML(post.titulo) +
        "</h1>" +
        '<img class="foto-collage-img" src="' +
        escaparHTML(ab.imgColagem) +
        '" alt="' +
        escaparHTML(ab.altColagem) +
        '">' +
        '<blockquote class="foto-quote">' +
        escaparHTML(ab.citacaoOriginal) +
        "</blockquote>" +
        "</div>" +
        '<div class="foto-curta-grid polaroid-drop-zone" id="polaroid-drop-zone">' +
        '<figure class="polaroid-card polaroid-scroll-card" id="polaroid-scroll-card">' +
        '<img src="' +
        escaparHTML(ab.imgCurta) +
        '" alt="' +
        escaparHTML(ab.altCurta) +
        '" loading="lazy">' +
        "<figcaption>" +
        escaparHTML(ab.legendaManuscrita) +
        "</figcaption>" +
        "</figure>" +
        '<div class="foto-story-box">' +
        "<h2>" +
        escaparHTML(ab.tituloInicioFotografia) +
        "</h2>" +
        "<p>" +
        escaparHTML(ab.textoInicioFotografia) +
        "</p>" +
        "<p>" +
        escaparHTML(ab.textoCurtaOriginal) +
        "</p>" +
        "</div>" +
        "</div>" +
        '<div class="foto-videos-block">' +
        '<h2 class="foto-videos-title">' +
        escaparHTML(ab.tituloVideos) +
        "</h2>" +
        '<div class="foto-videos-grid">' +
        cardsVideos +
        "</div>" +
        '<div style="text-align:center;">' +
        '<a class="video-channel-link" href="' +
        escaparHTML(ab.canalGawxUrl) +
        '" target="_blank" rel="noopener noreferrer">Explorar canal completo @GawxArt no YouTube ↗</a>' +
        "</div>" +
        "</div>" +
        "</div>" +
        "</section>"
      );
    }

    // 3.3 Documental (Pranchas 7 e 8 — branco #FFFFFF)
    if (post.tema === "documental") {
      return (
        '<section class="artboard-stage stage-documental" aria-label="Destaque visual de linguagem documental">' +
        '<div class="doc-inner">' +
        '<header class="doc-header">' +
        '<span class="linguagem-tag">' +
        escaparHTML(ab.tag) +
        "</span>" +
        "<h1>" +
        escaparHTML(ab.tituloGrande) +
        "</h1>" +
        '<p class="doc-subtitle">' +
        escaparHTML(ab.subtituloArtista) +
        "</p>" +
        "</header>" +
        '<div class="doc-ascii-grid">' +
        '<figure class="doc-ascii-card">' +
        '<img src="' +
        escaparHTML(ab.ascii1Img) +
        '" alt="' +
        escaparHTML(ab.ascii1Alt) +
        '">' +
        "</figure>" +
        '<figure class="doc-ascii-card">' +
        '<img src="' +
        escaparHTML(ab.ascii2Img) +
        '" alt="' +
        escaparHTML(ab.ascii2Alt) +
        '">' +
        "</figure>" +
        "</div>" +
        '<div class="doc-evolution-grid">' +
        '<div class="doc-evolution-copy">' +
        ab.textoDocumentalOriginal
          .map(function (p) {
            return "<p>" + escaparHTML(p) + "</p>";
          })
          .join("") +
        "</div>" +
        '<div class="doc-dashed-frame">' +
        '<img src="' +
        escaparHTML(ab.imgEvolucao) +
        '" alt="' +
        escaparHTML(ab.altEvolucao) +
        '" loading="lazy">' +
        "</div>" +
        "</div>" +
        "</div>" +
        "</section>"
      );
    }

    // 3.4 Poética (Prancha 9 — azul #0068FF + capa Blonde clicável p/ Spotify)
    if (post.tema === "poetica") {
      return (
        '<section class="artboard-stage" aria-label="Destaque visual de linguagem poética">' +
        '<div class="stage-poetica">' +
        '<div class="poetica-left">' +
        '<div><span class="linguagem-tag">' +
        escaparHTML(ab.tag) +
        "</span></div>" +
        '<h1 class="poetica-display-title">' +
        escaparHTML(ab.tituloGrande) +
        "</h1>" +
        '<div class="poetica-excerpt">' +
        ab.textoOriginal
          .map(function (p) {
            return "<p>" + escaparHTML(p) + "</p>";
          })
          .join("") +
        "</div>" +
        "</div>" +
        '<div class="poetica-right">' +
        '<a class="blond-spotify-link" href="' +
        escaparHTML(ab.spotifyTrackUrl) +
        '" target="_blank" rel="noopener noreferrer" aria-label="' +
        escaparHTML(ab.spotifyAriaLabel) +
        '">' +
        '<img src="' +
        escaparHTML(ab.imgCapaAlbum) +
        '" alt="' +
        escaparHTML(ab.altCapaAlbum) +
        '">' +
        "</a>" +
        "</div>" +
        "</div>" +
        "</section>"
      );
    }

    // 3.5 Ficção (Prancha 6 — vinho #6B1010 + laranja #F05A23 + contato fromkieran)
    const postersHTML = ab.posters
      .map(function (poster) {
        return (
          '<figure class="poster-figure">' +
          '<img src="' +
          escaparHTML(poster.img) +
          '" alt="' +
          escaparHTML(poster.alt) +
          '">' +
          '<figcaption class="poster-meta">' +
          "<span>" +
          escaparHTML(poster.titulo) +
          "</span>" +
          '<span class="poster-meta-right">' +
          escaparHTML(poster.ano) +
          "<br>" +
          escaparHTML(poster.diretor) +
          "</span>" +
          "</figcaption>" +
          "</figure>"
        );
      })
      .join("");

    return (
      '<section class="artboard-stage stage-ficcao" aria-label="Destaque visual de linguagem ficção">' +
      '<div class="ficcao-grid">' +
      '<div class="ficcao-top-bar">' +
      '<div class="ficcao-artist-cell">' +
      '<span class="linguagem-tag">' +
      escaparHTML(ab.tag) +
      "</span>" +
      '<span class="ficcao-artist-name">' +
      escaparHTML(ab.artista) +
      "</span>" +
      '<a class="ficcao-artist-link" href="' +
      escaparHTML(ab.artistaContatoUrl) +
      '" target="_blank" rel="noopener noreferrer">Perfil do artista (' +
      escaparHTML(ab.artistaHandle) +
      " no X) ↗</a>" +
      "</div>" +
      '<div class="ficcao-title-cell"><h1>' +
      escaparHTML(ab.tituloPainel) +
      "</h1></div>" +
      "</div>" +
      '<div class="ficcao-body-grid">' +
      '<aside class="ficcao-sidebar"><p>' +
      escaparHTML(ab.textoSidebar) +
      "</p></aside>" +
      '<div class="ficcao-posters-area">' +
      postersHTML +
      "</div>" +
      "</div>" +
      "</div>" +
      "</section>"
    );
  }

  function initPostIndividual() {
    const container = document.getElementById("post-root");
    if (!container || !Array.isArray(window.BLOG_POSTS)) return;

    const params = new URLSearchParams(window.location.search);
    const postId = params.get("id");
    const posts = window.BLOG_POSTS;

    const indice = posts.findIndex(function (item) {
      return item.id === postId;
    });

    if (indice === -1) {
      aplicarTemaPagina(null, false);
      document.title = "404 — Artigo não encontrado | Plural";
      container.innerHTML =
        '<div class="page-shell">' +
        '<div class="not-found-box">' +
        '<p class="not-found-code">404</p>' +
        "<h1>Artigo não encontrado</h1>" +
        "<p>O endereço informado não corresponde a nenhuma das 5 linguagens publicadas no Plural. Volte à página inicial para explorar o acervo completo.</p>" +
        '<p><a class="about-blue-cta" href="index.html">← Voltar para a página inicial</a></p>' +
        "</div>" +
        "</div>";
      return;
    }

    const post = posts[indice];
    const postAnterior = indice > 0 ? posts[indice - 1] : null;
    const proximoPost = indice < posts.length - 1 ? posts[indice + 1] : null;

    // Aplica a paleta da artboard na PÁGINA INTEIRA e destaca a aba ativa no menu fixo
    aplicarTemaPagina(post.tema, true);
    document.title = post.titulo + " | Plural";

    document.querySelectorAll("[data-lang-tab]").forEach(function (aba) {
      if (aba.getAttribute("data-lang-tab") === post.tema) {
        aba.setAttribute("aria-current", "page");
      } else {
        aba.removeAttribute("aria-current");
      }
    });

    const paragrafosHTML = post.conteudo
      .map(function (paragrafo) {
        return "<p>" + escaparHTML(paragrafo) + "</p>";
      })
      .join("");

    // Seção dedicada sobre "Nights" na Linguagem Poética (sem letra/tradução + botão "Ver a letra")
    const blocoNights =
      post.tema === "poetica" && post.artboard.analiseNights
        ? '<section class="nights-analysis-box" aria-labelledby="titulo-sobre-nights">' +
          '<h3 id="titulo-sobre-nights">' +
          escaparHTML(post.artboard.analiseNights.titulo) +
          "</h3>" +
          post.artboard.analiseNights.paragrafos
            .map(function (p) {
              return "<p>" + escaparHTML(p) + "</p>";
            })
            .join("") +
          '<a class="btn-ver-letra" href="' +
          escaparHTML(post.artboard.analiseNights.verLetraUrl) +
          '" target="_blank" rel="noopener noreferrer" aria-label="Ver a letra de Nights, de Frank Ocean, no Spotify">Ver a letra ↗</a>' +
          "</section>"
        : "";

    // Bloco exclusivo "Meu Letterboxd" no final da página de Ficção
    const blocoLetterboxd =
      post.tema === "ficcao" && post.artboard.letterboxdUrl
        ? '<section class="letterboxd-box" aria-labelledby="titulo-letterboxd">' +
          '<h3 id="titulo-letterboxd">Meu Letterboxd</h3>' +
          "<p>Como a proposta desta seção é celebrar o cinema — destacando toda semana um artista de pôsteres alternativos (não oficiais) —, convido você a conhecer meu perfil no Letterboxd para acompanhar listas, avaliações e filmes que alimentam meu repertório visual.</p>" +
          '<a class="btn-letterboxd" href="' +
          escaparHTML(post.artboard.letterboxdUrl) +
          '" target="_blank" rel="noopener noreferrer">Conhecer meu Letterboxd ↗</a>' +
          "</section>"
        : "";

    // Navegação linear entre as 5 linguagens (1ª só tem Próxima; última só tem Anterior)
    const btnAnteriorHTML = postAnterior
      ? '<a class="lang-nav-btn lang-nav-btn--prev" href="post.html?id=' +
        encodeURIComponent(postAnterior.id) +
        '">' +
        '<span class="lang-nav-dir">← Anterior</span>' +
        '<span class="lang-nav-name">' +
        escaparHTML(postAnterior.nomeCurto) +
        "</span>" +
        "</a>"
      : "";

    const btnProximaHTML = proximoPost
      ? '<a class="lang-nav-btn lang-nav-btn--next" href="post.html?id=' +
        encodeURIComponent(proximoPost.id) +
        '">' +
        '<span class="lang-nav-dir">Próxima →</span>' +
        '<span class="lang-nav-name">' +
        escaparHTML(proximoPost.nomeCurto) +
        "</span>" +
        "</a>"
      : "";

    // Divisor gráfico com retângulos pretos exclusivo da Linguagem Publicitária
    const divisorPublicitaria =
      post.tema === "publicitaria"
        ? '<div class="pub-divider-strip" aria-hidden="true">' +
          '<span class="pub-divider-tag">análise técnica</span>' +
          '<span class="pub-divider-bar"></span>' +
          '<span class="pub-divider-chip"></span>' +
          "</div>"
        : "";

    container.innerHTML =
      '<div class="post-breadcrumb-bar">' +
      '<a class="back-link" href="index.html#linguagens">← Voltar para a home</a>' +
      "<span>" +
      escaparHTML(post.categoria) +
      " · " +
      escaparHTML(post.tempoLeitura) +
      "</span>" +
      "</div>" +
      montarPalcoEditorial(post) +
      divisorPublicitaria +
      '<div class="article-body-wrapper">' +
      '<article class="article-container">' +
      '<header class="article-header-meta">' +
      '<span class="article-category-pill">' +
      escaparHTML(post.categoria) +
      "</span>" +
      "<span>Por <strong>" +
      escaparHTML(post.autor) +
      "</strong></span>" +
      "<span>•</span>" +
      '<time datetime="' +
      escaparHTML(post.dataISO) +
      '">' +
      escaparHTML(post.data) +
      "</time>" +
      "<span>•</span>" +
      "<span>" +
      escaparHTML(post.tempoLeitura) +
      "</span>" +
      "</header>" +
      '<h2 class="section-title">' +
      escaparHTML(post.titulo) +
      "</h2>" +
      '<p class="article-lead">' +
      escaparHTML(post.subtitulo) +
      "</p>" +
      '<div class="article-prose">' +
      paragrafosHTML +
      "</div>" +
      blocoNights +
      '<aside class="article-note-box" aria-label="Síntese técnica da peça analisada">' +
      "<strong>Síntese técnica</strong>" +
      "<p>" +
      escaparHTML(post.sinteseTecnica) +
      "</p>" +
      "</aside>" +
      blocoLetterboxd +
      '<nav class="lang-nav-bar" aria-label="Navegação entre as linguagens">' +
      btnAnteriorHTML +
      btnProximaHTML +
      "</nav>" +
      "</article>" +
      "</div>";

    // Ativa efeitos específicos da linguagem carregada
    if (post.tema === "publicitaria") {
      initBubblesPublicitaria();
    } else if (post.tema === "fotografia") {
      initScrollPolaroid();
    }
  }

  /* ------------------------------------------------------------------------
     9B. FLUXO CONTÍNUO SCROLLÁVEL DAS 5 LINGUAGENS EM index.html
     Renderiza todas as 5 linguagens em sequência de scroll (sem separar em abas),
     integrando busca por título e filtros por linguagem no mesmo fluxo.
     ------------------------------------------------------------------------ */
  function initScrollLinguagens() {
    const root = document.getElementById("linguagens-scroll-root");
    if (!root || !Array.isArray(window.BLOG_POSTS)) return;

    const barraFiltros = document.getElementById("scroll-category-filters");
    const campoBusca = document.getElementById("scroll-search-input");
    const btnLimparBusca = document.getElementById("scroll-search-clear");
    const textoContagem = document.getElementById("scroll-results-meta");
    const estadoVazio = document.getElementById("scroll-empty-state");

    const posts = window.BLOG_POSTS;
    let categoriaAtiva = "Todas";
    let termoBusca = "";

    // Monta cada uma das 5 linguagens como seção completa de largura total
    root.innerHTML = posts
      .map(function (post) {
        const paragrafosHTML = post.conteudo
          .map(function (p) {
            return "<p>" + escaparHTML(p) + "</p>";
          })
          .join("");

        const divisorPublicitaria =
          post.tema === "publicitaria"
            ? '<div class="pub-divider-strip" aria-hidden="true">' +
              '<span class="pub-divider-tag">análise técnica</span>' +
              '<span class="pub-divider-bar"></span>' +
              '<span class="pub-divider-chip"></span>' +
              "</div>"
            : "";

        const blocoLetterboxd =
          post.tema === "ficcao" && post.artboard.letterboxdUrl
            ? '<section class="letterboxd-box" aria-labelledby="titulo-letterboxd-scroll">' +
              '<h3 id="titulo-letterboxd-scroll">Meu Letterboxd</h3>' +
              "<p>Como a proposta desta seção é celebrar o cinema — destacando toda semana um artista de pôsteres alternativos (não oficiais) —, convido você a conhecer meu perfil no Letterboxd para acompanhar listas, avaliações e filmes que alimentam meu repertório visual.</p>" +
              '<a class="btn-letterboxd" href="' +
              escaparHTML(post.artboard.letterboxdUrl) +
              '" target="_blank" rel="noopener noreferrer">Conhecer meu Letterboxd ↗</a>' +
              "</section>"
            : "";

        return (
          '<section id="lang-' +
          escaparHTML(post.tema) +
          '" class="lang-section tema-' +
          escaparHTML(post.tema) +
          '" data-lang-category="' +
          escaparHTML(post.categoria) +
          '" data-lang-title="' +
          escaparHTML(normalizarTexto(post.titulo)) +
          '">' +
          montarPalcoEditorial(post) +
          divisorPublicitaria +
          '<div class="article-body-wrapper">' +
          '<article class="article-container">' +
          '<header class="article-header-meta">' +
          '<span class="article-category-pill">' +
          escaparHTML(post.categoria) +
          "</span>" +
          "<span>Por <strong>" +
          escaparHTML(post.autor) +
          "</strong></span>" +
          "<span>•</span>" +
          '<time datetime="' +
          escaparHTML(post.dataISO) +
          '">' +
          escaparHTML(post.data) +
          "</time>" +
          "<span>•</span>" +
          "<span>" +
          escaparHTML(post.tempoLeitura) +
          "</span>" +
          "</header>" +
          '<h2 class="section-title">' +
          escaparHTML(post.titulo) +
          "</h2>" +
          '<p class="article-lead">' +
          escaparHTML(post.subtitulo) +
          "</p>" +
          '<div class="article-prose">' +
          paragrafosHTML +
          "</div>" +
          '<aside class="article-note-box" aria-label="Síntese técnica da peça analisada">' +
          "<strong>Síntese técnica</strong>" +
          "<p>" +
          escaparHTML(post.sinteseTecnica) +
          "</p>" +
          "</aside>" +
          blocoLetterboxd +
          "</article>" +
          "</div>" +
          "</section>"
        );
      })
      .join("");

    // Ativa as bolhas pretas somente dentro da seção Publicitária e a queda da Polaroid na Fotográfica
    const secaoPublicitaria = document.getElementById("lang-publicitaria");
    if (secaoPublicitaria) {
      initBubblesPublicitaria(secaoPublicitaria);
    }
    initScrollPolaroid();

    // Filtros e busca integrados ao fluxo de scroll
    const mapaCategorias = {};
    posts.forEach(function (post) {
      mapaCategorias[post.categoria] = {
        tema: post.tema,
        cor: post.corCard,
        corTexto: post.corTextoCard
      };
    });
    const categorias = ["Todas"].concat(Object.keys(mapaCategorias));

    function aplicarFiltroScroll(rolarAtePrimeira) {
      const buscaNorm = normalizarTexto(termoBusca);
      const secoes = root.querySelectorAll(".lang-section");
      let visiveis = 0;
      let primeiraVisivel = null;

      secoes.forEach(function (sec) {
        const cat = sec.getAttribute("data-lang-category") || "";
        const tit = sec.getAttribute("data-lang-title") || "";
        const bateCat = categoriaAtiva === "Todas" || cat === categoriaAtiva;
        const bateBusca = buscaNorm === "" || tit.includes(buscaNorm);
        const mostrar = bateCat && bateBusca;

        sec.classList.toggle("is-hidden-by-filter", !mostrar);
        if (mostrar) {
          visiveis++;
          if (!primeiraVisivel) primeiraVisivel = sec;
        }
      });

      if (btnLimparBusca) {
        btnLimparBusca.classList.toggle("is-visible", termoBusca.length > 0);
      }

      if (textoContagem) {
        if (visiveis === posts.length) {
          textoContagem.textContent =
            "Exibindo todas as " + posts.length + " linguagens do acervo.";
        } else if (visiveis === 1) {
          textoContagem.textContent = "Exibindo 1 linguagem.";
        } else if (visiveis > 1) {
          textoContagem.textContent = "Exibindo " + visiveis + " linguagens.";
        } else {
          textoContagem.textContent = "Nenhuma linguagem corresponde à busca.";
        }
      }

      if (estadoVazio) {
        estadoVazio.style.display = visiveis === 0 ? "block" : "none";
      }

      if (rolarAtePrimeira && primeiraVisivel && categoriaAtiva !== "Todas") {
        primeiraVisivel.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    function renderizarFiltrosScroll() {
      if (!barraFiltros) return;

      barraFiltros.innerHTML = categorias
        .map(function (categoria) {
          const ativa = categoria === categoriaAtiva;
          const meta = mapaCategorias[categoria];
          const estiloBtn = meta
            ? ' style="--btn-accent: ' +
              escaparHTML(meta.cor) +
              "; --btn-accent-text: " +
              escaparHTML(meta.corTexto) +
              ';"'
            : "";

          return (
            '<button type="button" class="filter-btn' +
            (ativa ? " is-active" : "") +
            '" data-category="' +
            escaparHTML(categoria) +
            '" aria-pressed="' +
            String(ativa) +
            '"' +
            estiloBtn +
            ">" +
            escaparHTML(categoria) +
            "</button>"
          );
        })
        .join("");

      barraFiltros.querySelectorAll(".filter-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          categoriaAtiva = btn.getAttribute("data-category") || "Todas";
          renderizarFiltrosScroll();
          aplicarFiltroScroll(true);
        });
      });
    }

    if (campoBusca) {
      campoBusca.addEventListener("input", function (e) {
        termoBusca = e.target.value;
        aplicarFiltroScroll(false);
      });
    }

    if (btnLimparBusca && campoBusca) {
      btnLimparBusca.addEventListener("click", function () {
        termoBusca = "";
        campoBusca.value = "";
        aplicarFiltroScroll(false);
        campoBusca.focus();
      });
    }

    const btnResetVazio = document.getElementById("scroll-reset-btn");
    if (btnResetVazio) {
      btnResetVazio.addEventListener("click", function () {
        categoriaAtiva = "Todas";
        termoBusca = "";
        if (campoBusca) campoBusca.value = "";
        renderizarFiltrosScroll();
        aplicarFiltroScroll(false);
      });
    }

    renderizarFiltrosScroll();
    aplicarFiltroScroll(false);
  }

  /* ------------------------------------------------------------------------
     10. FORMULÁRIO DE CONTATO (contato.html e seção #contato em index.html)
     ------------------------------------------------------------------------ */
  function initFormularioContato() {
    const form = document.getElementById("contact-form");
    if (!form) return;

    const campoNome = document.getElementById("nome");
    const campoEmail = document.getElementById("email");
    const campoAssunto = document.getElementById("assunto");
    const campoMensagem = document.getElementById("mensagem");
    const caixaFeedback = document.getElementById("form-feedback");

    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function definirErro(campo, mensagem) {
      const idErro = campo.getAttribute("aria-describedby");
      const elementoErro = idErro ? document.getElementById(idErro) : null;

      if (mensagem) {
        campo.setAttribute("aria-invalid", "true");
        if (elementoErro) elementoErro.textContent = mensagem;
      } else {
        campo.setAttribute("aria-invalid", "false");
        if (elementoErro) elementoErro.textContent = "";
      }
    }

    function validarCampo(campo) {
      const valor = campo.value.trim();

      if (campo === campoNome) {
        if (!valor) {
          definirErro(campo, "Informe seu nome para podermos identificar sua mensagem.");
          return false;
        }
        if (valor.length < 2) {
          definirErro(campo, "Digite pelo menos 2 caracteres no campo de nome.");
          return false;
        }
        definirErro(campo, "");
        return true;
      }

      if (campo === campoEmail) {
        if (!valor || !regexEmail.test(valor)) {
          definirErro(
            campo,
            "Informe um endereço de e-mail válido (ex.: nome@dominio.com)."
          );
          return false;
        }
        definirErro(campo, "");
        return true;
      }

      if (campo === campoAssunto) {
        if (!valor) {
          definirErro(campo, "Selecione o assunto da mensagem para continuar.");
          return false;
        }
        definirErro(campo, "");
        return true;
      }

      if (campo === campoMensagem) {
        if (!valor) {
          definirErro(campo, "Escreva sua mensagem antes de enviar.");
          return false;
        }
        if (valor.length < 15) {
          definirErro(
            campo,
            "A mensagem precisa ter pelo menos 15 caracteres para dar contexto ao seu recado."
          );
          return false;
        }
        definirErro(campo, "");
        return true;
      }

      return true;
    }

    [campoNome, campoEmail, campoAssunto, campoMensagem].forEach(function (campo) {
      if (!campo) return;
      campo.addEventListener("input", function () {
        if (campo.getAttribute("aria-invalid") === "true") {
          validarCampo(campo);
        }
      });
      campo.addEventListener("blur", function () {
        if (campo.value.trim() !== "") {
          validarCampo(campo);
        }
      });
    });

    form.addEventListener("submit", function (evento) {
      evento.preventDefault();

      const campos = [campoNome, campoEmail, campoAssunto, campoMensagem];
      let primeiroInvalido = null;

      campos.forEach(function (campo) {
        const valido = validarCampo(campo);
        if (!valido && !primeiroInvalido) {
          primeiroInvalido = campo;
        }
      });

      if (primeiroInvalido) {
        if (caixaFeedback) {
          caixaFeedback.className = "form-feedback is-error";
          caixaFeedback.textContent =
            "Revise os campos destacados acima para concluir o envio.";
        }
        primeiroInvalido.focus();
        return;
      }

      const nomePessoa = campoNome.value.trim();
      if (caixaFeedback) {
        caixaFeedback.className = "form-feedback is-success";
        caixaFeedback.innerHTML =
          "<strong>Mensagem validada com sucesso, " +
          escaparHTML(nomePessoa) +
          "!</strong><br>" +
          "Como este projeto acadêmico funciona inteiramente no front-end (sem servidor), nenhum dado foi transmitido pela rede.";
      }

      form.reset();
      campos.forEach(function (campo) {
        campo.setAttribute("aria-invalid", "false");
      });
    });
  }

  /* ------------------------------------------------------------------------
     11. INTEGRAÇÃO COM PAGES CMS (data/*.json)
     Quando servido via HTTP/HTTPS (Vercel), lê automaticamente as edições
     feitas pelo painel visual do Pages CMS em data/album.json, data/sobre.json
     e data/linguagens/*.json. Em file://, usa o fallback embutido sem erros.
     ------------------------------------------------------------------------ */
  function aplicarDadosAlbum(album) {
    if (!album) return;
    if (album.emailRecomendacoes) {
      ALBUM_RECOMMENDATION_CONFIG.emailDestino = album.emailRecomendacoes;
    }

    document.querySelectorAll("[data-cms-album-selo]").forEach(function (el) {
      if (album.selo) el.textContent = album.selo;
    });
    document.querySelectorAll("[data-cms-album-titulo]").forEach(function (el) {
      if (album.titulo) el.textContent = album.titulo;
    });
    document.querySelectorAll("[data-cms-album-artista]").forEach(function (el) {
      if (album.artista) el.textContent = album.artista;
    });
    document.querySelectorAll("[data-cms-album-descricao]").forEach(function (el) {
      if (album.descricao) el.textContent = album.descricao;
    });
    document.querySelectorAll("[data-cms-album-capa]").forEach(function (el) {
      if (album.capa) el.setAttribute("src", album.capa);
      if (album.altCapa) el.setAttribute("alt", album.altCapa);
    });
    document.querySelectorAll("[data-cms-album-spotify]").forEach(function (el) {
      if (album.spotifyUrl) el.setAttribute("href", album.spotifyUrl);
    });
  }

  function aplicarDadosSobre(sobre) {
    if (!sobre) return;

    const mapTexto = {
      "[data-cms-sobre-titulo]": sobre.tituloSobre,
      "[data-cms-sobre-p1]": sobre.bioParagrafo1,
      "[data-cms-sobre-p2]": sobre.bioParagrafo2,
      "[data-cms-equipe-cargo]": sobre.cargoEquipe,
      "[data-cms-equipe-nome]": sobre.nomeEquipe,
      "[data-cms-equipe-resumo]": sobre.resumoEquipe,
      "[data-cms-contato-chamada]": sobre.chamadaContato
    };

    Object.keys(mapTexto).forEach(function (seletor) {
      const val = mapTexto[seletor];
      if (!val) return;
      document.querySelectorAll(seletor).forEach(function (el) {
        el.textContent = val;
      });
    });

    if (Array.isArray(sobre.fatosPerfil)) {
      const listaFatos = document.querySelector("[data-cms-equipe-fatos]");
      if (listaFatos) {
        listaFatos.innerHTML = sobre.fatosPerfil
          .map(function (fato) {
            return '<li class="team-fact-pill">' + escaparHTML(fato) + "</li>";
          })
          .join("");
      }
    }

    if (sobre.email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
        a.setAttribute("href", "mailto:" + sobre.email);
        a.setAttribute("aria-label", "Enviar e-mail para " + sobre.email);
        const span = a.querySelector("span");
        if (span) span.textContent = sobre.email;
      });
    }

    if (sobre.instagramUrl && sobre.instagramHandle) {
      document.querySelectorAll('a[href*="instagram.com"]').forEach(function (a) {
        a.setAttribute("href", sobre.instagramUrl);
        a.setAttribute(
          "aria-label",
          "Abrir perfil " + sobre.instagramHandle + " no Instagram em nova aba"
        );
        const span = a.querySelector("span");
        if (span) span.textContent = sobre.instagramHandle + " ↗";
      });
    }
  }

  function carregarDadosCMS() {
    // Em abertura direta (file://), navegadores bloqueiam fetch local — usa fallback embutido
    if (window.location.protocol === "file:") {
      return Promise.resolve();
    }

    function lerJSON(caminho) {
      return fetch(caminho, { cache: "no-store" })
        .then(function (resp) {
          return resp.ok ? resp.json() : null;
        })
        .catch(function () {
          return null;
        });
    }

    const tarefas = [lerJSON("data/album.json"), lerJSON("data/sobre.json")];
    const temPosts = Array.isArray(window.BLOG_POSTS);

    if (temPosts) {
      window.BLOG_POSTS.forEach(function (post) {
        tarefas.push(lerJSON("data/linguagens/" + post.tema + ".json"));
      });
    }

    return Promise.all(tarefas).then(function (resultados) {
      aplicarDadosAlbum(resultados[0]);
      aplicarDadosSobre(resultados[1]);

      if (temPosts) {
        for (let i = 0; i < window.BLOG_POSTS.length; i++) {
          const remoto = resultados[i + 2];
          if (remoto && typeof remoto === "object") {
            const base = window.BLOG_POSTS[i];
            window.BLOG_POSTS[i] = Object.assign({}, base, remoto, {
              artboard: Object.assign({}, base.artboard, remoto.artboard || {})
            });
          }
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     INICIALIZAÇÃO AO CARREGAR O DOM
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initMenuResponsivo();
    initLandingMenu();
    initRelogioBrasilia();
    initPluralParticles();
    initMagicDesignWords();
    initAlbumRecommendationForm();
    initFormularioContato();

    carregarDadosCMS().then(function () {
      initHome();
      initScrollLinguagens();
      initPostIndividual();
    });
  });
})();
