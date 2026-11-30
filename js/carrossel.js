// =========================================================
// CARROSSEL DA PÁGINA INICIAL
// Busca as mídias marcadas como "carrossel" e passa uma por vez.
// Fotos ficam 5 segundos. Vídeos tocam até o fim.
// =========================================================

const TEMPO_FOTO = 5000; // 5 segundos

async function iniciarCarrossel() {
  const caixa = document.getElementById("carrossel");
  let midias = [];
  try {
    midias = (await Banco.listar("midias", "criado_em")).filter((m) => m.local === "carrossel");
  } catch (erro) {
    caixa.innerHTML = `<p style="color:#fff;padding:20px">Erro: ${escaparHTML(erro.message)}</p>`;
    return;
  }

  if (midias.length === 0) {
    caixa.innerHTML =
      '<p style="color:#fff;padding:20px">Nenhuma mídia no carrossel ainda. O administrador pode adicionar no painel.</p>';
    return;
  }

  // 1. Monta os slides, as setas e as bolinhas
  caixa.innerHTML =
    midias.map((m) => `
      <div class="slide">
        ${htmlDaMidia(m, false)}
        ${m.titulo ? `<div class="legenda">${escaparHTML(m.titulo)}</div>` : ""}
      </div>`).join("") +
    `<button class="seta esq" aria-label="Anterior">&#8249;</button>
     <button class="seta dir" aria-label="Próximo">&#8250;</button>
     <div class="bolinhas">${midias.map((_, i) => `<button aria-label="Slide ${i + 1}"></button>`).join("")}</div>`;

  const slides = caixa.querySelectorAll(".slide");
  const bolinhas = caixa.querySelectorAll(".bolinhas button");
  let atual = 0;
  let temporizador = null;

  // 2. Função que mostra o slide número "n"
  function mostrar(n) {
    clearTimeout(temporizador);
    atual = (n + slides.length) % slides.length; // volta ao início no fim

    slides.forEach((s, i) => {
      s.classList.toggle("ativo", i === atual);
      const video = s.querySelector("video");
      if (video) {
        video.loop = false;
        if (i === atual) { video.currentTime = 0; video.play().catch(() => {}); }
        else video.pause();
      }
    });
    bolinhas.forEach((b, i) => b.classList.toggle("ativo", i === atual));

    if (slides.length < 2) return;
    const video = slides[atual].querySelector("video");
    if (video) video.onended = () => mostrar(atual + 1);
    else temporizador = setTimeout(() => mostrar(atual + 1), TEMPO_FOTO);
  }

  // 3. Liga os botões
  caixa.querySelector(".seta.esq").onclick = () => mostrar(atual - 1);
  caixa.querySelector(".seta.dir").onclick = () => mostrar(atual + 1);
  bolinhas.forEach((b, i) => (b.onclick = () => mostrar(i)));

  mostrar(0);
}

iniciarCarrossel();
