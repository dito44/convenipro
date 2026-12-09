// ConveniPro — js/auth.js
// Sistema de login. São DOIS logins separados, no mesmo código:
// 1) Login da LOJA: dono e operador. Abre o PDV, Preço, Produtos,
//    Caixa, Relatórios e Usuários. NÃO abre o painel do administrador.
// 2) Login do ADMINISTRADOR: só o Expedito, dono do sistema.
//    Abre só o painel do administrador. NÃO abre o PDV da loja.
// Regras:
// - No primeiro acesso, não existe loja nem usuário.
//   A tela de configuração inicial cria a loja e o dono.
// - Depois disso, o login é com usuário e senha.
// - Dono: acesso total.
// - Operador: só Vender, Preço e Caixa.
// - Loja bloqueada pelo administrador: ninguém da loja entra,
//   e quem estava conectado é desconectado na hora.
// - A senha NÃO fica salva em texto. Guardamos só um
//   "hash" simples dela (ver a função hashSenha).
//   ATENÇÃO: esse hash é só para aprender. Na versão
//   final, com servidor, a senha deve ser guardada com
//   um método forte (ex.: PBKDF2 / bcrypt) no servidor,
//   nunca no navegador.

// Hash simples, só para estudo. Não use em produção.
function hashSenha(senha) {
  let hash = 5381;
  for (let i = 0; i < senha.length; i++) {
    hash = ((hash << 5) + hash + senha.charCodeAt(i)) >>> 0;
  }
  return 'h' + hash.toString(16);
}

// Configuração inicial: cria a loja e o primeiro usuário (dono).
// Não existe usuário fixo no código — o dono é criado aqui,
// na primeira vez que o sistema é aberto.
function configurarLoja(nomeLoja, nomeDono, usuario, senha) {
  const dados = carregarDados();
  if (dados.loja) return { ok: false, erro: 'A loja já foi configurada.' };
  if (!nomeLoja || !nomeDono || !usuario || !senha) {
    return { ok: false, erro: 'Preencha todos os campos.' };
  }
  if (senha.length < 4) {
    return { ok: false, erro: 'A senha precisa ter pelo menos 4 caracteres.' };
  }

  dados.loja = { nome: nomeLoja, bloqueada: false, ultimoAcesso: new Date().toISOString() };
  dados.usuarios.push({
    id: novoId(),
    nome: nomeDono,
    usuario: usuario,
    senhaHash: hashSenha(senha),
    cargo: 'dono',
    ativo: true
  });
  salvarDados(dados);

  // Já entra logado como dono depois de configurar.
  salvarSessao({ usuario: usuario, nome: nomeDono, cargo: 'dono' });
  return { ok: true };
}

// Entrar com usuário e senha.
// O login da loja NUNCA aceita a conta do administrador:
// o administrador não está na lista de usuários da loja,
// então ele cai em "Usuário não encontrado" aqui.
function fazerLogin(usuario, senha) {
  const dados = carregarDados();
  if (dados.loja && dados.loja.bloqueada) {
    return { ok: false, erro: 'Acesso da loja bloqueado pelo administrador. Fale com o Expedito.' };
  }
  const user = dados.usuarios.find(u => u.usuario === usuario);

  if (!user) return { ok: false, erro: 'Usuário não encontrado.' };
  if (!user.ativo) return { ok: false, erro: 'Usuário desativado. Fale com o dono da loja.' };
  if (user.senhaHash !== hashSenha(senha)) {
    return { ok: false, erro: 'Senha incorreta.' };
  }

  salvarSessao({ usuario: user.usuario, nome: user.nome, cargo: user.cargo });
  registrarSessaoAtiva({ usuario: user.usuario, nome: user.nome, cargo: user.cargo });
  return { ok: true };
}

function sair() {
  const sessao = carregarSessao();
  if (sessao) removerSessaoAtiva(sessao.usuario);
  salvarSessao(null);
}

// Quem está logado agora? Retorna null se ninguém estiver logado.
function usuarioLogado() {
  return carregarSessao();
}

