# Tirador de Certidões — GELIC / GoiásFomento

Painel web stateless (sem banco de dados) da **GELIC — Gerência de Licitações e Contratos (GoiásFomento)** com:

1. **Direcionamento Manual dos 7 Portais Oficiais** (cópia rápida de CNPJ numérico/alfanumérico e abertura direta dos links corretos).
2. **Unificar Certidões (`certidoes/merge.py`)** — junta até **8 arquivos** (`.pdf`, `.jpg`, `.jpeg`, `.png`, `.docx`) em um único PDF **sem alterar absolutamente nada** nas páginas originais (QR codes e códigos de autenticidade preservados), usando `pypdf` (`PdfWriter.append()`).

---

## Portais Oficiais de Emissão

1. **01 — FGTS (CRF)**: `https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf`
2. **02 — FGTS (Histórico / Validada)**: `https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf`
3. **03 — Receita Federal / PGFN**: `https://servicos.receitafederal.gov.br/servico/certidoes/#/home/cnpj`
4. **04 — Trabalhista (CNDT / TST)**: `https://www.tst.jus.br/certidao1`
5. **05 — SEFAZ-GO (Estadual)**: `https://www.sefaz.go.gov.br/Certidao/Emissao/`
6. **06 — Tributos Municipais (Goiânia - SCCER)**: `https://www.goiania.go.gov.br/sistemas/sccer/asp/sccer00300f0.asp`
7. **07 — CADIN Estadual (Goiás)**: `https://cdn-consultas.sefaz.go.gov.br/cdn-consultas/pendencia/report/DeclaracaoCADIN`

---

## Módulo `certidoes/merge.py` (Fidelidade e Privacidade)

- **Função pura**: `unificar_certidoes(arquivos, ordem=None, cnpj=None) -> tuple[bytes, Relatorio]`
- **Preservação total**: usa `pypdf.PdfWriter.append(reader, import_outline=False)`. Não recomprime, não converte PDFs para imagem, não reescala e não adiciona capa, carimbo, numeração ou bookmarks.
- **Validação estrita**: rejeita PDFs criptografados (`CertidaoCriptografadaError`), corrompidos (`CertidaoCorrompidaError`) e divergência na soma de páginas (`ContagemDePaginasError`), indicando exatamente qual arquivo falhou.
- **Conversão seletiva**: converte somente `.jpg`/`.png` (via `img2pdf`) e `.docx` (via LibreOffice headless `soffice --headless --convert-to pdf`), marcando `convertido=True` no relatório. PDFs originais permanecem intactos.
- **Privacidade**: todo o processamento acontece dentro de uma única requisição em memória (`BytesIO`) ou em diretório temporário imediatamente removido ao final. Nenhuma certidão é salva no servidor ou em banco de dados, e o conteúdo dos documentos nunca é gravado em logs.
- **Nome de saída**: `CERTIDOES_UNIFICADAS_<CNPJ>_<AAAA-MM-DD>.pdf` (ou `CERTIDOES_UNIFICADAS.pdf` sem CNPJ).

---

## Suporte a `.docx` (LibreOffice opcional)

A conversão de arquivos `.docx` requer o **LibreOffice** instalado no sistema (`soffice` no `PATH`):

- **Linux (Debian/Ubuntu)**: `sudo apt-get install -y libreoffice-writer`
- **Windows / macOS**: instalar o LibreOffice e incluir o executável `soffice` no `PATH`.

Caso o LibreOffice não esteja instalado e um `.docx` seja enviado, o módulo lança `ConversaoDocxIndisponivelError` com uma mensagem clara orientando a instalação ou o envio em PDF.

---

## Executando os Testes (`pytest`)

```bash
pip install -r requirements.txt
pytest -v
```

Os testes em `tests/test_merge.py` usam `reportlab` e `Pillow` para validar contagem de páginas, ordem personalizada, PDF criptografado, arquivo corrompido, fidelidade binária do stream de conteúdo e `mediabox`, conversão de `.jpg` e tratamento de `.docx` sem LibreOffice.
