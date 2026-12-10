export type No = { nome: string; tipo: string; faz: string };

export type Fluxo = {
  slug: string;
  ordem: number;
  nome: string;
  resumo: string;
  papel: string;
  arquivo: `/${string}`;
  entrada: string;
  nos: No[];
  preparar: string[];
  cuidados: string[];
};

export const colunasTabela = [
  { nome: 'place_id', tipo: 'string', nota: 'identificador do lugar no Google; é a chave do upsert' },
  { nome: 'nome', tipo: 'string', nota: '' },
  { nome: 'endereco', tipo: 'string', nota: '' },
  { nome: 'telefone', tipo: 'string', nota: '' },
  { nome: 'site', tipo: 'string', nota: '' },
  { nome: 'link_maps', tipo: 'string', nota: '' },
  { nome: 'status', tipo: 'string', nota: 'ex.: OPERATIONAL' },
  { nome: 'nicho', tipo: 'string', nota: '' },
  { nome: 'cidade', tipo: 'string', nota: 'usada pelo fluxo completo' },
  { nome: 'coletado_em', tipo: 'string', nota: 'data e hora da coleta' },
  { nome: 'nota', tipo: 'number', nota: '' },
  { nome: 'avaliacoes', tipo: 'number', nota: '' },
  { nome: 'pontuacao', tipo: 'number', nota: 'usada pelo fluxo completo' },
  { nome: 'sem_site', tipo: 'boolean', nota: '' },
  { nome: 'etapa', tipo: 'string', nota: 'usada pelo CRM' },
];

const credencial =
  'Crie uma credencial Header Auth com o header X-Goog-Api-Key e a sua chave do Google Cloud (Places API (New) ativa e faturamento configurado). Selecione essa credencial no nó Buscar no Google Maps.';
const tabela =
  'Crie uma Data Table com as colunas da tabela abaixo e selecione-a em cada nó de Data Table.';

export const fluxos: Fluxo[] = [
  {
    slug: 'prospeccao-4-nos',
    ordem: 1,
    nome: 'Prospecção em 4 nós',
    resumo: 'Uma frase vira uma lista de empresas gravada na tabela.',
    papel: 'O fluxo da prática ao vivo: o caminho mais curto da busca até a tabela.',
    arquivo: '/downloads/fluxos/fluxo-1-prospeccao-4-nos.json',
    entrada: 'Um campo de texto: “escritórios de contabilidade em Porto Alegre”.',
    nos: [
      { nome: 'Formulário de busca', tipo: 'Form Trigger', faz: 'Recebe a frase da busca.' },
      { nome: 'Buscar no Google Maps', tipo: 'HTTP Request', faz: 'Envia a frase à Places API e recebe até 5 lugares.' },
      { nome: 'Separar resultados', tipo: 'Split Out', faz: 'Transforma a lista em um item por lugar.' },
      { nome: 'Salvar na tabela', tipo: 'Data Table', faz: 'Insere ou atualiza cada lugar pelo place_id.' },
    ],
    preparar: [credencial, tabela, 'Abra o formulário pela Test URL, com o workflow ouvindo, e envie uma busca.'],
    cuidados: [
      'Pede só a primeira página de resultados, sem paginação.',
      'Repetir a mesma busca atualiza as linhas em vez de duplicar, porque a gravação usa o place_id.',
    ],
  },
  {
    slug: 'prospeccao-completa',
    ordem: 2,
    nome: 'Prospecção completa',
    resumo: 'Nicho e cidade viram leads filtrados, sem repetição e com pontuação.',
    papel: 'A ferramenta pronta mostrada na abertura, com normalização, filtro e pontuação.',
    arquivo: '/downloads/fluxos/fluxo-2-prospeccao-completa.json',
    entrada: 'Dois campos: nicho e cidade.',
    nos: [
      { nome: 'Formulário de busca', tipo: 'Form Trigger', faz: 'Recebe nicho e cidade.' },
      { nome: 'Montar busca', tipo: 'Edit Fields', faz: 'Junta os dois campos em uma frase.' },
      { nome: 'Buscar no Google Maps', tipo: 'HTTP Request', faz: 'Pede até 20 lugares à Places API.' },
      { nome: 'Separar empresas', tipo: 'Split Out', faz: 'Um item por empresa.' },
      { nome: 'Normalizar lead', tipo: 'Edit Fields', faz: 'Dá nomes simples a cada campo.' },
      { nome: 'Só ativas com contato', tipo: 'Filter', faz: 'Mantém empresas abertas com telefone ou site.' },
      { nome: 'Tirar repetidos', tipo: 'Remove Duplicates', faz: 'Remove repetições dentro do lote.' },
      { nome: 'Pontuar lead', tipo: 'Code', faz: 'Um ponto por critério: site, telefone, nota 4,5+, 30+ avaliações.' },
      { nome: 'Salvar na tabela', tipo: 'Data Table', faz: 'Insere ou atualiza pelo place_id.' },
    ],
    preparar: [credencial, tabela, 'Rode pelo formulário (Test URL).'],
    cuidados: [
      'A pontuação ilustra como priorizar; não mede a qualidade comercial de um lead.',
      'Tirar repetidos limpa o lote; o upsert evita duplicar entre execuções. São problemas diferentes.',
    ],
  },
  {
    slug: 'crm-kanban',
    ordem: 3,
    nome: 'CRM em kanban',
    resumo: 'A tabela de leads vira um quadro com quatro etapas.',
    papel: 'Uma aplicação para os leads: ver, filtrar e mover cada um entre etapas.',
    arquivo: '/downloads/fluxos/fluxo-3-crm-kanban.json',
    entrada: 'GET /crm-leads abre o quadro; POST /crm-leads/etapa grava a mudança.',
    nos: [
      { nome: 'Abrir página do CRM', tipo: 'Webhook', faz: 'Recebe o pedido da página.' },
      { nome: 'Ler leads da tabela', tipo: 'Data Table', faz: 'Lê todas as linhas.' },
      { nome: 'Montar HTML do kanban', tipo: 'Code', faz: 'Gera a página com os leads.' },
      { nome: 'Responder com a página', tipo: 'Respond to Webhook', faz: 'Devolve o HTML.' },
      { nome: 'Receber mudança de etapa', tipo: 'Webhook', faz: 'Recebe id da linha e etapa nova.' },
      { nome: 'Etapa válida?', tipo: 'If', faz: 'Confere etapa e id.' },
      { nome: 'Salvar etapa do lead', tipo: 'Data Table', faz: 'Atualiza a coluna etapa.' },
      { nome: 'Responder resultado', tipo: 'Respond to Webhook', faz: 'Confirma a gravação.' },
      { nome: 'Responder pedido inválido', tipo: 'Respond to Webhook', faz: 'Recusa o pedido com erro 400.' },
    ],
    preparar: [
      'Use a mesma Data Table dos fluxos de prospecção, com a coluna etapa.',
      'Selecione a tabela nos dois nós de Data Table.',
      'Preencha a tabela com dados fictícios. Proteja os webhooks de leitura e atualização antes de ativar o fluxo, e teste os dois caminhos na sua instância.',
    ],
    cuidados: [
      'Os webhooks não têm autenticação. Configure uma antes de compartilhar a URL.',
      'A página leva os dados da tabela dentro do HTML. Use dados de teste.',
      'O export usa um caminho relativo para gravar a etapa. No n8n 1.103.0 ou posterior, a página é renderizada em um iframe isolado e esse caminho precisa ser adaptado.',
      'Etapas aceitas: a_contatar, contatado, em_conversa e descartado.',
    ],
  },
];
