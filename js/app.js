// ConveniPro — js/app.js
// Aqui fica a tela principal: abas, PDV, preço, produtos,
// caixa, relatórios e usuários. Tudo usa os dados do store.js
// e as funções de login do auth.js.

let dados = carregarDados();
let carrinho = []; // itens da venda atual: { codigo, nome, preco, custo, qtd }
let produtoEditandoId = null;

function $(id) { return document.getElementById(id); }
function dinheiro(v) { return formatarReais(v); }

// ---------- Início: decide qual tela mostrar ----------
document.addEventListener('DOMContentLoaded', iniciar);

function iniciar() {
  dados = carregarDados();
  const sessao = usuarioLogado();
  const sessaoAdmin = usuarioAdminLogado();

  // Se a loja foi bloqueada, a sessão da loja não vale mais.
  if (sessao && dados.loja && dados.loja.bloqueada) {
    sair();
  }

  if (sessaoAdmin) {
    entrarNoAdmin();
  } else if (!dados.loja) {
    mostrarTela('config');
  } else if (!usuarioLogado()) {
    mostrarTela('login');
  } else {
    entrarNoApp();
  }

  // Botões das telas de login / configuração
  $('btn-configurar').addEventListener('click', onConfigurar);
  $('btn-entrar').addEventListener('click', onEntrar);
  $('btn-sair').addEventListener('click', () => { sair(); location.reload(); });

  // "Já tem um login? Entrar" — vai direto para o login sem criar loja de novo.
  $('link-ja-tem-login').addEventListener('click', e => { e.preventDefault(); mostrarTela('login'); });
  // Volta do login para a configuração inicial (para quem ainda não tem loja).
  $('link-criar-loja').addEventListener('click', e => { e.preventDefault(); mostrarTela('config'); });

  // "Área do administrador" — abre a configuração do admin na
  // primeira vez, e o login do admin depois disso.
  const abrirAdmin = e => { e.preventDefault(); mostrarTelaAdmin(); };
  $('link-admin-config').addEventListener('click', abrirAdmin);
  $('link-admin-login').addEventListener('click', abrirAdmin);
  $('link-voltar-login-admin-config').addEventListener('click', e => { e.preventDefault(); mostrarTela('login'); });
  $('link-voltar-login-admin').addEventListener('click', e => { e.preventDefault(); mostrarTela('login'); });

  // Administrador: criar conta e entrar
  $('btn-criar-admin').addEventListener('click', onCriarAdmin);
  $('btn-entrar-admin').addEventListener('click', onEntrarAdmin);
  $('btn-sair-admin').addEventListener('click', () => { sairAdmin(); location.reload(); });

  // Consultar preço sem login (para o cliente da conveniência).
  // O cliente não tem login e não vê o sistema: só esta tela.
  const abrirPrecoPublica = e => { e.preventDefault(); mostrarTela('preco-publica'); };
  $('link-preco-config').addEventListener('click', abrirPrecoPublica);
  $('link-preco-login').addEventListener('click', abrirPrecoPublica);
  $('link-voltar-preco-publica').addEventListener('click', e => { e.preventDefault(); mostrarTela(dados.loja ? 'login' : 'config'); });
  $('btn-consultar-preco-publica').addEventListener('click', consultarPrecoPublica);
  $('busca-preco-publica').addEventListener('keydown', e => {
    if (e.key === 'Enter') consultarPrecoPublica();
  });

  // Atualiza o painel do administrador sozinho a cada 30 segundos,
  // mas só quando o painel estiver aberto.
  setInterval(() => {
    if ($('admin').style.display !== 'none' && usuarioAdminLogado()) renderAdmin();
  }, 30000);

  // Abas
  document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => mostrarAba(btn.dataset.aba));
  });

  // Vender
  $('campo-codigo-barras').addEventListener('keydown', e => {
    if (e.key === 'Enter') biparCodigo();
  });
  $('busca-venda').addEventListener('input', renderGradeProdutos);
  $('input-desconto').addEventListener('input', renderCarrinho);
  $('select-pagamento').addEventListener('change', renderCarrinho);
  $('campo-recebido').addEventListener('input', renderCarrinho);
  $('btn-finalizar').addEventListener('click', finalizarVenda);

  // Preço
  $('btn-consultar-preco').addEventListener('click', consultarPreco);
  $('busca-preco').addEventListener('keydown', e => {
    if (e.key === 'Enter') consultarPreco();
  });

  // Produtos
  $('btn-salvar-produto').addEventListener('click', salvarProduto);
  $('btn-cancelar-edicao').addEventListener('click', cancelarEdicaoProduto);

  // Caixa
  $('btn-abrir-caixa').addEventListener('click', abrirCaixa);
  $('btn-sangria').addEventListener('click', () => movimentoCaixa('sangria'));
  $('btn-suprimento').addEventListener('click', () => movimentoCaixa('suprimento'));
  $('btn-fechar-caixa').addEventListener('click', fecharCaixa);

  // Relatórios
  $('select-periodo').addEventListener('change', renderRelatorios);

  // Usuários
  $('btn-add-usuario').addEventListener('click', adicionarUsuario);
}

