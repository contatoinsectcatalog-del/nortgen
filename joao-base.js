/* =====================================================================
   JOÃO · BASE DE CONHECIMENTO  (é aqui que o João é "treinado")
   ---------------------------------------------------------------------
   Cada tema tem:
     id        nome curto (usado nos testes)
     palavras  palavras ou expressões que indicam o assunto (sem acento, minúsculas)
     exemplos  perguntas do jeito que o cliente fala (quanto mais, melhor)
     resposta  o que o João responde (pode usar <b>negrito</b> e os códigos abaixo)
     anuncios  true = também mostra anúncios do produto citado na pergunta
   Códigos na resposta:
     {WA}            botão "Falar com a Central" no WhatsApp
     {COTACOES}      lista das cotações do site
     {NOTICIAS}      3 últimas notícias de preços
     {LINK:#s-vitrine|Vitrine}   link para uma aba do site
   REGRA DE OURO: só ensinar o que é verdade. Se a Central ainda não definiu
   (horário, garantia, prazo...), a resposta manda para o WhatsApp.
   Depois de editar: abrir o site em #s-treino e conferir se os testes passam.
   ===================================================================== */
window.JOAO_BASE = {
  versao: '2026-12-19 · v2',
  saudacao: 'Opa, tudo bem? Sou o João, assistente da Nortgen 🤠 Posso ajudar com anúncios, preços, frete, pagamento, cadastro, cotações e notícias. O que você procura?',
  naoSei: 'Não possuo essa informação, vou te direcionar para um dos nossos consultores!',
  sugestoes: ['Como comprar?', 'Quanto custa o frete?', 'Tem silagem?', 'Cotação da arroba', 'Quero vender', 'Falar com atendente'],
  /* PRODUTOS QUE AINDA NÃO TEMOS ANUNCIADOS
     Quando o cliente pede um destes, o João: diz que no momento não temos, mostra parecidos (ids em "parecidos")
     e oferece "Pedir para a Central procurar". Quando o produto passar a ter anúncio, APAGUE a linha daqui.
     nome = como o João fala ("cabras" → "No momento não temos cabras anunciadas"); genero: 'a' (feminino) ou 'o'. */
  faltaTexto: 'Quer que a Central procure para você? Ela tem contato com criadores e fornecedores da região.',
  produtos: [
    { nome: 'cabras e bodes', g: 'o', palavras: ['cabra', 'cabras', 'bode', 'bodes', 'caprino', 'caprinos', 'cabrito', 'cabritos', 'boer', 'anglo nubiano', 'saanen'], parecidos: [] },
    { nome: 'ovelhas e carneiros', g: 'o', palavras: ['ovelha', 'ovelhas', 'carneiro', 'carneiros', 'ovino', 'ovinos', 'borrego', 'borregos', 'dorper', 'santa ines', 'morada nova'], parecidos: [] },
    { nome: 'cavalos e muares', g: 'o', palavras: ['cavalo', 'cavalos', 'egua', 'eguas', 'potro', 'potra', 'equino', 'equinos', 'mula', 'burro', 'jumento', 'jegue', 'quarto de milha', 'mangalarga'], parecidos: [] },
    { nome: 'aves', g: 'a', palavras: ['galinha', 'galinhas', 'frango', 'frangos', 'pintinho', 'pintinhos', 'galinha caipira', 'codorna', 'pato', 'peru', 'ovos'], parecidos: [] },
    { nome: 'suínos', g: 'o', palavras: ['porco', 'porcos', 'suino', 'suinos', 'leitao', 'leitoes', 'porca', 'cachaco'], parecidos: [] },
    { nome: 'búfalos', g: 'o', palavras: ['bufalo', 'bufalos', 'bufala', 'bufalas'], parecidos: [] },
    { nome: 'gado Girolando ou Holandês', g: 'o', palavras: ['girolando', 'holandes', 'holandesa', 'jersey', 'pardo suico'], parecidos: [14, 13, 10] },
    { nome: 'gado Angus, Brahman, Senepol ou Tabapuã', g: 'o', palavras: ['angus', 'brahman', 'senepol', 'tabapua', 'simental', 'hereford', 'canchim', 'brangus', 'indubrasil', 'caracu'], parecidos: [1, 2, 11] },
    { nome: 'ração e sal mineral', g: 'a', palavras: ['racao', 'sal mineral', 'mineral', 'suplemento', 'proteinado', 'nucleo', 'farelo', 'torta de algodao', 'ureia', 'concentrado'], parecidos: [20, 22, 23] },
    { nome: 'vacinas e medicamentos', g: 'a', palavras: ['vacina', 'vacinas', 'vermifugo', 'medicamento', 'remedio', 'antibiotico', 'carrapaticida', 'ivermectina', 'mata bicheira'], parecidos: [] },
    { nome: 'adubos e fertilizantes', g: 'o', palavras: ['adubo', 'adubos', 'fertilizante', 'fertilizantes', 'calcario', 'esterco', 'npk'], parecidos: [27] },
    { nome: 'sementes de milho, sorgo e outras culturas', g: 'a', palavras: ['semente de milho', 'semente de sorgo', 'semente de feijao', 'semente de palma', 'muda de palma', 'mudas', 'semente de capim mombaca', 'mombaca', 'brachiaria', 'braquiaria', 'tifton muda'], parecidos: [27, 22] },
    { nome: 'equipamentos de curral e cocho', g: 'o', palavras: ['bebedouro', 'cocho', 'balanca', 'tronco de contencao', 'brete', 'porteira', 'cerca eletrica', 'eletrificador', 'mourao', 'moura', 'caixa d agua'], parecidos: [26] },
    { nome: 'máquinas {termo}', g: 'a', palavras: ['new holland', 'john deere', 'valtra', 'case ih', 'jacto', 'stara', 'baldan', 'tatu marchesan', 'kuhn', 'jumil', 'yanmar', 'agrale', 'mahindra', 'landini', 'ls tractor', 'kubota', 'jf maquinas', 'nogueira', 'casale', 'vence tudo', 'ford', 'caterpillar', 'komatsu'], parecidos: [28, 29] },
    { nome: 'outras máquinas e veículos', g: 'a', palavras: ['colheitadeira', 'plantadeira', 'ensiladeira', 'forrageira', 'picadeira', 'triturador', 'pulverizador', 'grade aradora', 'arado', 'carreta agricola', 'caminhonete', 'ordenhadeira', 'resfriador de leite', 'drone', 'irrigacao', 'pivo', 'motobomba', 'gerador', 'placa solar'], parecidos: [28, 29] },
    { nome: 'terras e fazendas', g: 'a', palavras: ['terra', 'terreno', 'fazenda a venda', 'sitio', 'chacara', 'hectare', 'hectares', 'arrendamento', 'arrendar', 'aluguel de pasto', 'alugar pasto'], parecidos: [] },
    { nome: 'serviços de veterinário e inseminação', g: 'o', palavras: ['veterinario', 'veterinaria', 'inseminador', 'zootecnista', 'agronomo', 'consultoria', 'assistencia tecnica', 'castracao', 'exame andrologico', 'ultrassom'], parecidos: [29, 30] },
    { nome: 'leite, queijo e mel', g: 'o', palavras: ['comprar leite', 'litro de leite', 'queijo', 'manteiga', 'requeijao', 'mel', 'carne', 'carne de sol'], parecidos: [] }
  ],
  temas: [
    { id: 'saudacao',
      palavras: ['oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'e ai', 'opa', 'salve', 'eae', 'oii', 'alo', 'tudo bem'],
      fraco: true,
      exemplos: ['oi', 'ola tudo bem', 'bom dia joao', 'boa tarde', 'opa', 'e ai joao'],
      resposta: 'Opa, tudo bem? Sou o João, da Nortgen. Posso ajudar com anúncios, preços, frete, pagamento, cadastro, cotações e notícias. O que você procura?' },

    { id: 'agradecimento',
      palavras: ['obrigado', 'obrigada', 'obrigadao', 'valeu', 'brigado', 'grato', 'agradeco', 'show', 'top', 'beleza', 'blz', 'massa'],
      fraco: true,
      exemplos: ['obrigado', 'valeu joao', 'muito obrigado pela ajuda', 'show de bola'],
      resposta: 'Por nada! Precisando, é só chamar. 🤠' },

    { id: 'despedida',
      palavras: ['tchau', 'ate mais', 'ate logo', 'falou', 'flw', 'ate breve'],
      fraco: true,
      exemplos: ['tchau', 'ate mais', 'falou joao'],
      resposta: 'Até mais! Qualquer coisa estou por aqui, e a Central atende no WhatsApp (34) 9 9797-4485.' },

    { id: 'ajuda',
      palavras: ['o que voce faz', 'pode me ajudar', 'me ajuda', 'duvida', 'como funciona', 'como usar'],
      exemplos: ['o que voce sabe fazer', 'como funciona o site', 'me ajuda', 'tenho uma duvida'],
      resposta: 'Claro! Eu respondo sobre:<br>• <b>comprar</b> e <b>preços</b> dos anúncios<br>• <b>frete</b> e <b>pagamento</b><br>• <b>vender</b> e <b>pré-cadastro</b><br>• raça <b>Boran</b>, GTA e documentos<br>• <b>cotações</b>, <b>notícias</b> e <b>Ao vivo</b><br>Também procuro anúncios: é só dizer o produto (ex.: "tem feno?").' },

    { id: 'sobre',
      palavras: ['nortgen', 'quem sao', 'quem e voces', 'o que e isso', 'marketplace', 'empresa', 'northeast genetics', 'central genetica'],
      exemplos: ['quem sao voces', 'o que e a nortgen', 'que empresa e essa', 'o que e esse site'],
      resposta: 'A Nortgen (Northeast Genetics) é a Central Genética de Doadoras, em Quixadá (CE). O marketplace junta a <b>genética Boran da Central</b> com anúncios de <b>vendedores validados</b>: animais, silagem, palma, feno, insumos, máquinas e serviços rurais. {LINK:#s-como|Como funciona}' },

    { id: 'comprar',
      palavras: ['comprar', 'compro', 'compra', 'adquirir', 'fechar negocio', 'fechar', 'pedido', 'encomendar', 'como faco pra comprar', 'quero comprar', 'carrinho', 'finalizar', 'finalizar pedido', 'meu pedido'],
      exemplos: ['como faco para comprar', 'quero comprar um touro', 'como compro aqui', 'como fecho um pedido', 'da pra comprar pelo site'],
      resposta: 'Para comprar:<br>1. Abra o anúncio na {LINK:#s-vitrine|Vitrine}, escolha a quantidade e toque em <b>Adicionar ao carrinho</b>.<br>2. No {LINK:#s-carrinho|Carrinho} (no topo do site), escolha receber na fazenda ou retirar, e veja o frete.<br>3. Informe seus dados e a forma de pagamento e toque em <b>Finalizar pedido</b>.<br>4. Envie o pedido para a Central no WhatsApp: ela confirma estoque, frete e pagamento.<br>Nada é cobrado antes dessa confirmação. Se preferir, negocie direto pelo botão do WhatsApp no anúncio.',
      anuncios: true },

    { id: 'preco',
      palavras: ['preco', 'precos', 'valor', 'quanto custa', 'quanto e', 'quanto ta', 'quanto sai', 'quanto fica', 'custa', 'sob consulta', 'tabela', 'caro', 'barato'],
      exemplos: ['quanto custa', 'qual o preco', 'qual o valor do boi', 'por que esta sob consulta', 'quanto ta a silagem'],
      resposta: 'Na vitrine aparece "Sob consulta"; o <b>preço fica dentro do anúncio</b>. Me diga o produto (ex.: "preço da silagem", "touro Boran") que eu mostro os valores, ou veja a {LINK:#s-vitrine|Vitrine}.',
      anuncios: true },

    { id: 'desconto',
      palavras: ['desconto', 'negociar', 'negocia', 'abaixa', 'abaixar', 'baixar o preco', 'faz por menos', 'melhor preco', 'chorar', 'pechinchar', 'a vista', 'negociar o valor', 'negociar o preco'],
      exemplos: ['tem desconto', 'da pra negociar o preco', 'faz por menos', 'desconto a vista'],
      resposta: 'Preço final e desconto são combinados direto com a Central, pelo WhatsApp. Diga qual anúncio e a quantidade que fica mais fácil: {WA}' },

    { id: 'frete',
      palavras: ['frete', 'entrega', 'entregam', 'entregar', 'transporte', 'transportar', 'carreta', 'caminhao', 'prancha', 'boiadeira', 'levar ate', 'trazer', 'mandar pra', 'envio', 'enviam', 'chega ate', 'quanto custa o frete', 'valor do frete', 'preco do frete', 'custo do frete'],
      exemplos: ['quanto custa o frete', 'voces entregam na minha fazenda', 'como o gado chega ate mim', 'tem entrega', 'qual o valor do transporte'],
      resposta: 'O frete é estimado pela distância, um por vendedor:<br>• <b>Carreta boiadeira</b> (animais): R$ 10/km, mínimo R$ 450 (local R$ 250)<br>• <b>Caminhão de carga</b> (silagem, feno, insumos): R$ 5/km, mínimo R$ 180 (local R$ 120)<br>• <b>Prancha</b> (máquinas): R$ 12/km, mínimo R$ 600 (local R$ 300)<br>• <b>Retirada</b> no vendedor: grátis<br>São valores de referência: a Central confirma o frete final com a transportadora.' },

    { id: 'prazo',
      palavras: ['prazo', 'quando chega', 'demora', 'quantos dias', 'tempo de entrega', 'rapido', 'urgente', 'pra quando'],
      exemplos: ['quanto tempo demora a entrega', 'quando chega', 'em quantos dias entregam', 'preciso com urgencia'],
      resposta: 'O prazo depende da distância e da agenda da transportadora, e a Central confirma junto com o frete. Se for urgente, avise no WhatsApp: {WA}' },

    { id: 'pagamento',
      palavras: ['pagamento', 'pagar', 'pago', 'pix', 'boleto', 'parcela', 'parcelar', 'parcelado', 'cartao', 'credito', 'debito', 'dinheiro', 'financiamento', 'financiar', 'forma de pagamento', 'aceita', 'aceitam', 'bitcoin', 'cheque', 'metade', 'na entrega', 'entrada', 'sinal', 'pagar na entrega', 'a prazo'],
      exemplos: ['quais as formas de pagamento', 'aceita cartao', 'da pra parcelar', 'posso pagar no pix', 'aceitam boleto'],
      resposta: 'Formas de pagamento:<br>• <b>Pix</b><br>• <b>Boleto</b> (vence em 3 dias úteis)<br>• <b>Parcelado com a Central</b> (sujeito a análise de crédito)<br>• <b>Na entrega ou retirada</b> (só entrega local ou retirada)<br>Nada é cobrado antes de a Central confirmar o pedido. Outras formas: consulte no WhatsApp.' },

    { id: 'vender',
      palavras: ['vender', 'vendo', 'anunciar', 'anuncio meu', 'divulgar', 'quero vender', 'meu gado', 'minha silagem', 'ser vendedor', 'vendedor', 'colocar a venda', 'publicar'],
      exemplos: ['quero vender meu gado', 'como anuncio aqui', 'posso vender minha silagem', 'como viro vendedor', 'quero anunciar'],
      resposta: 'Para vender: faça o {LINK:#s-cadastro|pré-cadastro} marcando <b>Quero vender</b> (leva 1 minuto). A Central valida seus dados (CPF/CNPJ) e aprova cada anúncio antes de publicar. Na fase de lançamento, <b>anunciar não tem custo</b>.' },

    { id: 'taxa',
      palavras: ['taxa', 'comissao', 'mensalidade', 'cobram', 'cobra', 'custo para anunciar', 'e gratis', 'gratuito', 'gratis', 'paga pra anunciar'],
      exemplos: ['tem taxa para anunciar', 'quanto voces cobram de comissao', 'anunciar e gratis', 'tem mensalidade'],
      resposta: 'Na fase de lançamento, <b>anunciar é gratuito</b> para vendedores validados. Se isso mudar, a Central avisa antes. Para comprar também não há taxa no site.' },

    { id: 'cadastro',
      palavras: ['cadastro', 'cadastrar', 'pre-cadastro', 'precadastro', 'registrar', 'inscrever', 'criar conta', 'me cadastro', 'fazer parte'],
      exemplos: ['como faco o cadastro', 'onde me cadastro', 'quero me cadastrar', 'como criar conta'],
      resposta: 'O {LINK:#s-cadastro|pré-cadastro} leva 1 minuto: nome, WhatsApp, cidade, se quer comprar ou vender e seus interesses. A Central fala com você pelo WhatsApp. Os dados seguem a LGPD.' },

    { id: 'boran',
      palavras: ['boran', 'borao', 'burao', 'boram', 'raca africana', 'quenia'],
      exemplos: ['o que e boran', 'me fala do boran', 'boran e bom pro sertao', 'tem boran'],
      resposta: 'O <b>Boran</b> é um zebuíno africano (Quênia), rústico e adaptado ao calor e à seca, com boa fertilidade e temperamento manso. A Central Nortgen trabalha com <b>reprodutores PO e sêmen Boran</b> para o semiárido.',
      anuncios: true },

    { id: 'racas',
      palavras: ['raca', 'racas', 'nelore', 'gir', 'sindi', 'guzera', 'zebu', 'leiteiro', 'leite', 'gado de leite', 'corte'],
      exemplos: ['quais racas voces tem', 'tem nelore', 'tem gado de leite', 'que raca e boa pro semiarido'],
      resposta: 'Hoje a vitrine tem <b>Boran</b> (da Central), <b>Nelore</b>, <b>Sindi</b>, <b>Guzerá</b> e <b>Gir leiteiro</b>. Dá para filtrar por raça na {LINK:#s-vitrine|Vitrine}.',
      anuncios: true },

    { id: 'genetica',
      palavras: ['semen', 'inseminacao', 'inseminar', 'iatf', 'embriao', 'fiv', 'genetica', 'dose', 'palheta', 'doadora', 'doadoras', 'melhoramento'],
      exemplos: ['voces vendem semen', 'como funciona a inseminacao', 'tem semen boran', 'trabalham com fiv'],
      resposta: 'A Central vende <b>sêmen Boran PO</b> e reprodutores. Para protocolo de inseminação, IATF ou embriões, a equipe técnica orienta caso a caso no WhatsApp: {WA}',
      anuncios: true },

    { id: 'documentos',
      palavras: ['gta', 'documento', 'documentos', 'documentacao', 'sanitario', 'atestado', 'registro', 'vacinado', 'vacinados', 'brucelose', 'aftosa', 'nota fiscal', 'nf', 'pedigree'],
      exemplos: ['os animais vem com gta', 'tem registro', 'sao vacinados', 'emite nota fiscal', 'tem atestado sanitario'],
      resposta: 'Animais viajam com <b>GTA</b> emitida para o comprador e os <b>atestados sanitários</b> exigidos no estado. O registro genealógico vem informado no anúncio. Recomendamos avaliação veterinária e conferir os documentos antes de fechar. Produtos têm nota fiscal do vendedor.' },


    { id: 'detalhes',
      palavras: ['peso', 'pesa', 'quantos quilos', 'kg', 'idade', 'qual a idade', 'quanto pesa', 'quantos anos', 'quantos meses', 'tamanho', 'fotos', 'mais fotos', 'video do animal', 'detalhes', 'informacoes do animal'],
      exemplos: ['quanto pesa o touro', 'qual a idade do animal', 'tem mais fotos', 'quero ver um video do animal'],
      resposta: 'Peso, idade, raça e registro ficam <b>dentro do anúncio</b> (informados pelo vendedor). Para mais fotos ou vídeo, peça à Central no WhatsApp: {WA}',
      anuncios: true },
    { id: 'visita',
      palavras: ['visitar', 'visita', 'ver pessoalmente', 'ver os animais', 'conhecer a fazenda', 'ir ai', 'endereco da fazenda', 'olhar o gado'],
      exemplos: ['posso ver os animais pessoalmente', 'da pra visitar a fazenda', 'quero conhecer a central'],
      resposta: 'Visitas são combinadas com a Central. Mande pelo WhatsApp qual anúncio e o melhor dia: {WA}' },

    { id: 'garantia',
      palavras: ['garantia', 'devolucao', 'devolver', 'troca', 'trocar', 'problema', 'reclamacao', 'reclamar', 'defeito', 'morreu', 'doente', 'nao chegou', 'arrependi'],
      exemplos: ['tem garantia', 'e se o animal chegar doente', 'posso devolver', 'quero fazer uma reclamacao'],
      resposta: 'Cada caso é tratado direto com a Central, que acompanha a venda do começo ao fim. Explique o que aconteceu pelo WhatsApp que a equipe resolve com você: {WA}' },

    { id: 'seguranca',
      palavras: ['golpe', 'confiavel', 'seguro', 'seguranca', 'confianca', 'e verdade', 'fraude', 'falso', 'enganar'],
      exemplos: ['o site e confiavel', 'como sei que nao e golpe', 'e seguro comprar aqui'],
      resposta: 'Os vendedores passam por validação da Central e cada anúncio é aprovado antes de publicar. Negocie só pelo <b>WhatsApp oficial (34) 9 9797-4485</b> e lembre: nada é cobrado antes de a Central confirmar o pedido.' },

    { id: 'demonstrativo',
      palavras: ['anuncios sao reais', 'e real', 'demonstrativo', 'teste', 'prototipo', 'de verdade', 'existe mesmo'],
      exemplos: ['esses anuncios sao reais', 'isso e um teste', 'esse boi existe mesmo'],
      resposta: 'Nesta fase de lançamento, os anúncios, preços e vendedores do site são <b>demonstrativos</b>, para mostrar como o marketplace vai funcionar. Para ofertas reais da Central, chame no WhatsApp: {WA}' },

    { id: 'pedido_minimo',
      palavras: ['minimo', 'quantidade minima', 'pedido minimo', 'so uma', 'pouca quantidade', 'unidade', 'quantas toneladas', 'quantos fardos', 'disponivel', 'estoque', 'quantidade'],
      exemplos: ['qual o pedido minimo', 'posso comprar so um pouco', 'quanto tem disponivel', 'tem em estoque'],
      resposta: 'Cada anúncio mostra a <b>quantidade disponível</b> e, quando houver, o <b>pedido mínimo</b> (ex.: silagem a partir de 5 toneladas). Me diga o produto que eu mostro.',
      anuncios: true },

    { id: 'cotacao',
      palavras: ['cotacao', 'cotacoes', 'arroba', 'cepea', 'mercado do boi', 'preco da arroba', 'quanto ta o boi', 'boi gordo hoje', 'preco do boi', 'preco do bezerro', 'preco do milho', 'indicador'],
      exemplos: ['qual a cotacao da arroba', 'quanto ta o boi gordo hoje', 'preco do bezerro', 'cotacao do milho'],
      resposta: 'Cotações de referência:<br>{COTACOES}<br>Mais em {LINK:#s-cotacoes|Cotações}.' },

    { id: 'noticias',
      palavras: ['noticia', 'noticias', 'novidade', 'novidades', 'mercado', 'o que ta acontecendo', 'informacao', 'tendencia'],
      exemplos: ['tem noticias do mercado', 'quais as novidades', 'como ta o mercado'],
      resposta: '{NOTICIAS}' },

    { id: 'aovivo',
      palavras: ['ao vivo', 'live', 'leilao', 'leiloes', 'transmissao', 'transmissoes', 'canal rural', 'terraviva', 'tv leilao', 'assistir', 'video', 'youtube'],
      exemplos: ['tem leilao ao vivo', 'onde assisto o canal rural', 'quando e o proximo leilao', 'voces transmitem leilao'],
      resposta: 'Na aba {LINK:#s-aovivo|Ao vivo} você assiste ao Canal Rural, Terraviva e TV Leilão. As transmissões da Central Nortgen estão chegando: toque em <b>Quero ser avisado</b> para receber o aviso no WhatsApp.' },

    { id: 'contato',
      palavras: ['whatsapp', 'zap', 'telefone', 'contato', 'falar com', 'atendente', 'humano', 'pessoa', 'ligar', 'numero', 'atendimento', 'vendedor humano', 'email'],
      exemplos: ['quero falar com um atendente', 'qual o whatsapp de voces', 'tem telefone', 'falar com uma pessoa'],
      resposta: 'Fale com a Central pelo WhatsApp <b>(34) 9 9797-4485</b>: {WA}' },

    { id: 'horario',
      palavras: ['horario', 'que horas', 'abre', 'fecha', 'sabado', 'domingo', 'feriado', 'expediente'],
      exemplos: ['qual o horario de atendimento', 'atendem sabado', 'que horas voces abrem'],
      resposta: 'O site e eu funcionamos 24 horas. O atendimento da equipe é pelo WhatsApp; mande sua mensagem a qualquer hora que eles respondem assim que possível: {WA}' },

    { id: 'localizacao',
      palavras: ['onde fica', 'endereco', 'localizacao', 'quixada', 'cidade', 'regiao', 'atendem', 'estado', 'ceara', 'nordeste', 'perto de mim', 'distancia', 'longe'],
      exemplos: ['onde voces ficam', 'atendem no piaui', 'onde fica a central', 'tem perto de mim'],
      resposta: 'A Central fica em <b>Quixadá (CE)</b> e atende todo o Brasil. Nesta versão, as distâncias dos anúncios são calculadas a partir de Quixadá; o frete é confirmado para a sua cidade.' },

    { id: 'app',
      palavras: ['app', 'aplicativo', 'play store', 'baixar', 'instalar', 'android', 'iphone', 'celular'],
      exemplos: ['tem aplicativo', 'como baixo o app', 'tem na play store'],
      resposta: 'O app Nortgen vai chegar à <b>Play Store</b> (iPhone depois). Quem faz o {LINK:#s-cadastro|pré-cadastro} recebe o aviso no lançamento. Por enquanto, use este site pelo celular.' },

    { id: 'login',
      palavras: ['senha', 'login', 'acesso', 'entrar', 'esqueci', 'nao consigo entrar', 'usuario', 'sair da conta'],
      exemplos: ['esqueci minha senha', 'como pego acesso', 'nao consigo entrar'],
      resposta: 'Acesso e troca de senha são feitos pela Central no WhatsApp: {WA}' },

    { id: 'manual',
      palavras: ['manual', 'pdf', 'tutorial', 'passo a passo', 'instrucoes', 'guia'],
      exemplos: ['tem um manual', 'onde baixo o tutorial', 'tem passo a passo'],
      resposta: 'Tem sim! Na aba {LINK:#s-como|Como funciona}, toque em <b>Baixar manual em PDF</b>.' },

    { id: 'lgpd',
      palavras: ['lgpd', 'meus dados', 'privacidade', 'dados pessoais', 'apagar meus dados'],
      exemplos: ['o que fazem com meus dados', 'meus dados estao seguros', 'quero apagar meus dados'],
      resposta: 'Seus dados do pré-cadastro e dos pedidos são usados só para contato sobre o marketplace, conforme a LGPD. Para corrigir ou apagar, peça no WhatsApp: {WA}' },

    { id: 'seca',
      palavras: ['seca', 'estiagem', 'volumoso', 'volumosos', 'alimentacao', 'alimentar', 'comida pro gado', 'trato', 'racao', 'silagem', 'palma', 'feno', 'capim', 'pasto', 'comer', 'dar de comer', 'magro', 'engordar'],
      exemplos: ['preciso de comida pro gado na seca', 'tem silagem', 'vende palma', 'tem feno', 'o que tem pra alimentar o rebanho'],
      resposta: 'Para a seca, a vitrine tem <b>silagem de milho e de sorgo</b>, <b>palma forrageira</b>, <b>feno</b> e sementes de capim-buffel.',
      anuncios: true },

    { id: 'maquinas',
      palavras: ['trator', 'tratores', 'maquina', 'maquinas', 'maquinario', 'maquinarios', 'implemento', 'implementos', 'massey', 'massey ferguson', 'ensilagem', 'servico', 'servicos', 'arame', 'cerca'],
      exemplos: ['tem trator', 'voces fazem ensilagem', 'vende arame', 'tem servico de veterinario'],
      resposta: 'Em máquinas, insumos e serviços a vitrine tem trator, arame farpado, ensilagem terceirizada e frete boiadeiro. Serviços são orçados pelo WhatsApp.',
      anuncios: true }
  ]
};