// O dono pode cadastrar outros usuários (operadores ou outro dono).
function cadastrarUsuario(nome, usuario, senha, cargo) {
  const dados = carregarDados();
  if (!nome || !usuario || !senha) return { ok: false, erro: 'Preencha todos os campos.' };
  if (dados.usuarios.some(u => u.usuario === usuario)) {
    return { ok: false, erro: 'Esse usuário já existe.' };
  }
  dados.usuarios.push({
    id: novoId(),
    nome: nome,
    usuario: usuario,
    senhaHash: hashSenha(senha),
    cargo: cargo,
    ativo: true
  });
  salvarDados(dados);
  return { ok: true };
}

function desativarUsuario(id) {
  const dados = carregarDados();
  const user = dados.usuarios.find(u => u.id === id);
  if (!user) return;
  user.ativo = !user.ativo; // liga / desliga
  salvarDados(dados);
}

function redefinirSenha(id, novaSenha) {
  const dados = carregarDados();
  const user = dados.usuarios.find(u => u.id === id);
  if (!user || novaSenha.length < 4) return { ok: false, erro: 'Senha muito curta.' };
  user.senhaHash = hashSenha(novaSenha);
  salvarDados(dados);
  return { ok: true };
}

// ---------- ADMINISTRADOR (só o Expedito) ----------
// Conta separada da loja, criada na primeira vez que abrir
// a "Área do administrador". Não existe usuário fixo no código.

// Criar a conta do administrador (só na primeira vez).
function configurarAdmin(nome, usuario, senha) {
  const dados = carregarDados();
  if (dados.admin) return { ok: false, erro: 'O administrador já foi configurado.' };
  if (!nome || !usuario || !senha) {
    return { ok: false, erro: 'Preencha todos os campos.' };
  }
  if (senha.length < 4) {
    return { ok: false, erro: 'A senha precisa ter pelo menos 4 caracteres.' };
  }
  dados.admin = { nome: nome, usuario: usuario, senhaHash: hashSenha(senha) };
  salvarDados(dados);
  salvarSessaoAdmin({ usuario: usuario, nome: nome, cargo: 'admin' });
  return { ok: true };
}

// Entrar no painel do administrador.
// O login do administrador NUNCA aceita usuário da loja:
// a loja só existe em dados.usuarios, e aqui só olhamos dados.admin.
function fazerLoginAdmin(usuario, senha) {
  const dados = carregarDados();
  const admin = dados.admin;
  if (!admin) return { ok: false, erro: 'O administrador ainda não foi configurado.' };
  if (admin.usuario !== usuario) return { ok: false, erro: 'Usuário não encontrado.' };
  if (admin.senhaHash !== hashSenha(senha)) {
    return { ok: false, erro: 'Senha incorreta.' };
  }
  salvarSessaoAdmin({ usuario: admin.usuario, nome: admin.nome, cargo: 'admin' });
  return { ok: true };
}

function usuarioAdminLogado() {
  return carregarSessaoAdmin();
}

function sairAdmin() {
  salvarSessaoAdmin(null);
}

// Desconectar um usuário da loja: tira ele da lista de
// "conectado agora". Se ele estiver logado neste navegador,
// a sessão dele também é apagada.
function desconectarUsuarioDaLoja(usuario) {
  removerSessaoAtiva(usuario);
  const sessao = carregarSessao();
  if (sessao && sessao.usuario === usuario) salvarSessao(null);
}

// Bloquear ou liberar o acesso da loja.
// Bloquear: desconecta TODO MUNDO da loja na hora
// (limpa a lista de conectados e a sessão da loja)
// e impede novos logins até liberar de novo.
function bloquearLoja(bloquear) {
  const dados = carregarDados();
  if (!dados.loja) return { ok: false, erro: 'Nenhuma loja cadastrada ainda.' };
  dados.loja.bloqueada = !!bloquear;
  if (bloquear) {
    dados.sessoesAtivas = [];
    salvarDados(dados);
    salvarSessao(null);
  } else {
    salvarDados(dados);
  }
  return { ok: true };
}
