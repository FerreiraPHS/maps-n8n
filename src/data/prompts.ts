export type Prompt = {
  slug: string;
  titulo: string;
  quando: string;
  texto: string;
};

const tabela = `Data Table "leads_maps" com as colunas:
place_id (string), nome (string), endereco (string), telefone (string), site (string), link_maps (string), status (string), nicho (string), cidade (string), coletado_em (string), nota (number), avaliacoes (number), pontuacao (number), sem_site (boolean), etapa (string).`;

export const prompts: Prompt[] = [
  {
    slug: 'preparar-ambiente',
    titulo: 'Preparar o ambiente',
    quando: 'Antes de tudo: credencial do Google e tabela no n8n.',
    texto: `Você vai me ajudar a preparar meu n8n para um fluxo de prospecção com a API do Google Maps. Vá passo a passo e espere eu confirmar cada etapa antes de seguir.

1. Google Cloud: me guie para criar um projeto, ativar a "Places API (New)", configurar o faturamento e gerar uma chave de API. Explique como restringir a chave só à Places API (New). Avise sobre custos: cada busca de texto é uma chamada cobrada depois da cota gratuita mensal.
2. Credencial no n8n: crie (ou me ensine a criar) uma credencial do tipo "Header Auth" chamada "Google Places API", com o header "X-Goog-Api-Key" e a minha chave como valor. Nunca me peça para colar a chave no chat.
3. Tabela no n8n: crie uma ${tabela}

No fim, me diga como conferir que a credencial e a tabela estão prontas.`,
  },
  {
    slug: 'prospeccao-4-nos',
    titulo: 'Fluxo 1: prospecção em 4 nós',
    quando: 'Para montar do zero o fluxo da prática ao vivo.',
    texto: `Crie no n8n um workflow chamado "Prospecção Google Maps — 4 nós", com exatamente estes quatro nós em sequência:

1. "Formulário de busca" (Form Trigger): título "Prospecção no Google Maps", um único campo de texto obrigatório chamado "busca", com o placeholder "Ex.: escritórios de contabilidade em Porto Alegre". Botão "Buscar".
2. "Buscar no Google Maps" (HTTP Request): POST em https://places.googleapis.com/v1/places:searchText, autenticação Header Auth com a credencial "Google Places API". Header "X-Goog-FieldMask" com o valor: places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.googleMapsUri,places.businessStatus. Corpo JSON: { "textQuery": busca sem espaços nas pontas, "languageCode": "pt-BR", "regionCode": "BR", "pageSize": 5 }. Timeout de 15 segundos.
3. "Separar resultados" (Split Out): campo "places".
4. "Salvar na tabela" (Data Table, operação upsert) na tabela "leads_maps", procurando a linha onde place_id = id do lugar. Mapeie: place_id = id, nome = displayName.text, endereco = formattedAddress, telefone = nationalPhoneNumber, site = websiteUri, link_maps = googleMapsUri, status = businessStatus, nicho = texto da busca do formulário, coletado_em = data e hora atual em ISO, nota = rating, avaliacoes = userRatingCount, sem_site = verdadeiro quando não houver websiteUri. Campos ausentes viram texto vazio ou 0.

Não crie nós extras. Depois de criar, me explique em uma frase o que cada nó faz e como testar pela Test URL do formulário.`,
  },
  {
    slug: 'prospeccao-completa',
    titulo: 'Fluxo 2: prospecção completa',
    quando: 'Para montar a versão com filtro, deduplicação e pontuação.',
    texto: `Crie no n8n um workflow chamado "Prospecção Google Maps — completo", com estes nós em sequência:

1. "Formulário de busca" (Form Trigger): campos obrigatórios "Nicho" (padrão "escritório de contabilidade") e "Cidade" (padrão "Porto Alegre"). Botão "Buscar empresas".
2. "Montar busca" (Edit Fields): textQuery = "{Nicho} em {Cidade}", e também nicho e cidade.
3. "Buscar no Google Maps" (HTTP Request): POST em https://places.googleapis.com/v1/places:searchText com a credencial Header Auth "Google Places API". Header "X-Goog-FieldMask": places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.googleMapsUri,places.businessStatus. Corpo JSON com textQuery, languageCode "pt-BR", regionCode "BR" e pageSize 20.
4. "Separar empresas" (Split Out): campo "places".
5. "Normalizar lead" (Edit Fields): place_id, nome, endereco, telefone, site, nota (número), avaliacoes (número), link_maps, status, nicho e cidade (vindos de "Montar busca") e coletado_em (agora, em ISO). Campos ausentes viram texto vazio ou 0.
6. "Só ativas com contato" (Filter): status igual a OPERATIONAL E (telefone ou site preenchido).
7. "Tirar repetidos" (Remove Duplicates): comparar pelo campo place_id.
8. "Pontuar lead" (Code, JavaScript): para cada item, some 1 ponto para cada critério: tem site, tem telefone, nota >= 4.5, avaliacoes >= 30. Grave em "pontuacao" e crie "sem_site" = não tem site.
9. "Salvar na tabela" (Data Table, upsert) na tabela "leads_maps", casando por place_id e mapeando as colunas automaticamente.

Adicione uma nota adesiva explicando como configurar a credencial e avisando que cada busca consome uma chamada da Places API. Depois, me explique como testar.`,
  },
  {
    slug: 'crm-kanban',
    titulo: 'Fluxo 3: CRM em kanban',
    quando: 'Para transformar a tabela de leads em um quadro de etapas.',
    texto: `Crie no n8n um workflow chamado "CRM de leads — kanban" que lê a Data Table "leads_maps" e serve uma página de kanban. São dois caminhos:

Caminho de leitura:
1. "Abrir página do CRM" (Webhook, GET, path "crm-leads", responder pelo nó Respond to Webhook).
2. "Ler leads da tabela" (Data Table, get, todas as linhas).
3. "Montar HTML do kanban" (Code): gere uma página HTML única, em português, com quatro colunas: A contatar (a_contatar), Contatado (contatado), Em conversa (em_conversa) e Descartado (descartado). Lead sem etapa vai para A contatar. Cada card mostra nome, pontuação, telefone, site e link do Maps. Inclua busca por texto, filtro por nicho, ordenação por pontuação e um seletor de etapa acessível por teclado, além de permitir arrastar e soltar. Renderize texto como texto, aceite apenas HTTP(S) nos links e use dados fictícios. Ao mover um card, faça POST para a URL absoluta configurada do webhook de atualização com { id, etapa } e desfaça a mudança se der erro. Base64 pode servir para transportar dados no HTML, mas não é autenticação.
4. "Responder com a página" (Respond to Webhook): texto, Content-Type text/html; charset=utf-8 e Cache-Control no-store.

Caminho de atualização:
5. "Receber mudança de etapa" (Webhook, POST, path "crm-leads/etapa").
6. "Etapa válida?" (If): etapa é uma das quatro acima E id é um número maior que 0.
7. "Salvar etapa do lead" (Data Table, update): na linha com esse id, grave a coluna etapa.
8. "Responder resultado" (Respond to Webhook, JSON { ok, id, etapa }).
9. "Responder pedido inválido" (Respond to Webhook, status 400, { ok: false, erro }).

Importante: o id é o ID da linha da Data Table, não o place_id. Verifique se a versão do n8n serve HTML em um iframe isolado e configure autenticação e autorização compatíveis com os dois caminhos antes de ativar ou compartilhar a URL. Preserve o isolamento do iframe e mantenha chaves de API e credenciais permanentes fora do HTML. Se não houver autenticação compatível configurada, deixe a edição desabilitada. Explique como testar com dados fictícios.`,
  },
  {
    slug: 'explicar-json',
    titulo: 'Entender um fluxo baixado',
    quando: 'Cole junto com o conteúdo de um JSON deste site.',
    texto: `Vou colar abaixo o JSON de um workflow do n8n. Explique para alguém que está começando:

1. O que o fluxo faz, em duas frases.
2. Cada nó, na ordem: o que recebe, o que faz e o que entrega ao próximo.
3. O que eu preciso configurar antes de rodar (credenciais, tabelas, URLs).
4. Onde ele pode dar erro e como eu confiro isso na aba de execuções.
5. Uma melhoria simples que eu poderia fazer como exercício.

Não invente nós ou campos que não estão no JSON.

[cole o JSON aqui]`,
  },
];
