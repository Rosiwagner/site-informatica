// =========================================================
// BANCO DE DADOS
// ---------------------------------------------------------
// Este arquivo cria o objeto "Banco". As páginas só conversam
// com ele, sem saber se os dados vêm do Supabase ou do navegador.
//
// Tabelas usadas:
//   midias       -> fotos e vídeos (galeria e carrossel)
//   aulas        -> agenda de aulas
//   mensalidades -> controle de pagamento dos alunos
// =========================================================

const MODO_DEMO = !SUPABASE_URL || !SUPABASE_ANON_KEY;

// Gera um id simples para o modo demonstração
function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------------------------------------------------------
// VERSÃO 1: SUPABASE (dados na nuvem, de verdade)
// ---------------------------------------------------------
function criarBancoSupabase() {
  // "supabase" vem do script carregado no HTML
  const cliente = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const BUCKET = "midias"; // pasta de arquivos criada no setup.sql

  // Se o Supabase devolver erro, mostramos e paramos
  function conferir({ data, error }) {
    if (error) throw new Error(error.message);
    return data;
  }

  return {
    modoDemo: false,

    async listar(tabela, colunaOrdem, crescente = true) {
      return conferir(
        await cliente.from(tabela).select("*").order(colunaOrdem, { ascending: crescente })
      );
    },
    async inserir(tabela, dados) {
      return conferir(await cliente.from(tabela).insert(dados).select().single());
    },
    async atualizar(tabela, id, campos) {
      return conferir(await cliente.from(tabela).update(campos).eq("id", id));
    },
    async apagar(tabela, id) {
      return conferir(await cliente.from(tabela).delete().eq("id", id));
    },

    // Envia o arquivo para o Storage e devolve o link público
    async enviarArquivo(arquivo) {
      const nomeLimpo = arquivo.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const caminho = `${Date.now()}_${nomeLimpo}`;
      conferir(await cliente.storage.from(BUCKET).upload(caminho, arquivo));
      const { data } = cliente.storage.from(BUCKET).getPublicUrl(caminho);
      return { url: data.publicUrl, caminho };
    },
    async apagarArquivo(caminho) {
      if (caminho) conferir(await cliente.storage.from(BUCKET).remove([caminho]));
    },

    // Login: o usuário admin é criado no painel do Supabase
    async entrar(email, senha) {
      conferir(await cliente.auth.signInWithPassword({ email, password: senha }));
    },
    async sair() {
      await cliente.auth.signOut();
    },
    async estaLogado() {
      const { data } = await cliente.auth.getSession();
      return !!data.session;
    },
  };
}

// ---------------------------------------------------------
// VERSÃO 2: DEMONSTRAÇÃO (dados no localStorage do navegador)
// Serve para testar o site sem criar conta no Supabase.
// ---------------------------------------------------------
function criarBancoDemo() {
  const ler = (tabela) => {
    try { return JSON.parse(localStorage.getItem("demo_" + tabela)) || []; }
    catch { return []; }
  };
  const gravar = (tabela, lista) => {
    try { localStorage.setItem("demo_" + tabela, JSON.stringify(lista)); }
    catch { throw new Error("O navegador ficou sem espaço. Use arquivos menores no modo demonstração."); }
  };

  return {
    modoDemo: true,

    async listar(tabela, colunaOrdem, crescente = true) {
      const lista = ler(tabela);
      lista.sort((a, b) => {
        const x = String(a[colunaOrdem] ?? ""), y = String(b[colunaOrdem] ?? "");
        return crescente ? x.localeCompare(y) : y.localeCompare(x);
      });
      return lista;
    },
    async inserir(tabela, dados) {
      const novo = { id: gerarId(), criado_em: new Date().toISOString(), ...dados };
      gravar(tabela, [...ler(tabela), novo]);
      return novo;
    },
    async atualizar(tabela, id, campos) {
      gravar(tabela, ler(tabela).map((item) => (item.id === id ? { ...item, ...campos } : item)));
    },
    async apagar(tabela, id) {
      gravar(tabela, ler(tabela).filter((item) => item.id !== id));
    },

    // No modo demo o arquivo vira texto (data URL) e fica no navegador
    async enviarArquivo(arquivo) {
      if (arquivo.size > 3 * 1024 * 1024) {
        throw new Error("No modo demonstração use arquivos de até 3 MB.");
      }
      const url = await new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => resolve(leitor.result);
        leitor.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
        leitor.readAsDataURL(arquivo);
      });
      return { url, caminho: null };
    },
    async apagarArquivo() {},

    async entrar(email, senha) {
      if (email !== "admin" || senha !== "admin123") {
        throw new Error("Usuário ou senha incorretos.");
      }
      sessionStorage.setItem("demo_logado", "sim");
    },
    async sair() {
      sessionStorage.removeItem("demo_logado");
    },
    async estaLogado() {
      return sessionStorage.getItem("demo_logado") === "sim";
    },
  };
}

const Banco = MODO_DEMO ? criarBancoDemo() : criarBancoSupabase();

// ---------------------------------------------------------
// FUNÇÕES DE AJUDA usadas em várias páginas
// ---------------------------------------------------------

// Evita que textos digitados virem código HTML (segurança!)
function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

// 150 -> "R$ 150,00"
function formatarDinheiro(valor) {
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// "2026-12-05" -> "05/12/2026"
function formatarData(dataISO) {
  if (!dataISO) return "";
  const [ano, mes, dia] = dataISO.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

// Cria a tag <img> ou <video> certa para cada mídia
function htmlDaMidia(midia, comControles = true) {
  const url = escaparHTML(midia.url);
  const titulo = escaparHTML(midia.titulo);
  if (midia.tipo === "video") {
    return `<video src="${url}" ${comControles ? "controls" : "muted autoplay loop"} playsinline preload="metadata"></video>`;
  }
  return `<img src="${url}" alt="${titulo}" loading="lazy">`;
}

// Mostra o aviso de modo demonstração no topo da página
document.addEventListener("DOMContentLoaded", () => {
  if (!MODO_DEMO) return;
  const main = document.querySelector("main");
  const aviso = document.createElement("div");
  aviso.className = "aviso";
  aviso.innerHTML =
    "<strong>Modo demonstração:</strong> os dados ficam só neste navegador. " +
    "Preencha o arquivo <code>js/config.js</code> com os dados do Supabase para salvar na nuvem.";
  main.prepend(aviso);
});