function mostrarTela(qual) {
  $('tela-config').style.display = qual === 'config' ? 'block' : 'none';
  $('tela-login').style.display = qual === 'login' ? 'block' : 'none';
  $('tela-admin-config').style.display = qual === 'admin-config' ? 'block' : 'none';
  $('tela-admin-login').style.display = qual === 'admin-login' ? 'block' : 'none';
  $('tela-preco-publica').style.display = qual === 'preco-publica' ? 'block' : 'none';
  $('app').style.display = qual === 'app' ? 'block' : 'none';
  $('admin').style.display = qual === 'admin' ? 'block' : 'none';
}

// Decide qual tela do administrador mostrar:
// configuração na primeira vez, login depois disso.
function mostrarTelaAdmin() {
  dados = carregarDados();
  mostrarTela(dados.admin ? 'admin-login' : 'admin-config');
}

function entrarNoAdmin() {
  dados = carregarDados();
  const sessao = usuarioAdminLogado();
  if (!sessao) { mostrarTelaAdmin(); return; }
  mostrarTela('admin');
  $('admin-logado').textContent = sessao.nome + ' (administrador)';
  renderAdmin();
}

function onCriarAdmin() {
  const r = configurarAdmin(
    $('adm-cfg-nome').value.trim(),
    $('adm-cfg-usuario').value.trim(),
    $('adm-cfg-senha').value
  );
  if (!r.ok) { $('erro-admin-config').textContent = r.erro; return; }
  entrarNoAdmin();
}

function onEntrarAdmin() {
  const r = fazerLoginAdmin($('adm-login-usuario').value.trim(), $('adm-login-senha').value);
  if (!r.ok) { $('erro-admin-login').textContent = r.erro; return; }
  entrarNoAdmin();
}

