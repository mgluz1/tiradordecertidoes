# Tirador de Certidões - GELIC / GoiásFomento

Ferramenta local desenvolvida para a **GELIC (Gerência de Licitações e Contratos)** da **GoiásFomento - Agência de Fomento de Goiás S.A.**, destinada à coleta, validação e consolidação dos **7 documentos de regularidade jurídica e fiscal** a partir de um CNPJ (com suporte aos padrões numérico e alfanumérico).

---

## As 7 Saídas Obrigatórias

1. **`01_FGTS.pdf`** — FGTS, Certificado de Regularidade do FGTS (CRF) (*Caixa Econômica Federal*)
2. **`02_FGTS_VALIDADA.pdf`** — FGTS, Histórico do Empregador (*Caixa Econômica Federal*)
3. **`03_RECEITA_FEDERAL.pdf`** — Certidão Negativa de Débitos Federais e Dívida Ativa da União (*RFB / PGFN*)
4. **`04_TRABALHISTA.pdf`** — Certidão Negativa de Débitos Trabalhistas (CNDT) (*Tribunal Superior do Trabalho - TST*)
5. **`05_SEFAZ.pdf`** — Certidão de Débito Inscrito em Dívida Ativa Estadual (*SEFAZ Goiás*)
6. **`06_TRIBUTOS_MUNICIPAIS.pdf`** — Certidão Negativa de Tributos Municipais (*Prefeitura de Goiânia - SCCER*)
7. **`07_CADIN.pdf`** — Declaração de Inexistência de Registro no CADIN Estadual (*SEFAZ Goiás*)

---

## Modos de Operação

### 1. Manual Assistido (Prioridade Máxima)
- Abre os portais em 1 clique (individual ou todos simultaneamente).
- Copia o CNPJ para a área de transferência com ou sem máscara.
- Área de arrastar e soltar (drag-and-drop) no cartão de cada certidão.
- **Validação Rigorosa**: O sistema abre o PDF, verifica que ele possui páginas reais e texto/imagem antes de marcar como "OK".
- Renomeia e salva diretamente na estrutura:
  ```
  certidoes/<CNPJ>/01_FGTS.pdf
  certidoes/<CNPJ>/02_FGTS_VALIDADA.pdf
  ...
  ```

### 2. Automático (Playwright - Navegador Visível)
- Execução controlada via `python cert_fgts.py <CNPJ>`.
- Perfil persistente para manter sessão.
- **Resolução Ética de Captchas**: Se detectar captcha de imagem (ex: Goiânia SCCER) ou hCaptcha/reCAPTCHA, o script traz a janela do navegador para a frente e aguarda o operador resolver manualmente, sem tentar burlar.
- Em caso de bloqueio WAF ou falha, salva screenshot e HTML em `_debug/` e permite continuar via Manual Assistido sem perder o progresso.

### 3. API (Plugável)
- Suporta provedores externos (Direct Data, Conecta gov.br) configuráveis via variáveis de ambiente em `.env`.

---

## Como Executar a Aplicação

### Ambiente Windows:
Dê duplo clique em `run.bat` ou execute no terminal:
```cmd
run.bat
```

### Ambiente Linux / macOS:
```bash
chmod +x run.sh
./run.sh
```

A interface estará disponível em: **`http://127.0.0.1:3000`**.

---

## Como Recalibrar Seletores dos Portais

Os portais governamentais passam por atualizações periódicas de layout. Todos os seletores estão isolados em `certidoes.yaml` e no cabeçalho de cada script Python.

Para recalibrar os seletores com o gravador do Playwright:
```bash
playwright codegen https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf
```
Basta copiar os novos seletores e atualizar o arquivo `certidoes.yaml`.

---

## Consolidação dos Documentos

- **Baixar ZIP da Pasta**: Gera um arquivo compactado com os PDFs já organizados e um arquivo `LEIA-ME_GELIC.txt` com o resumo e dados da entidade.
- **Juntar em um Único PDF**: Compila todas as certidões em sequência precedidas pela **Folha de Rosto Oficial da GELIC/GoiásFomento**, contendo a relação de documentos, situação, validade e códigos de autenticidade para instrução processual.
