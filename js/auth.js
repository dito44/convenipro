// ConveniPro — js/auth.js
// Sistema de login.
// Regras:
// - No primeiro acesso, não existe loja nem usuário.
//   A tela de configuração inicial cria a loja e o dono.
// - Depois disso, o login é com usuário e senha.
// - Dono: acesso total.
// - Operador: só Vender, Preço e Caixa.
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

  dados.loja = { nome: nomeLoja };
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
function fazerLogin(usuario, senha) {
  const dados = carregarDados();
  const user = dados.usuarios.find(u => u.usuario === usuario);

  if (!user) return { ok: false, erro: 'Usuário não encontrado.' };
  if (!user.ativo) return { ok: false, erro: 'Usuário desativado. Fale com o dono da loja.' };
  if (user.senhaHash !== hashSenha(senha)) {
    return { ok: false, erro: 'Senha incorreta.' };
  }

  salvarSessao({ usuario: user.usuario, nome: user.nome, cargo: user.cargo });
  return { ok: true };
}

function sair() {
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