// ---------- PAINEL DO ADMINISTRADOR ----------
function renderAdmin() {
  dados = carregarDados();
  const totalVendido = dados.vendas.reduce((s, v) => s + v.total, 0);
  const conectados = dados.sessoesAtivas.length;
  const lojas = dados.loja ? 1 : 0;

  $('resumo-admin').innerHTML =
    '<div class="resumo-item"><strong>' + lojas + '</strong><span>loja conectada</span></div>' +
    '<div class="resumo-item"><strong>' + dados.usuarios.length + '</strong><span>usuários da loja</span></div>' +
    '<div class="resumo-item"><strong>' + conectados + '</strong><span>conectado agora</span></div>' +
    '<div class="resumo-item"><strong>' + dados.produtos.length + '</strong><span>produtos</span></div>' +
    '<div class="resumo-item"><strong>' + dados.vendas.length + '</strong><span>vendas</span></div>' +
    '<div class="resumo-item"><strong>' + dinheiro(totalVendido) + '</strong><span>total vendido</span></div>';

  if (!dados.loja) {
    $('lista-lojas-admin').innerHTML = '<p>Nenhuma loja cadastrada ainda. Quando uma loja criar a conta dela, ela aparece aqui.</p>';
    return;
  }

  const dono = dados.usuarios.find(u => u.cargo === 'dono');
  const ultimoAcesso = dados.loja.ultimoAcesso
    ? new Date(dados.loja.ultimoAcesso).toLocaleString('pt-BR')
    : 'Nunca';
  const conectadosHtml = dados.sessoesAtivas.length
    ? dados.sessoesAtivas.map(s =>
        '<li>' + s.nome + ' (' + s.usuario + ' — ' + s.cargo + ') — desde ' +
        new Date(s.conectadoEm).toLocaleString('pt-BR') +
        ' <button onclick="desconectarUsuarioAdmin(\'' + s.usuario + '\')">Desconectar</button></li>'
      ).join('')
    : '<li>Ninguém conectado agora.</li>';

  $('lista-lojas-admin').innerHTML =
    '<div class="cartao-loja">' +
    '<h3>' + dados.loja.nome + ' ' +
    (dados.loja.bloqueada
      ? '<span class="selo-bloqueado">Acesso bloqueado</span>'
      : '<span class="selo-liberado">Acesso liberado</span>') + '</h3>' +
    '<p><strong>Dono:</strong> ' + (dono ? dono.nome + ' (' + dono.usuario + ')' : '—') + '</p>' +
    '<p><strong>Último acesso:</strong> ' + ultimoAcesso + '</p>' +
    '<p><strong>Produtos:</strong> ' + dados.produtos.length +
    ' • <strong>Vendas:</strong> ' + dados.vendas.length +
    ' • <strong>Total vendido:</strong> ' + dinheiro(totalVendido) + '</p>' +
    '<h4>Contas da loja</h4>' +
    '<ul>' + dados.usuarios.map(u =>
      '<li>' + u.nome + ' (' + u.usuario + ' — ' + u.cargo + ') — ' + (u.ativo ? 'Ativo' : 'Desativado') + '</li>'
    ).join('') + '</ul>' +
    '<h4>Conectado agora</h4>' +
    '<ul>' + conectadosHtml + '</ul>' +
    '<button class="' + (dados.loja.bloqueada ? 'btn-verde' : 'btn-vermelho') + '" onclick="onBloquearLoja()">' +
    (dados.loja.bloqueada ? 'Liberar acesso' : 'Bloquear acesso') + '</button>' +
    '<p>Bloquear desconecta todo mundo da loja na hora e impede novos logins até liberar.</p>' +
    '</div>';
}

// Botão "Bloquear acesso" / "Liberar acesso" do painel.
function onBloquearLoja() {
  dados = carregarDados();
  const r = bloquearLoja(!dados.loja.bloqueada);
  if (!r.ok) { alert(r.erro); return; }
  renderAdmin();
}

// Botão "Desconectar" ao lado de quem está conectado agora.
function desconectarUsuarioAdmin(usuario) {
  desconectarUsuarioDaLoja(usuario);
  renderAdmin();
}

// ---------- CONSULTAR PREÇO SEM LOGIN ----------
// Mesma consulta da aba Preço, mas sem pedir login.
// É a única parte que o cliente da conveniência pode usar.
function consultarPrecoPublica() {
  dados = carregarDados();
  const busca = $('busca-preco-publica').value.trim().toLowerCase();
  const el = $('resultado-preco-publica');
  if (!busca) { el.innerHTML = '<p>Digite o código ou o nome do produto.</p>'; return; }
  const produto = dados.produtos.find(p =>
    p.codigo === busca || p.nome.toLowerCase().includes(busca)
  );
  if (!produto) {
    el.innerHTML = '<p class="mensagem-erro" style="text-align:center;font-size:22px">Produto não encontrado</p>';
    return;
  }
  el.innerHTML =
    '<div class="nome-produto-grande">' + produto.nome + '</div>' +
    '<div class="preco-grande">' + dinheiro(produto.preco) + '</div>' +
    '<div class="estoque-info">Código: ' + produto.codigo + ' • ' +
    (produto.estoque > 0 ? 'Em estoque: ' + produto.estoque + ' un.' : 'Esgotado') + '</div>';
}

