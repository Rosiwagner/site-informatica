// =========================================================
// CONFIGURAÇÃO DO SUPABASE
// ---------------------------------------------------------
// 1. Crie um projeto grátis em https://supabase.com
// 2. Vá em Project Settings > API e copie:
//    - "Project URL"      -> cole em SUPABASE_URL
//    - "Publishable key" (sb_publishable_...) -> cole em SUPABASE_ANON_KEY
//
// A chave "anon" PODE ficar no código do site: quem protege os
// dados são as regras de segurança (RLS) do arquivo supabase/setup.sql.
// NUNCA coloque aqui a chave "service_role".
//
// Enquanto os dois campos estiverem vazios, o site roda em
// MODO DEMONSTRAÇÃO: os dados ficam salvos só no seu navegador
// e o login do administrador é  admin / admin123.
// =========================================================

const SUPABASE_URL = "https://qsthlimwomhkddvksrbs.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_9Ygpwzuch1qEAFauzIZMVQ_2p75VQdb";
