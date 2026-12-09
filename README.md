# ConveniPro

Sistema de vendas para conveniência, feito para vender para outras conveniências.

Com ele, uma conveniência consegue vender no balcão, controlar produtos e estoque, abrir e fechar o caixa e ver relatórios de vendas.

## O que o sistema tem

- **Vender (PDV):** busca por nome ou código, campo grande de código de barras, carrinho, desconto, pagamento em dinheiro, Pix e cartão, com troco automático.
- **Preço:** máquina de consultar preço por código ou nome, com o preço bem grande na tela.
- **Produtos:** cadastro com preço de custo, preço de venda, margem, estoque e alerta de estoque baixo.
- **Caixa:** abrir e fechar o caixa, sangria, suprimento e resumo do dia.
- **Relatórios:** hoje, últimos 7 dias e últimos 30 dias, com total vendido, ticket médio, lucro estimado, formas de pagamento e produtos mais vendidos.
- **Login:** configuração inicial da loja e do dono, depois login com usuário e senha. O dono tem acesso total e o operador só vê Vender, Preço e Caixa. Tem aba Usuários para cadastrar a equipe.

## Como abrir / rodar

Não precisa instalar nada.

1. Baixe ou copie esta pasta para o seu computador.
2. Abra o arquivo `index.html` no navegador (Chrome, Edge ou Firefox).
3. Na primeira vez, vai aparecer a tela de configuração inicial. Crie o nome da loja, seu nome, um usuário e uma senha. Esse usuário é o dono.
4. Depois disso, é só entrar com usuário e senha.

## Onde os dados ficam salvos?

Nesta versão de estudo, os dados ficam salvos no navegador, no `localStorage`. Produtos, vendas, caixa e usuários ficam guardados no mesmo navegador e no mesmo computador.

Isso quer dizer:
- Se abrir em outro navegador ou outro computador, os dados não vão junto.
- Se limpar os dados do navegador, os dados do sistema somem.

É assim de propósito, para aprender sem precisar de servidor. Na versão final, os dados vão para um banco de dados de verdade na hospedagem.

O sistema já vem com **10 produtos de exemplo** de conveniência cadastrados (Coca-Cola, água, salgadinho, chocolate, café, pão de queijo, suco, biscoito, energético e sorvete). Você pode editar ou excluir eles na aba Produtos.

## Estrutura de pastas

```
convenipro-code/
├── index.html          # A página principal, com todas as telas e abas
├── css/
│   └── style.css       # O visual do sistema: tema verde, botões, tabelas, preço grande
├── js/
│   ├── store.js        # Os dados: produtos de exemplo, salvar e ler do localStorage
│   ├── auth.js         # O login: configurar a loja, entrar, cadastrar usuários
│   └── app.js          # A lógica das telas: vender, preço, produtos, caixa, relatórios
└── README.md           # Este arquivo
```

### O que cada arquivo faz

- **index.html:** é a estrutura da página. Tem a tela de configuração inicial, a tela de login e o sistema com as abas Vender, Preço, Produtos, Caixa, Relatórios e Usuários.
- **css/style.css:** é o visual. Cores, tamanho das letras, botões e o preço grande da consulta. O tema é verde.
- **js/store.js:** é onde os dados moram. Ele cria os 10 produtos de exemplo, salva tudo no `localStorage` e tem funções para formatar valores em reais.
- **js/auth.js:** é o sistema de login. Ele cria a loja e o dono no primeiro acesso, verifica usuário e senha depois, e deixa o dono cadastrar outros usuários. A senha não fica salva em texto: fica guardada como um hash simples, só para aprender. Na versão final, a senha deve ser guardada com um método forte no servidor.
- **js/app.js:** é o coração do sistema. Ele liga os botões, mostra as abas, monta o carrinho, calcula troco e lucro, baixa o estoque quando vende e monta os relatórios.

## Como funciona o login

1. **Primeiro acesso:** não existe loja nem usuário. A tela de configuração inicial pede o nome da loja, o nome do dono, um usuário e uma senha. Isso cria a loja e o dono.
2. **Depois:** a tela de login pede usuário e senha.
3. **Dono:** vê todas as abas e pode cadastrar usuários na aba Usuários.
4. **Operador:** só vê Vender, Preço e Caixa. Não consegue cadastrar produto nem ver relatórios.
5. **Sair:** o botão Sair fica no topo, ao lado do nome de quem está logado.

Não há usuário nem senha fixos no código. O dono é criado por você no primeiro acesso.

## Como funciona o leitor de código de barras

O leitor de código de barras funciona como se fosse um teclado.

1. Ligue o leitor no computador por USB ou Bluetooth.
2. Na aba Vender, clique no campo grande **“Código de barras — passe o leitor”**.
3. Passe o leitor no código de barras do produto. Ele vai bipar, o código aparece no campo e o produto entra no carrinho sozinho.
4. O campo limpa e já fica pronto para o próximo bip.

Isso só funciona se o produto já estiver cadastrado com o código de barras certo na aba Produtos. Se o código não existir, aparece “Código não encontrado”.

A aba Preço funciona do mesmo jeito para consultar: digite o código ou o nome, ou bipe o produto, e o preço aparece bem grande.

## Próximos passos

Para virar um sistema de verdade, para vender para outras conveniências, falta:

1. **Banco de dados de verdade** no servidor, para os dados não ficarem só no navegador e cada loja ver só os dados dela.
2. **Hospedagem** (por exemplo, na Hostinger) e o domínio `convenipro.com.br`, para o sistema ficar no ar 24 horas.
3. **Senha forte no servidor**, com criptografia de verdade, no lugar do hash simples desta versão de estudo.

## Para aprender

Uma boa ordem para estudar o código é:

1. Abra o `index.html` e veja como as abas são montadas.
2. Leia o `css/style.css` e mude uma cor para ver o que acontece.
3. Leia o `js/store.js` e veja como os produtos de exemplo são criados.
4. Leia o `js/auth.js` e entenda como o login verifica a senha.
5. Leia o `js/app.js` por partes: primeiro a função de vender, depois a de consultar preço, depois caixa e relatórios.