function entrarNoApp() {
  dados = carregarDados();
  const sessao = usuarioLogado();
  // Se a loja foi bloqueada depois do login, sai na hora.
  if (dados.loja && dados.loja.bloqueada) {
    sair();
    mostrarTela('login');
    $('erro-login').textContent = 'Acesso da loja bloqueado pelo administrador.';
    return;
  }
  mostrarTela('app');
  $('nome-loja').textContent = dados.loja.nome;
  $('usuario-logado').textContent = sessao.nome + ' (' + sessao.cargo + ')';

  // Operador só vê Vender, Preço e Caixa.
  const podeVerTudo = sessao.cargo === 'dono';
  document.querySelectorAll('nav button').forEach(btn => {
    const aba = btn.dataset.aba;
    const permitido = podeVerTudo || ['vender', 'preco', 'caixa'].includes(aba);
    btn.style.display = permitido ? '' : 'none';
  });

  renderTudo();
  mostrarAba('vender');
}

function onConfigurar() {
  const r = configurarLoja(
    $('cfg-loja').value.trim(),
    $('cfg-nome').value.trim(),
    $('cfg-usuario').value.trim(),
    $('cfg-senha').value
  );
  if (!r.ok) { $('erro-config').textContent = r.erro; return; }
  entrarNoApp();
}

function onEntrar() {
  const r = fazerLogin($('login-usuario').value.trim(), $('login-senha').value);
  if (!r.ok) { $('erro-login').textContent = r.erro; return; }
  entrarNoApp();
}

