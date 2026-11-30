# Site da Escola de Informática

Site didático feito só com HTML, CSS e JavaScript, usando o Supabase para guardar os dados.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `index.html` | Página inicial com o carrossel e as próximas aulas |
| `galeria.html` | Galeria de fotos e vídeos |
| `agenda.html` | Agenda de aulas |
| `mensalidades.html` | Lista de mensalidades (todos podem ver) |
| `admin.html` | Login e painel do administrador |
| `css/style.css` | Todo o visual do site |
| `js/config.js` | Onde você cola os dados do Supabase |
| `js/banco.js` | Conversa com o banco (Supabase ou modo demonstração) |
| `js/carrossel.js` | Faz o carrossel funcionar |
| `js/admin.js` | Funções do painel do administrador |
| `supabase/setup.sql` | Cria as tabelas e as regras de segurança |

## Testar agora (modo demonstração)

Abra a pasta no VS Code e use a extensão **Live Server** (botão "Go Live"), ou rode no terminal:

```
python -m http.server
```

e acesse http://localhost:8000. Login do administrador: **admin** / **admin123**.
Os dados ficam só no seu navegador.

## Ligar no Supabase (dados de verdade)

1. Crie uma conta e um projeto em https://supabase.com.
2. Abra **SQL Editor**, cole todo o arquivo `supabase/setup.sql` e clique em **Run**.
3. Em **Authentication > Sign In / Providers**, desligue **Allow new users to sign up**.
4. Em **Authentication > Users > Add user**, crie o e-mail e a senha do administrador.
5. Em **Project Settings > API**, copie a **Project URL** e a chave **anon public** para o arquivo `js/config.js`.

Pronto: o aviso amarelo some e tudo passa a ser salvo na nuvem.

## Por que precisa do Supabase?

Esconder botões com JavaScript não protege nada, porque qualquer pessoa pode abrir o
código no navegador (F12). Quem garante que só o administrador adiciona ou apaga é o
Supabase, com as regras do `setup.sql`: todo mundo pode **ver**, mas só quem fez
**login** pode **mudar**.
