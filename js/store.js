// ConveniPro — js/store.js
// Aqui fica o "banco de dados" da versão de estudo.
// Na versão de teste, os dados ficam salvos no navegador,
// usando o localStorage. Quando fechar e abrir de novo,
// os dados continuam lá (no mesmo navegador).
// Na versão final, isso será trocado por um banco de dados
// de verdade no servidor (na hospedagem).

const CHAVE_DADOS = 'convenipro_v1';
const CHAVE_SESSAO = 'convenipro_sessao';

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
    loja: null, // { nome: 'Minha Conveniência' } — criado na configuração inicial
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
function carregarDados() {
  const salvo = localStorage.getItem(CHAVE_DADOS);
  if (salvo) return JSON.parse(salvo);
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

// Formata valor em reais: 5 -> "R$ 5,00"
function formatarReais(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Gera um id simples e único (data + número aleatório).
function novoId() {
  return Date.now() + Math.floor(Math.random() * 1000);
}
