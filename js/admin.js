// =========================================================
// PAINEL DO ADMINISTRADOR
// ---------------------------------------------------------
// Esconder o painel no navegador NÃO é segurança de verdade:
// qualquer um pode mexer no JavaScript. Quem impede um aluno
// de apagar fotos é o Supabase, com as regras do setup.sql,
// que só aceitam alterações de quem fez login.
// =========================================================

const $ = (id) => document.getElementById(id);

// ---------- LOGIN ----------
async function verificarLogin() {
  const logado = await Banco.estaLogado();
  $("tela-login").classList.toggle("escondido", logado);
  $("painel").classList.toggle("escondido", !logado);
  if (logado) {
    carregarMidias();
    carregarAulas();
    carregarMensalidades();
  }
}

$("form-login").onsubmit = async (evento) => {
  evento.preventDefault(); // impede a página de recarregar
  $("login-erro").textContent = "";
  try {
    await Banco.entrar($("login-email").value.trim(), $("login-senha").value);
    $("form-login").reset();
    verificarLogin();
  } catch (erro) {
    $("login-erro").textContent = erro.message;
  }
};

$("botao-sair").onclick = async () => {
  await Banco.sair();
  verificarLogin();
};

// ---------- ABAS ----------
document.querySelectorAll(".abas button").forEach((botao) => {
  botao.onclick = () => {
    document.querySelectorAll(".abas button").forEach((b) => {
      b.classList.toggle("ativo", b === botao);
      $(b.dataset.aba).classList.toggle("escondido", b !== botao);
    });
  };
});

// Desliga o botão enquanto salva, para não enviar duas vezes
async function comBotaoOcupado(form, tarefa) {
  const botao = form.querySelector("button[type=submit]");
  botao.disabled = true;
  try {
    await tarefa();
    form.reset();
  } catch (erro) {
    alert("Erro: " + erro.message);
  } finally {
    botao.disabled = false;
  }
}

// =========================================================
// FOTOS E VÍDEOS
// =========================================================
async function carregarMidias() {
  const caixa = $("lista-midias");
  const midias = await Banco.listar("midias", "criado_em", false);
  if (midias.length === 0) {
    caixa.innerHTML = '<p class="vazio">Nenhuma foto ou vídeo ainda.</p>';
    return;
  }
  caixa.innerHTML = midias.map((m) => `
    <div class="item-midia">
      ${htmlDaMidia(m)}
      <div class="info">
        <span>${escaparHTML(m.titulo) || "(sem título)"}<br>
          <small>${m.local === "carrossel" ? "Carrossel" : "Galeria"}</small></span>
        <button class="perigo" data-apagar-midia="${m.id}">Apagar</button>
      </div>
    </div>`).join("");

  caixa.querySelectorAll("[data-apagar-midia]").forEach((botao) => {
    botao.onclick = async () => {
      if (!confirm("Apagar esta mídia?")) return;
      const midia = midias.find((m) => m.id == botao.dataset.apagarMidia);
      try {
        await Banco.apagarArquivo(midia.caminho); // apaga o arquivo
        await Banco.apagar("midias", midia.id);   // apaga o registro
        carregarMidias();
      } catch (erro) { alert("Erro: " + erro.message); }
    };
  });
}

$("form-midia").onsubmit = (evento) => {
  evento.preventDefault();
  comBotaoOcupado(evento.target, async () => {
    const arquivo = $("midia-arquivo").files[0];
    const tipo = arquivo.type.startsWith("video") ? "video" : "foto";
    const { url, caminho } = await Banco.enviarArquivo(arquivo);
    await Banco.inserir("midias", {
      tipo,
      url,
      caminho,
      titulo: $("midia-titulo").value.trim(),
      local: $("midia-local").value,
    });
    carregarMidias();
  });
};

// =========================================================
// AULAS
// =========================================================
async function carregarAulas() {
  const corpo = $("lista-aulas");
  const aulas = await Banco.listar("aulas", "data");
  aulas.sort((a, b) => (a.data + a.hora_inicio).localeCompare(b.data + b.hora_inicio));
  if (aulas.length === 0) {
    corpo.innerHTML = '<tr><td colspan="5" class="vazio">Nenhuma aula cadastrada.</td></tr>';
    return;
  }
  corpo.innerHTML = aulas.map((a) => `
    <tr>
      <td>${formatarData(a.data)}</td>
      <td>${escaparHTML(a.hora_inicio?.slice(0, 5))} às ${escaparHTML(a.hora_fim?.slice(0, 5))}</td>
      <td>${escaparHTML(a.titulo)}</td>
      <td>${escaparHTML(a.professor)}</td>
      <td><button class="perigo" data-apagar-aula="${a.id}">Apagar</button></td>
    </tr>`).join("");

  corpo.querySelectorAll("[data-apagar-aula]").forEach((botao) => {
    botao.onclick = async () => {
      if (!confirm("Apagar esta aula?")) return;
      await Banco.apagar("aulas", botao.dataset.apagarAula);
      carregarAulas();
    };
  });
}

$("form-aula").onsubmit = (evento) => {
  evento.preventDefault();
  comBotaoOcupado(evento.target, async () => {
    await Banco.inserir("aulas", {
      titulo: $("aula-titulo").value.trim(),
      professor: $("aula-professor").value.trim(),
      data: $("aula-data").value,
      hora_inicio: $("aula-inicio").value,
      hora_fim: $("aula-fim").value,
      descricao: $("aula-descricao").value.trim(),
    });
    carregarAulas();
  });
};

// =========================================================
// MENSALIDADES
// =========================================================
async function carregarMensalidades() {
  const corpo = $("lista-mensalidades");
  const lista = await Banco.listar("mensalidades", "aluno");
  if (lista.length === 0) {
    corpo.innerHTML = '<tr><td colspan="5" class="vazio">Nenhuma mensalidade cadastrada.</td></tr>';
    return;
  }
  corpo.innerHTML = lista.map((m) => `
    <tr>
      <td>${escaparHTML(m.aluno)}</td>
      <td>${escaparHTML(m.mes)}</td>
      <td>${formatarDinheiro(m.valor)}</td>
      <td>${m.pago
        ? '<span class="etiqueta pago">Paga</span>'
        : '<span class="etiqueta pendente">Não paga</span>'}</td>
      <td>
        <button data-trocar="${m.id}" data-pago="${m.pago}">
          ${m.pago ? "Marcar como não paga" : "Marcar como paga"}
        </button>
        <button class="perigo" data-apagar-mens="${m.id}">Apagar</button>
      </td>
    </tr>`).join("");

  // Botão que inverte paga <-> não paga
  corpo.querySelectorAll("[data-trocar]").forEach((botao) => {
    botao.onclick = async () => {
      await Banco.atualizar("mensalidades", botao.dataset.trocar, {
        pago: botao.dataset.pago !== "true",
      });
      carregarMensalidades();
    };
  });
  corpo.querySelectorAll("[data-apagar-mens]").forEach((botao) => {
    botao.onclick = async () => {
      if (!confirm("Apagar esta mensalidade?")) return;
      await Banco.apagar("mensalidades", botao.dataset.apagarMens);
      carregarMensalidades();
    };
  });
}

$("form-mensalidade").onsubmit = (evento) => {
  evento.preventDefault();
  comBotaoOcupado(evento.target, async () => {
    await Banco.inserir("mensalidades", {
      aluno: $("mens-aluno").value.trim(),
      mes: $("mens-mes").value.trim(),
      valor: Number($("mens-valor").value),
      pago: $("mens-pago").checked,
    });
    carregarMensalidades();
  });
};

verificarLogin();
