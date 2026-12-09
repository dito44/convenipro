// ConveniPro — js/store.js
// Aqui fica o "banco de dados" da versão de estudo.
// Na versão de teste, os dados ficam salvos no navegador,
// usando o localStorage. Quando fechar e abrir de novo,
// os dados continuam lá (no mesmo navegador).
// Na versão final, isso será trocado por um banco de dados
// de verdade no servidor (na hospedagem).

const CHAVE_DADOS = 'convenipro_v1';
const CHAVE_SESSAO = 'convenipro_sessao';
const CHAVE_SESSAO_ADMIN = 'convenipro_sessao_admin';

// 10 produtos de exemplo de uma conveniência.
// Código = código de barras (no exemplo, códigos curtos 101 a 110).
const PRODUTOS_EXEMPLO = [
  { id: 1,  codigo: '101', nome: 'Coca-Cola Lata 350ml',      custo: 3.20, preco: 5.00, estoque: 24, estoqueMinimo: 5 },
  { id: 2,  codigo: '102', nome: 'Água Mineral 500ml',        custo: 1.20, preco: 2.50, estoque: 48, estoqueMinimo: 5 },
  { id: 3,  codigo: '103', nome: 'Salgadinho Queijo 150g',    custo: 2.80, preco: 4.50, estoque: 18, estoqueMinimo: 5 },
  { id: 4,  codigo: '104', nome: 'Chocolate Barra 90g',       custo: 3.50, preco: 6.00, estoque: 12, estoqueMinimo: 5 },
  { id: 5,  codigo: '105', nome: 'Café Pronto 200ml',         custo: 2.10, preco: 4.00, estoque: 20, estoqueMinimo: 5 },
  { id: 6,  codigo: '106', nome: 'Pão de Queijo (un)',        custo: 1.80, preco: 3.50, estoque: 30, estoqueMinimo: 5 },
  { id: 7,  codigo: '107', nome: 'Suco Laranja 1L',           custo: 4.60, preco: 7.50, estoque: 15, estoqueMinimo: 5 },
  { id: 8,  codigo: '108', nome: 'Biscoito Chocolate 140g',   custo: 2.00, preco: 3.80, estoque: 22, estoqueMinimo: 5 },
  { id: 9,  codigo: '109', nome: 'Energético Lata 473ml',     custo: 5.50, preco: 9.00, estoque: 10, estoqueMinimo: 5 },
  { id: 10, codigo: '110', nome: 'Sorvete Palito',            custo: 1.50, preco: 3.00, estoque: 25, estoqueMinimo: 5 },
];

// Cria os dados iniciais, na primeira vez que abrir.
function criarDadosIniciais() {
  return {
    loja: null, // { nome, bloqueada: false, ultimoAcesso: null } — criado na configuração inicial
    // Conta do administrador (o Expedito, dono do sistema).
    // É SEPARADA da loja: o login da loja NÃO abre o painel,
    // e o login do administrador NÃO abre o PDV da loja.
    // Na versão de estudo só existe 1 loja neste navegador,
    // por isso o painel mostra essa loja como "loja conectada".
    // Na versão final, com servidor, aqui ficariam todas as lojas.
    admin: null, // { nome, usuario, senhaHash }
    // Quem está conectado agora na loja (usuário, nome, cargo, conectadoEm).
    // Quando o administrador desconecta alguém, o nome sai desta lista.
    sessoesAtivas: [],
    usuarios: [], // { id, nome, usuario, senhaHash, cargo: 'dono' | 'operador', ativo: true }
    produtos: PRODUTOS_EXEMPLO,
    vendas: [], // { id, data, itens, subtotal, desconto, total, pagamento, recebido, troco }
    caixa: {
      aberto: false,
      abertura: 0,
      abertoEm: null,
      movimentos: [] // { id, tipo: 'sangria' | 'suprimento', valor, data, obs }
    }
  };
}

// Lê os dados salvos. Se não existir nada, cria os iniciais.
// Se os dados forem da versão antiga (sem admin / sem
// sessoesAtivas / sem bloqueada), completa os campos novos
// para não quebrar quem já tinha loja cadastrada.
function carregarDados() {
  const salvo = localStorage.getItem(CHAVE_DADOS);
  if (salvo) {
    const dados = JSON.parse(salvo);
    if (!('admin' in dados)) dados.admin = null;
    if (!Array.isArray(dados.sessoesAtivas)) dados.sessoesAtivas = [];
    if (dados.loja && !('bloqueada' in dados.loja)) dados.loja.bloqueada = false;
    if (dados.loja && !('ultimoAcesso' in dados.loja)) dados.loja.ultimoAcesso = null;
    return dados;
  }
  const dados = criarDadosIniciais();
  salvarDados(dados);
  return dados;
}

// Salva os dados no navegador.
function salvarDados(dados) {
  localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados));
}

// Sessão: quem está logado agora.
function salvarSessao(sessao) {
  if (sessao) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
  else localStorage.removeItem(CHAVE_SESSAO);
}

function carregarSessao() {
  const salvo = localStorage.getItem(CHAVE_SESSAO);
  return salvo ? JSON.parse(salvo) : null;
}

// Sessão do administrador: separada da sessão da loja.
// Por isso dá para estar logado no painel sem estar logado na loja.
function salvarSessaoAdmin(sessao) {
  if (sessao) localStorage.setItem(CHAVE_SESSAO_ADMIN, JSON.stringify(sessao));
  else localStorage.removeItem(CHAVE_SESSAO_ADMIN);
}

function carregarSessaoAdmin() {
  const salvo = localStorage.getItem(CHAVE_SESSAO_ADMIN);
  return salvo ? JSON.parse(salvo) : null;
}

// Marca um usuário da loja como "conectado agora" e
// registra o último acesso da loja.
function registrarSessaoAtiva(sessao) {
  const dados = carregarDados();
  dados.sessoesAtivas = dados.sessoesAtivas.filter(s => s.usuario !== sessao.usuario);
  dados.sessoesAtivas.push({ usuario: sessao.usuario, nome: sessao.nome, cargo: sessao.cargo, conectadoEm: new Date().toISOString() });
  if (dados.loja) dados.loja.ultimoAcesso = new Date().toISOString();
  salvarDados(dados);
}

// Tira um usuário da lista de "conectado agora".
function removerSessaoAtiva(usuario) {
  const dados = carregarDados();
  dados.sessoesAtivas = dados.sessoesAtivas.filter(s => s.usuario !== usuario);
  salvarDados(dados);
}

// Formata valor em reais: 5 -> "R$ 5,00"
function formatarReais(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Gera um id simples e único (data + número aleatório).
function novoId() {
  return Date.now() + Math.floor(Math.random() * 1000);
}
