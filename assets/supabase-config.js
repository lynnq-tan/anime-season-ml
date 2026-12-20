// Configuracao publica do Supabase.
// A anon key e publica por desenho: quem protege os dados e o
// Row Level Security no banco, nao o segredo da chave.
// A service_role key NUNCA entra aqui, ela fica no cofre seguro.
window.SUPABASE_CONFIG = {
  url: "",
  anonKey: ""
};
