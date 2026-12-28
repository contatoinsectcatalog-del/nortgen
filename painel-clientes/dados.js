// Dados iniciais do painel. Vendedores e produtos: os mesmos anúncios demonstrativos do site (RAW e AGRO).
// Clientes: EXEMPLOS inventados, só para mostrar o painel funcionando.

// Etiquetas de produto: nome -> [unidade, tipo de frete: gado | maquina | carga | '' (sem frete)]
const TAGS = {
  'Reprodutor Boran':['cabeça','gado'], 'Sêmen Boran':['dose',''], 'Touro Nelore PO':['cabeça','gado'], 'Matrizes Nelore':['cabeça','gado'],
  'Bezerros Nelore':['cabeça','gado'], 'Garrotes Nelore':['cabeça','gado'], 'Boi gordo':['cabeça','gado'], 'Novilhas Nelore':['cabeça','gado'],
  'Sindi':['cabeça','gado'], 'Guzerá':['cabeça','gado'], 'Gir leiteiro':['cabeça','gado'],
  'Silagem de milho':['tonelada','carga'], 'Silagem de sorgo':['tonelada','carga'], 'Palma forrageira':['tonelada','carga'],
  'Feno em fardo':['fardo','carga'], 'Feno em rolo':['rolo','carga'], 'Arame farpado':['rolo','carga'], 'Semente de buffel':['kg','carga'],
  'Trator':['unidade','maquina'], 'Ensilagem':['serviço',''], 'Frete boiadeiro':['serviço',''],
  'Girolando':['cabeça','gado'], 'Ovinos e caprinos':['cabeça','gado'], 'Ração e sal mineral':['saco','carga']
};
// Vendedor, cidade, UF, produtos: [etiqueta, anúncio, preço (0 = sob consulta), quantidade, unidade do preço]
const VEND0 = [
  ['Central Nortgen','Quixadá','CE',[['Reprodutor Boran','Reprodutor Boran PO',45000,1],['Sêmen Boran','Sêmen Boran PO',60,400],['Matrizes Nelore','Matrizes Nelore prenhes',6900,12]]],
  ['Nelore Ibiapaba','Crateús','CE',[['Touro Nelore PO','Reprodutor Nelore PO',21000,1]]],
  ['Nelore Triângulo','Uberaba','MG',[['Touro Nelore PO','Touro Nelore PO de pista',26000,1]]],
  ['Fazenda Serra Verde','Canindé','CE',[['Bezerros Nelore','Bezerros Nelore desmamados',3650,30]]],
  ['Fazenda Jaguaribe','Limoeiro do Norte','CE',[['Garrotes Nelore','Lote 40 garrotes Nelore',4300,40],['Feno em fardo','Feno de Tifton 85 em fardos',22,2000]]],
  ['Fazenda Banabuiú','Morada Nova','CE',[['Boi gordo','Lote 30 bois gordos (~18 @)',7020,30],['Silagem de milho','Silagem de milho em silo bolsa',420,120]]],
  ['Sítio Boa Vista','Quixeramobim','CE',[['Novilhas Nelore','Lote 20 novilhas Nelore',4400,20],['Silagem de sorgo','Silagem de sorgo',340,80]]],
  ['Criatório Vale do Cariús','Iguatu','CE',[['Sindi','Novilhas Sindi',7500,8]]],
  ['Fazenda Espinharas','Patos','PB',[['Sindi','Vaca Sindi parida',8200,3]]],
  ['Agro São Francisco','Petrolina','PE',[['Guzerá','Touro Guzerá PO',18000,1],['Guzerá','Novilhas Guzerá',6800,10],['Semente de buffel','Sementes de capim-buffel',38,300]]],
  ['Fazenda Agreste Leiteiro','Garanhuns','PE',[['Gir leiteiro','Touro Gir leiteiro PO',25000,1],['Gir leiteiro','Novilhas Gir leiteiro',12000,5]]],
  ['Fazenda Pedra Branca','Quixadá','CE',[['Palma forrageira','Palma forrageira em raquete',250,60]]],
  ['Fazenda Inhamuns','Tauá','CE',[['Feno em rolo','Feno em rolo',240,60]]],
  ['Casa do Criador Cariri','Juazeiro do Norte','CE',[['Arame farpado','Arame farpado 500 m',520,40]]],
  ['Agropecuária Ibiapaba','Sobral','CE',[['Trator','Trator Massey Ferguson 275 4x4',135000,1]]],
  ['Ensila Sertão Serviços','Quixeramobim','CE',[['Ensilagem','Ensilagem terceirizada',0,1]]],
  ['Transportes Sertão Central','Quixadá','CE',[['Frete boiadeiro','Frete boiadeiro (carreta)',10,1,'km rodado']]]
];
// Cliente, cidade, UF, dias até o retorno (null = sem data), anotação, procuras: [etiqueta, quantidade, situação, índice do vendedor ligado]
const CLI0 = [
  ['Cliente exemplo 01','Mombaça','CE',0,'Quer melhorar o rebanho com sangue Boran.',[['Sêmen Boran',50,'Negociando',0],['Matrizes Nelore',6,'Nova']]],
  ['Cliente exemplo 02','Icó','CE',2,'Seca apertou, precisa de volumoso com urgência.',[['Silagem de milho',40,'Conectada',5],['Feno em fardo',500,'Nova']]],
  ['Cliente exemplo 03','Mossoró','RN',-1,'Recria e engorda.',[['Garrotes Nelore',40,'Procurando'],['Bezerros Nelore',30,'Nova']]],
  ['Cliente exemplo 04','Sousa','PB',4,'',[['Sindi',5,'Conectada',7],['Silagem de milho',25,'Nova']]],
  ['Cliente exemplo 05','Picos','PI',1,'Produtor de leite.',[['Girolando',10,'Procurando'],['Gir leiteiro',4,'Nova']]],
  ['Cliente exemplo 06','Itapipoca','CE',6,'',[['Bezerros Nelore',50,'Nova'],['Silagem de milho',30,'Nova']]],
  ['Cliente exemplo 07','Jaguaribe','CE',0,'Pequeno criador, compra em grupo com vizinhos.',[['Ovinos e caprinos',60,'Procurando'],['Palma forrageira',15,'Negociando',11]]],
  ['Cliente exemplo 08','Serra Talhada','PE',3,'',[['Ovinos e caprinos',40,'Nova'],['Semente de buffel',80,'Conectada',9]]],
  ['Cliente exemplo 09','Fortaleza','CE',5,'Compra para abate.',[['Boi gordo',30,'Negociando',5]]],
  ['Cliente exemplo 10','Crateús','CE',-3,'',[['Trator',1,'Procurando'],['Feno em fardo',300,'Nova']]],
  ['Cliente exemplo 11','Floriano','PI',8,'Primeiro contato pelo João, no site.',[['Sêmen Boran',30,'Nova'],['Ração e sal mineral',100,'Nova']]],
  ['Cliente exemplo 12','Caicó','RN',null,'Compra concluída, pedir indicação.',[['Novilhas Nelore',10,'Fechada',6]]]
];
