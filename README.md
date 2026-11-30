<p align="center">
  <img src="docs/banner.svg" alt="Tirador de Certidões: sete portais oficiais, um único PDF, tudo no navegador" width="100%">
</p>

# Tirador de Certidões — GELIC / GoiásFomento

Aplicação web **estática** da **GELIC (Gerência de Licitações e Contratos)** da **GoiásFomento** para apoiar a obtenção manual das certidões de regularidade de entidades e municípios a partir de um CNPJ e para **unificá-las em um único PDF**.

Não há servidor, banco de dados, Python, Docker nem variáveis de ambiente. Tudo roda no navegador de quem usa.

## Funcionalidades

1. **Portais (manual)**
   - Campo de CNPJ com validação (numérico e novo padrão alfanumérico) e cópia com ou sem máscara.
   - Os 7 portais oficiais: FGTS (CRF), FGTS (Histórico), Receita Federal/PGFN, CNDT/TST, SEFAZ-GO, Tributos Municipais de Goiânia e CADIN Estadual.
   - Cada card abre o portal em nova aba copiando o CNPJ, traz um passo a passo e permite marcar o que já foi baixado na sessão.
2. **Unificar PDFs**
   - Até **8 arquivos**, com ordem definida pelo usuário (sem reordenação automática).
   - Copia as páginas dos PDFs originais **como estão**: sem capa, marca d'água, numeração, bookmarks ou recompressão. Dimensões, QR codes e códigos de autenticidade permanecem iguais.
   - Imagens JPG/PNG viram uma página cada.
   - Confere a soma exata das páginas, gera o relatório e o download `CERTIDOES_UNIFICADAS_<CNPJ>_<AAAA-MM-DD>.pdf`.

## Arquitetura

| Camada | Tecnologia |
| --- | --- |
| Interface | React + TypeScript + Tailwind CSS |
| Build | Vite |
| Unificação de PDFs | [`pdf-lib`](https://pdf-lib.js.org/) no navegador (`src/utils/unificarLocal.ts`) |
| Testes | Vitest |

```
src/
  App.tsx                         # abas Portais / Unificar
  components/                     # Header, CnpjControlBar, CertidaoCard, UnificarCertidoesView
  types/certidoes.ts              # catálogo dos 7 portais, validação e máscara de CNPJ
  utils/unificarLocal.ts          # motor de unificação (pdf-lib)
tests/                            # testes do motor e do CNPJ
public/                           # favicon (SVG + PNG), apple-touch-icon e imagens da marca
docs/banner.svg                   # banner deste README
```

## Executar localmente

Requer Node.js 20.19 ou superior (recomendado 22; veja `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:5173
```

Outros comandos:

```bash
npm run lint       # verificação de tipos (tsc --noEmit)
npm test           # testes (Vitest)
npm run build      # build de produção em dist/
npm run preview    # serve o build localmente
```

## Hospedagem (estática)

Configuração para qualquer hospedagem estática:

| Campo | Valor |
| --- | --- |
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Variáveis de ambiente | nenhuma |

- **Vercel:** importe o repositório; o preset *Vite* já vem preenchido com os valores acima.
- **Netlify:** *Add new site → Import an existing project*; a Netlify detecta o Vite e usa `npm run build` e `dist`.

O `netlify.toml` (apenas `npm run build` e `dist`) garante a pasta correta também em deploys por upload/CLI, que não a detectam sozinhos; com o repositório conectado, a Netlify já detectaria o Vite. Não são necessários `vercel.json`, funções serverless nem regras de redirecionamento: a aplicação é uma página única.

## Formatos e limites

- **Aceitos:** PDF, JPG/JPEG e PNG.
- **Word (.docx):** não é aceito. Salve o documento como PDF antes de enviá-lo.
- **Limites** (para evitar travar o navegador): 8 arquivos, 25 MB por arquivo e 100 MB no lote.
- **Rejeitados com mensagem indicando o arquivo:** vazio, corrompido, PDF criptografado/protegido por senha, formato incompatível ou conteúdo que não corresponde à extensão.

## Privacidade

- Todo o processamento ocorre **no seu navegador**. Nenhum PDF, imagem ou CNPJ é enviado a servidor ou serviço externo.
- Nada é gravado em `localStorage`, `IndexedDB` ou qualquer armazenamento persistente. Os arquivos existem apenas na memória da aba; ao fechá-la ou recarregá-la, são descartados. A URL temporária do PDF gerado é liberada ao limpar a fila ou trocar de resultado.
- Não há telemetria, analytics nem APIs de terceiros. O único recurso externo carregado é a fonte do Google Fonts (`index.html`), que não recebe dados do usuário.
- Os portais oficiais são abertos em nova aba (`noopener`); o CNPJ vai apenas para a área de transferência do próprio usuário.

## Limitações conhecidas

- **Assinaturas digitais criptográficas** dos PDFs originais **não são preservadas**: o resultado é um arquivo novo. O que é preservado é o conteúdo visual (inclusive QR codes e códigos de autenticidade impressos). Para validar a assinatura, consulte o documento original.
- PDFs **criptografados ou protegidos por senha** não são unificados; remova a proteção na origem.
- Imagens são inseridas no tamanho em pixels, sem corrigir a orientação EXIF de fotos de celular.
- Lotes grandes consomem memória do navegador (o PDF é montado inteiro em memória).
- Os portais governamentais exigem captcha e mudam com frequência; a obtenção das certidões é sempre manual.
