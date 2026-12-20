/* =====================================================================
   JOÃO · PERGUNTAS DE TREINO
   Cada linha é uma pergunta de cliente e o que o João deve entender:
     tema: 'frete'        → precisa responder com o tema "frete" (ver joao-base.js)
     anuncio: 20          → precisa mostrar o anúncio 20 entre os encontrados
     tema: 'naosei'       → assunto fora do marketplace: deve mandar para o WhatsApp
   Rotina: toda pergunta real que o João errar entra aqui, com a resposta certa.
   Abra o site em #s-treino para rodar todas e ver a nota.
   ===================================================================== */
window.JOAO_TESTES = [
  // Saudação, cortesia
  { p: 'oi', tema: 'saudacao' },
  { p: 'Bom dia João', tema: 'saudacao' },
  { p: 'boa tarde, tudo bem?', tema: 'saudacao' },
  { p: 'e ai', tema: 'saudacao' },
  { p: 'obrigadão', tema: 'agradecimento' },
  { p: 'valeu pela ajuda', tema: 'agradecimento' },
  { p: 'tchau', tema: 'despedida' },
  { p: 'o que vc sabe fazer?', tema: 'ajuda' },
  { p: 'quem são vocês?', tema: 'sobre' },
  { p: 'que empresa é essa', tema: 'sobre' },

  // Comprar e preço
  { p: 'como faço pra comprar?', tema: 'comprar' },
  { p: 'como compro aqui', tema: 'comprar' },
  { p: 'quero fechar um pedido', tema: 'comprar' },
  { p: 'como uso o carrinho?', tema: 'comprar' },
  { p: 'por que tá sob consulta?', tema: 'preco' },
  { p: 'qual o preço?', tema: 'preco' },
  { p: 'qnt custa a silagem de milho', anuncio: 20 },
  { p: 'quanto ta o feno', anuncio: 23 },
  { p: 'preço do touro boran', anuncio: 1 },
  { p: 'valor do semen boran', anuncio: 25 },
  { p: 'quanto custa o trator', anuncio: 28 },
  { p: 'tem desconto à vista?', tema: 'desconto' },
  { p: 'da pra negociar o valor?', tema: 'desconto' },

  // Produtos (busca)
  { p: 'tem silagem?', anuncio: 20 },
  { p: 'tem silagen?', anuncio: 20 },
  { p: 'vcs vendem palma?', anuncio: 22 },
  { p: 'preciso de feno pro gado', anuncio: 23 },
  { p: 'boa noite, vcs tem feno de tifton?', anuncio: 23 },
  { p: 'meu boi ta magro, o que dou de comer na seca', tema: 'seca' },
  { p: 'tem bezerro nelore', anuncio: 5 },
  { p: 'procuro novilhas gir leiteiro', anuncio: 14 },
  { p: 'quero touro guzera', anuncio: 11 },
  { p: 'tem vaca sindi?', anuncio: 10 },
  { p: 'lote de boi gordo', anuncio: 7 },
  { p: 'garrotes nelore', anuncio: 6 },
  { p: 'matriz prenha', anuncio: 4 },
  { p: 'arame farpado', anuncio: 26 },
  { p: 'semente de capim buffel', anuncio: 27 },
  { p: 'silagem de sorgo', anuncio: 21 },
  { p: 'tem trator a venda', anuncio: 28 },
  { p: 'preciso de alguem pra fazer ensilagem', anuncio: 29 },
  { p: 'feno em rolo', anuncio: 24 },
  { p: 'reprodutor nelore po', anuncio: 2 },

  // Frete e prazo
  { p: 'quanto custa o frete?', tema: 'frete' },
  { p: 'vcs entregam na minha fazenda?', tema: 'frete' },
  { p: 'como o gado chega até mim', tema: 'frete' },
  { p: 'tem entrega pra sobral?', tema: 'frete' },
  { p: 'valor do transporte de carreta', tema: 'frete' },
  { p: 'valor do frete pra quixeramobim', tema: 'frete' },
  { p: 'quanto tempo demora pra chegar', tema: 'prazo' },
  { p: 'em quantos dias entregam', tema: 'prazo' },

  // Pagamento
  { p: 'quais as formas de pagamento', tema: 'pagamento' },
  { p: 'aceita cartão?', tema: 'pagamento' },
  { p: 'da pra parcelar', tema: 'pagamento' },
  { p: 'posso pagar no pix', tema: 'pagamento' },
  { p: 'vocês aceitam bitcoin?', tema: 'pagamento' },
  { p: 'tem financiamento?', tema: 'pagamento' },
  { p: 'posso pagar metade agora e metade na entrega?', tema: 'pagamento' },

  // Vender, cadastro, taxa
  { p: 'quero vender meu gado', tema: 'vender' },
  { p: 'quero vende minha silagem', tema: 'vender' },
  { p: 'como anuncio aqui?', tema: 'vender' },
  { p: 'como viro vendedor', tema: 'vender' },
  { p: 'vcs compram gado?', tema: 'vender' },
  { p: 'tem novilha pra vender?', anuncio: 8 },
  { p: 'tem taxa pra anunciar?', tema: 'taxa' },
  { p: 'quanto vcs cobram de comissão', tema: 'taxa' },
  { p: 'como faço o cadastro', tema: 'cadastro' },
  { p: 'onde me cadastro', tema: 'cadastro' },

  // Raça, genética, documentos
  { p: 'o que é boran?', tema: 'boran' },
  { p: 'me fala do burão', tema: 'boran' },
  { p: 'boram é bom pra seca?', tema: 'boran' },
  { p: 'quais raças vocês tem', tema: 'racas' },
  { p: 'tem gado de leite?', tema: 'racas' },
  { p: 'vcs trabalham com inseminação?', tema: 'genetica' },
  { p: 'fazem FIV?', tema: 'genetica' },
  { p: 'os animais vem com GTA?', tema: 'documentos' },
  { p: 'são vacinados?', tema: 'documentos' },
  { p: 'emite nota fiscal?', tema: 'documentos' },
  { p: 'posso ver os animais pessoalmente?', tema: 'visita' },
  { p: 'quanto pesa o touro nelore', tema: 'detalhes' },
  { p: 'qual a idade do touro boran', tema: 'detalhes' },

  // Pós-venda, confiança
  { p: 'tem garantia?', tema: 'garantia' },
  { p: 'e se o animal chegar doente?', tema: 'garantia' },
  { p: 'quero fazer uma reclamação', tema: 'garantia' },
  { p: 'o site é confiável?', tema: 'seguranca' },
  { p: 'como sei que não é golpe', tema: 'seguranca' },
  { p: 'esses anúncios são reais?', tema: 'demonstrativo' },
  { p: 'qual o pedido mínimo?', tema: 'pedido_minimo' },

  // Mercado, conteúdo
  { p: 'qual a cotação da arroba', tema: 'cotacao' },
  { p: 'quanto ta o boi gordo hoje', tema: 'cotacao' },
  { p: 'cotaçao do bezerro', tema: 'cotacao' },
  { p: 'tem noticias do mercado?', tema: 'noticias' },
  { p: 'tem leilão ao vivo?', tema: 'aovivo' },
  { p: 'onde assisto o canal rural', tema: 'aovivo' },

  // Atendimento, site
  { p: 'quero falar com um atendente', tema: 'contato' },
  { p: 'qual o zap de vcs', tema: 'contato' },
  { p: 'qual o horário de atendimento', tema: 'horario' },
  { p: 'atendem sábado?', tema: 'horario' },
  { p: 'onde fica a central?', tema: 'localizacao' },
  { p: 'atendem no piauí?', tema: 'localizacao' },
  { p: 'tem aplicativo?', tema: 'app' },
  { p: 'tem na play store', tema: 'app' },
  { p: 'esqueci minha senha', tema: 'login' },
  { p: 'tem manual?', tema: 'manual' },
  { p: 'o que fazem com meus dados', tema: 'lgpd' },

  // Produto que não temos: avisa, mostra parecidos e oferece a Central procurar
  { p: 'tem cabra?', tema: 'falta' },
  { p: 'vcs vendem ovelha dorper', tema: 'falta' },
  { p: 'quero comprar um cavalo', tema: 'falta' },
  { p: 'tem novilha girolando?', tema: 'falta' },
  { p: 'quanto custa o sal mineral', tema: 'falta' },
  { p: 'tem vacina de aftosa', tema: 'falta' },
  { p: 'preciso de uma ensiladeira', tema: 'falta' },
  { p: 'tem maquinario New Holland?', tema: 'falta' },
  { p: 'vcs tem trator john deere', tema: 'falta' },
  { p: 'tem maquinário?', tema: 'maquinas' },
  { p: 'bom dia, tem galinha caipira?', tema: 'falta' },
  { p: 'quero vender minhas cabras', tema: 'vender' },
  { p: 'quanto custa o frete de 20 bois', tema: 'frete' },

  // Fora do assunto: deve mandar para o WhatsApp
  { p: 'qual a previsão do tempo amanhã', tema: 'naosei' },
  { p: 'quem ganhou o jogo ontem', tema: 'naosei' },
  { p: 'me conta uma piada', tema: 'naosei' }
];