// ---------- Abas ----------
function mostrarAba(nome) {
  document.querySelectorAll('.aba').forEach(a => a.classList.remove('ativa'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('ativa'));
  const aba = $('aba-' + nome);
  if (aba) aba.classList.add('ativa');
  const botao = document.querySelector('nav button[data-aba="' + nome + '"]');
  if (botao) botao.classList.add('ativa');
  if (nome === 'vender') setTimeout(() => $('campo-codigo-barras').focus(), 50);
  if (nome === 'relatorios') renderRelatorios();
  if (nome === 'caixa') renderCaixa();
  if (nome === 'produtos') renderProdutos();
  if (nome === 'usuarios') renderUsuarios();
}

function renderTudo() {
  renderGradeProdutos();
  renderCarrinho();
  renderProdutos();
  renderCaixa();
  renderRelatorios();
  renderUsuarios();
}

// ---------- VENDER (PDV) ----------
function buscarProdutoPorCodigo(codigo) {
  return dados.produtos.find(p => p.codigo === String(codigo).trim());
}

// O leitor de código de barras "digita" o código e aperta Enter.
// Por isso o campo grande só precisa ouvir o Enter.
function biparCodigo() {
  const codigo = $('campo-codigo-barras').value.trim();
  const msg = $('msg-bipe');
  if (!codigo) return;
  const produto = buscarProdutoPorCodigo(codigo);
  if (!produto) {
    msg.textContent = 'Código não encontrado: ' + codigo;
    msg.className = 'mensagem-erro';
  } else if (produto.estoque <= 0) {
    msg.textContent = produto.nome + ' está esgotado.';
    msg.className = 'mensagem-erro';
  } else {
    adicionarAoCarrinho(produto);
    msg.textContent = 'Adicionado: ' + produto.nome + ' — ' + dinheiro(produto.preco);
    msg.className = 'mensagem-ok';
  }
  $('campo-codigo-barras').value = '';
  $('campo-codigo-barras').focus();
}

function adicionarAoCarrinho(produto) {
  const item = carrinho.find(i => i.codigo === produto.codigo);
  const qtdNoCarrinho = item ? item.qtd : 0;
  if (qtdNoCarrinho >= produto.estoque) {
    alert('Não há mais ' + produto.nome + ' em estoque.');
    return;
  }
  if (item) item.qtd++;
  else carrinho.push({ codigo: produto.codigo, nome: produto.nome, preco: produto.preco, custo: produto.custo, qtd: 1 });
  renderCarrinho();
}

function renderGradeProdutos() {
  const busca = ($('busca-venda').value || '').toLowerCase();
  const lista = dados.produtos.filter(p =>
    p.nome.toLowerCase().includes(busca) || p.codigo.includes(busca)
  );
  $('grade-produtos').innerHTML = lista.map(p =>
    '<button class="produto-botao" onclick="adicionarAoCarrinhoPorCodigo(\'' + p.codigo + '\')">' +
    '<strong>' + p.nome + '</strong>' +
    dinheiro(p.preco) + ' • Estoque: ' + p.estoque +
    (p.estoque <= p.estoqueMinimo ? ' <span class="alerta-estoque">baixo</span>' : '') +
    '</button>'
  ).join('') || '<p>Nenhum produto encontrado.</p>';
}

// Função global porque é chamada pelo onclick do HTML.
function adicionarAoCarrinhoPorCodigo(codigo) {
  const produto = buscarProdutoPorCodigo(codigo);
  if (produto) adicionarAoCarrinho(produto);
}

function mudarQtd(codigo, delta) {
  const item = carrinho.find(i => i.codigo === codigo);
  if (!item) return;
  item.qtd += delta;
  if (item.qtd <= 0) carrinho = carrinho.filter(i => i.codigo !== codigo);
  renderCarrinho();
}

function removerDoCarrinho(codigo) {
  carrinho = carrinho.filter(i => i.codigo !== codigo);
  renderCarrinho();
}

function totalCarrinho() {
  const subtotal = carrinho.reduce((s, i) => s + i.preco * i.qtd, 0);
  const desconto = parseFloat($('input-desconto').value) || 0;
  return { subtotal, desconto, total: Math.max(0, subtotal - desconto) };
}

function renderCarrinho() {
  $('lista-carrinho').innerHTML = carrinho.map(i =>
    '<tr><td>' + i.nome + '</td><td>' + dinheiro(i.preco) + '</td>' +
    '<td><button onclick="mudarQtd(\'' + i.codigo + '\', -1)">−</button> ' + i.qtd +
    ' <button onclick="mudarQtd(\'' + i.codigo + '\', 1)">+</button></td>' +
    '<td>' + dinheiro(i.preco * i.qtd) + '</td>' +
    '<td><button onclick="removerDoCarrinho(\'' + i.codigo + '\')">x</button></td></tr>'
  ).join('') || '<tr><td colspan="5">Carrinho vazio.</td></tr>';

  const t = totalCarrinho();
  $('subtotal').textContent = dinheiro(t.subtotal);
  $('total-venda').textContent = dinheiro(t.total);

  // Troco só faz sentido no pagamento em dinheiro.
  const pagamento = $('select-pagamento').value;
  const recebido = parseFloat($('campo-recebido').value) || 0;
  $('valor-troco').textContent = pagamento === 'dinheiro'
    ? dinheiro(Math.max(0, recebido - t.total))
    : '—';
}

function finalizarVenda() {
  if (!dados.caixa.aberto) {
    alert('Abra o caixa primeiro, na aba Caixa.');
    return;
  }
  if (carrinho.length === 0) { alert('O carrinho está vazio.'); return; }
  const t = totalCarrinho();
  const pagamento = $('select-pagamento').value;
  const recebido = pagamento === 'dinheiro' ? (parseFloat($('campo-recebido').value) || 0) : t.total;
  if (pagamento === 'dinheiro' && recebido < t.total) {
    alert('Valor recebido menor que o total.');
    return;
  }

  // Baixa o estoque de cada produto vendido.
  carrinho.forEach(item => {
    const p = buscarProdutoPorCodigo(item.codigo);
    if (p) p.estoque -= item.qtd;
  });

  dados.vendas.push({
    id: novoId(),
    data: new Date().toISOString(),
    itens: carrinho.map(i => ({ ...i })),
    subtotal: t.subtotal,
    desconto: t.desconto,
    total: t.total,
    pagamento: pagamento,
    recebido: recebido,
    troco: pagamento === 'dinheiro' ? recebido - t.total : 0
  });
  salvarDados(dados);

  $('msg-venda').textContent = 'Venda finalizada! Total: ' + dinheiro(t.total) +
    (pagamento === 'dinheiro' ? ' • Troco: ' + dinheiro(recebido - t.total) : '');
  carrinho = [];
  $('input-desconto').value = '';
  $('campo-recebido').value = '';
  renderTudo();
  $('campo-codigo-barras').focus();
}

// ---------- PREÇO (consulta) ----------
function consultarPreco() {
  const busca = $('busca-preco').value.trim().toLowerCase();
  const el = $('resultado-preco');
  if (!busca) { el.innerHTML = '<p>Digite o código ou o nome do produto.</p>'; return; }

  const produto = dados.produtos.find(p =>
    p.codigo === busca || p.nome.toLowerCase().includes(busca)
  );
  if (!produto) {
    el.innerHTML = '<p class="mensagem-erro" style="text-align:center;font-size:22px">Produto não encontrado</p>';
    return;
  }
  el.innerHTML =
    '<div class="nome-produto-grande">' + produto.nome + '</div>' +
    '<div class="preco-grande">' + dinheiro(produto.preco) + '</div>' +
    '<div class="estoque-info">Código: ' + produto.codigo + ' • ' +
    (produto.estoque > 0 ? 'Em estoque: ' + produto.estoque + ' un.' : 'Esgotado') + '</div>';
}

// ---------- PRODUTOS ----------
function renderProdutos() {
  $('tabela-produtos').innerHTML = dados.produtos.map(p => {
    const margem = p.preco > 0 ? ((p.preco - p.custo) / p.preco * 100).toFixed(1) : '0';
    return '<tr><td>' + p.codigo + '</td><td>' + p.nome + '</td>' +
      '<td>' + dinheiro(p.custo) + '</td><td>' + dinheiro(p.preco) + '</td>' +
      '<td>' + margem + '%</td><td>' + p.estoque +
      (p.estoque <= p.estoqueMinimo ? ' <span class="alerta-estoque">estoque baixo</span>' : '') + '</td>' +
      '<td><button onclick="editarProduto(' + p.id + ')">Editar</button> ' +
      '<button onclick="excluirProduto(' + p.id + ')">Excluir</button></td></tr>';
  }).join('');
}

function salvarProduto() {
  const codigo = $('prod-codigo').value.trim();
  const nome = $('prod-nome').value.trim();
  const custo = parseFloat($('prod-custo').value) || 0;
  const preco = parseFloat($('prod-preco').value) || 0;
  const estoque = parseInt($('prod-estoque').value) || 0;
  const minimo = parseInt($('prod-minimo').value) || 5;
  if (!codigo || !nome || preco <= 0) {
    $('msg-produto').textContent = 'Preencha código, nome e preço.';
    return;
  }
  if (produtoEditandoId) {
    const p = dados.produtos.find(x => x.id === produtoEditandoId);
    Object.assign(p, { codigo, nome, custo, preco, estoque, estoqueMinimo: minimo });
    produtoEditandoId = null;
    $('btn-salvar-produto').textContent = 'Cadastrar produto';
    $('btn-cancelar-edicao').style.display = 'none';
  } else {
    if (dados.produtos.some(p => p.codigo === codigo)) {
      $('msg-produto').textContent = 'Já existe um produto com esse código.';
      return;
    }
    dados.produtos.push({ id: novoId(), codigo, nome, custo, preco, estoque, estoqueMinimo: minimo });
  }
  salvarDados(dados);
  ['prod-codigo', 'prod-nome', 'prod-custo', 'prod-preco', 'prod-estoque', 'prod-minimo'].forEach(id => $(id).value = '');
  $('msg-produto').textContent = 'Produto salvo!';
  renderTudo();
}

function editarProduto(id) {
  const p = dados.produtos.find(x => x.id === id);
  if (!p) return;
  produtoEditandoId = id;
  $('prod-codigo').value = p.codigo;
  $('prod-nome').value = p.nome;
  $('prod-custo').value = p.custo;
  $('prod-preco').value = p.preco;
  $('prod-estoque').value = p.estoque;
  $('prod-minimo').value = p.estoqueMinimo;
  $('btn-salvar-produto').textContent = 'Salvar alterações';
  $('btn-cancelar-edicao').style.display = '';
}

function cancelarEdicaoProduto() {
  produtoEditandoId = null;
  ['prod-codigo', 'prod-nome', 'prod-custo', 'prod-preco', 'prod-estoque', 'prod-minimo'].forEach(id => $(id).value = '');
  $('btn-salvar-produto').textContent = 'Cadastrar produto';
  $('btn-cancelar-edicao').style.display = 'none';
}

function excluirProduto(id) {
  if (!confirm('Excluir este produto?')) return;
  dados.produtos = dados.produtos.filter(p => p.id !== id);
  salvarDados(dados);
  renderTudo();
}

// ---------- CAIXA ----------
function vendasDeHoje() {
  const hoje = new Date().toDateString();
  return dados.vendas.filter(v => new Date(v.data).toDateString() === hoje);
}

function renderCaixa() {
  const c = dados.caixa;
  $('caixa-status').textContent = c.aberto
    ? 'Caixa aberto • Abertura: ' + dinheiro(c.abertura)
    : 'Caixa fechado';
  $('caixa-aberto-area').style.display = c.aberto ? 'block' : 'none';
  $('btn-abrir-caixa').style.display = c.aberto ? 'none' : '';

  const vendasHoje = vendasDeHoje();
  const totalDinheiro = vendasHoje
    .filter(v => v.pagamento === 'dinheiro')
    .reduce((s, v) => s + v.total, 0);
  const totalVendasHoje = vendasHoje.reduce((s, v) => s + v.total, 0);
  const sangrias = c.movimentos.filter(m => m.tipo === 'sangria').reduce((s, m) => s + m.valor, 0);
  const suprimentos = c.movimentos.filter(m => m.tipo === 'suprimento').reduce((s, m) => s + m.valor, 0);

  // Na gaveta só entra dinheiro. Pix e cartão vão para a conta, não para a gaveta.
  $('total-vendas-hoje').textContent = dinheiro(totalVendasHoje) + ' (' + vendasHoje.length + ' vendas)';
  $('total-gaveta').textContent = dinheiro(c.abertura + totalDinheiro - sangrias + suprimentos);
  $('lista-movimentos').innerHTML = c.movimentos.map(m =>
    '<li>' + m.tipo + ': ' + dinheiro(m.valor) + ' — ' + new Date(m.data).toLocaleString('pt-BR') + '</li>'
  ).join('') || '<li>Nenhum movimento.</li>';
}

function abrirCaixa() {
  const valor = parseFloat($('input-abertura').value) || 0;
  dados.caixa.aberto = true;
  dados.caixa.abertura = valor;
  dados.caixa.abertoEm = new Date().toISOString();
  dados.caixa.movimentos = [];
  salvarDados(dados);
  renderCaixa();
}

function movimentoCaixa(tipo) {
  const idCampo = tipo === 'sangria' ? 'input-sangria' : 'input-suprimento';
  const valor = parseFloat($(idCampo).value) || 0;
  if (valor <= 0) { alert('Digite um valor maior que zero.'); return; }
  dados.caixa.movimentos.push({ id: novoId(), tipo, valor, data: new Date().toISOString() });
  salvarDados(dados);
  $(idCampo).value = '';
  renderCaixa();
}

function fecharCaixa() {
  const contado = parseFloat($('input-fechamento').value);
  if (isNaN(contado)) { alert('Digite o valor contado na gaveta.'); return; }
  const textoEsperado = $('total-gaveta').textContent;
  // Reaproveita o cálculo do renderCaixa para comparar.
  const vendasHoje = vendasDeHoje();
  const totalDinheiro = vendasHoje.filter(v => v.pagamento === 'dinheiro').reduce((s, v) => s + v.total, 0);
  const sangrias = dados.caixa.movimentos.filter(m => m.tipo === 'sangria').reduce((s, m) => s + m.valor, 0);
  const suprimentos = dados.caixa.movimentos.filter(m => m.tipo === 'suprimento').reduce((s, m) => s + m.valor, 0);
  const esperado = dados.caixa.abertura + totalDinheiro - sangrias + suprimentos;
  const diferenca = contado - esperado;

  $('msg-caixa').textContent = diferenca === 0
    ? 'Fechou certinho, sem diferença.'
    : 'Diferença de ' + dinheiro(diferenca) + ' (esperado: ' + dinheiro(esperado) + ').';

  dados.caixa.aberto = false;
  dados.caixa.abertura = 0;
  dados.caixa.movimentos = [];
  salvarDados(dados);
  renderCaixa();
}

// ---------- RELATÓRIOS ----------
function filtrarVendasPorPeriodo() {
  const periodo = $('select-periodo').value;
  const agora = new Date();
  const dias = periodo === 'hoje' ? 1 : periodo === 'semana' ? 7 : 30;
  const inicio = new Date(agora);
  inicio.setDate(inicio.getDate() - dias + 1);
  inicio.setHours(0, 0, 0, 0);
  return dados.vendas.filter(v => new Date(v.data) >= inicio);
}

function renderRelatorios() {
  const vendas = filtrarVendasPorPeriodo();
  const total = vendas.reduce((s, v) => s + v.total, 0);
  const lucro = vendas.reduce((s, v) =>
    s + v.itens.reduce((a, i) => a + (i.preco - i.custo) * i.qtd, 0), 0);

  $('rel-total').textContent = dinheiro(total);
  $('rel-vendas').textContent = vendas.length;
  $('rel-ticket').textContent = dinheiro(vendas.length ? total / vendas.length : 0);
  $('rel-lucro').textContent = dinheiro(lucro);

  const porPagamento = {};
  vendas.forEach(v => { porPagamento[v.pagamento] = (porPagamento[v.pagamento] || 0) + v.total; });
  $('rel-pagamentos').innerHTML = Object.entries(porPagamento)
    .map(([k, v]) => '<li>' + k + ': ' + dinheiro(v) + '</li>').join('')
    || '<li>Nenhuma venda no período.</li>';

  const porProduto = {};
  vendas.forEach(v => v.itens.forEach(i => {
    porProduto[i.nome] = (porProduto[i.nome] || 0) + i.qtd;
  }));
  const ranking = Object.entries(porProduto).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $('rel-mais-vendidos').innerHTML = ranking
    .map(([nome, qtd]) => '<li>' + nome + ' — ' + qtd + ' un.</li>').join('')
    || '<li>Nenhuma venda no período.</li>';
}

// ---------- USUÁRIOS (só o dono) ----------
function renderUsuarios() {
  $('tabela-usuarios').innerHTML = dados.usuarios.map(u =>
    '<tr><td>' + u.nome + '</td><td>' + u.usuario + '</td><td>' + u.cargo + '</td>' +
    '<td>' + (u.ativo ? 'Ativo' : 'Desativado') + '</td><td>' +
    '<button onclick="trocarAtivoUsuario(' + u.id + ')">' + (u.ativo ? 'Desativar' : 'Ativar') + '</button> ' +
    '<button onclick="resetarSenhaUsuario(' + u.id + ')">Redefinir senha</button></td></tr>'
  ).join('');
}

function adicionarUsuario() {
  const r = cadastrarUsuario(
    $('user-nome').value.trim(),
    $('user-usuario').value.trim(),
    $('user-senha').value,
    $('user-cargo').value
  );
  $('msg-usuario').textContent = r.ok ? 'Usuário cadastrado!' : r.erro;
  if (r.ok) {
    $('user-nome').value = ''; $('user-usuario').value = ''; $('user-senha').value = '';
    renderUsuarios();
  }
}

function trocarAtivoUsuario(id) {
  desativarUsuario(id);
  renderUsuarios();
}

function resetarSenhaUsuario(id) {
  const nova = prompt('Digite a nova senha (mínimo 4 caracteres):');
  if (!nova) return;
  const r = redefinirSenha(id, nova);
  alert(r.ok ? 'Senha redefinida!' : r.erro);
}
