# Do mapa ao fluxo · n8n Porto Alegre

Site estático em Astro para os alunos do workshop de 10 de dezembro de 2026. Reúne os três workflows, cinco prompts, as apresentações e os links da comunidade.

## Rodar localmente

Com Node.js 22.23.4 ou superior, execute na pasta do projeto:

~~~sh
npm ci
npm run dev -- --background
~~~

Abra [localhost:4321](http://localhost:4321). Para parar, use `npm run astro -- dev stop`.

## Material do workshop

O texto do site fica em `src/data/`. Os downloads já preparados ficam em `public/downloads/fluxos/`, com hashes no manifesto. Se os exports mudarem, atualize as cópias públicas com `node scripts/preparar-fluxos.mjs "caminho-da-pasta-dos-originais"`. Mantenha os originais fora do repositório e use dados fictícios para testar o CRM.

## GitHub Pages

O [workflow do GitHub Pages](.github/workflows/pages.yml) gera e publica `dist/` a cada atualização da branch `main`. O site fica em [ferreiraphs.github.io/maps-n8n/](https://ferreiraphs.github.io/maps-n8n/).

O workflow obtém o caminho do Pages para que os links, as fontes e as imagens funcionem dentro da subpasta do repositório. O servidor de desenvolvimento continua usando `/` por padrão.
