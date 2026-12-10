// Gera as cópias públicas dos fluxos a partir dos exports originais.
// Remove tudo o que aponta para a instância de origem: credenciais, IDs de
// workflow/versão/instância, ID da Data Table e webhookIds. Os fluxos saem
// inativos e sem dados fixados. Os originais nunca entram no repositório.
//
// Uso: node scripts/preparar-fluxos.mjs <pasta-dos-originais>

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';

const ORIGEM = process.argv[2];
if (!ORIGEM) {
  console.error('Uso: node scripts/preparar-fluxos.mjs <pasta-dos-originais>');
  process.exit(1);
}
const DESTINO = resolve('public/downloads/fluxos');

const ARQUIVOS = [
  ['01-prospeccao-google-maps-palco-4-nos.json', 'fluxo-1-prospeccao-4-nos.json'],
  ['02-prospeccao-google-maps-completo.json', 'fluxo-2-prospeccao-completa.json'],
  ['03-crm-de-leads-kanban.json', 'fluxo-3-crm-kanban.json'],
];

const NOTA_COMPLETO = [
  '## Prospecção no Google Maps — fluxo completo',
  '',
  '1. Crie uma credencial **Header Auth**: nome do header `X-Goog-Api-Key`, valor = sua chave do Google Cloud com a Places API (New) ativa.',
  '2. Selecione a credencial no nó **Buscar no Google Maps** e a sua Data Table no nó **Salvar na tabela**.',
  '3. Rode pelo formulário (Test URL).',
  '',
  'Cada busca consome 1 chamada da Places API (há cota gratuita mensal; acima dela é cobrado).',
].join('\n');

const NOTA_CRM_EXTRA =
  '\n\n**Atenção:** os dois webhooks não têm autenticação. Antes de compartilhar a URL, configure autenticação no nó Webhook e use dados de teste.';

function limpar(wf, arquivo) {
  const out = {
    name: wf.name,
    nodes: wf.nodes.map((n) => {
      const node = structuredClone(n);
      delete node.credentials;
      if (node.webhookId) node.webhookId = randomUUID();
      const p = node.parameters ?? {};
      if (p.dataTableId) {
        p.dataTableId = { __rl: true, mode: 'list', value: '' };
      }
      if (node.type === 'n8n-nodes-base.stickyNote') {
        if (arquivo.startsWith('02-')) p.content = NOTA_COMPLETO;
        if (arquivo.startsWith('03-') && !p.content.includes('autenticação'))
          p.content += NOTA_CRM_EXTRA;
      }
      return node;
    }),
    pinData: {},
    connections: wf.connections,
    active: false,
    settings: { executionOrder: wf.settings?.executionOrder ?? 'v1' },
    tags: [],
  };
  return out;
}

// Conferência: nada da instância de origem pode sobrar no texto final.
function conferir(texto, original) {
  const proibidos = [original.id, original.versionId, original.meta?.instanceId];
  for (const n of original.nodes) {
    if (n.webhookId) proibidos.push(n.webhookId);
    for (const c of Object.values(n.credentials ?? {})) proibidos.push(c.id, c.name);
    const dt = n.parameters?.dataTableId?.value;
    if (dt) proibidos.push(dt);
  }
  for (const p of proibidos.filter(Boolean)) {
    if (texto.includes(p)) throw new Error(`Sobrou referência da instância: ${p}`);
  }
}

mkdirSync(DESTINO, { recursive: true });
const manifesto = [];
for (const [de, para] of ARQUIVOS) {
  const original = JSON.parse(readFileSync(join(ORIGEM, de), 'utf8'));
  const texto = JSON.stringify(limpar(original, de), null, 2) + '\n';
  conferir(texto, original);
  writeFileSync(join(DESTINO, para), texto, 'utf8');
  manifesto.push({
    arquivo: para,
    bytes: Buffer.byteLength(texto),
    sha256: createHash('sha256').update(texto).digest('hex'),
  });
  console.log(`ok  ${para}`);
}
writeFileSync(join(DESTINO, 'manifesto.json'), JSON.stringify(manifesto, null, 2) + '\n');
