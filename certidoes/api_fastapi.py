"""
Endpoint FastAPI pronto para uso (`POST /certidoes/unificar`) em memória, sem banco de dados.
Execute com: uvicorn certidoes.api_fastapi:app --host 0.0.0.0 --port 8000
"""

from __future__ import annotations

import base64
import io
import json
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from .merge import CertidaoMergeError, unificar_certidoes

MAX_ARQUIVOS = 8

app = FastAPI(title="Tirador de Certidões — GELIC / GoiásFomento")


@app.post("/certidoes/unificar")
async def rota_unificar_certidoes(
    files: Annotated[list[UploadFile], File(description="Até 8 certidões (PDF, JPG, PNG ou DOCX)")],
    cnpj: Annotated[str | None, Form()] = None,
    ordem: Annotated[str | None, Form()] = None,
) -> StreamingResponse:
    if not files:
        raise HTTPException(status_code=400, detail="Envie ao menos 1 arquivo.")
    if len(files) > MAX_ARQUIVOS:
        raise HTTPException(
            status_code=400,
            detail=f"Limite máximo de {MAX_ARQUIVOS} arquivos por requisição.",
        )

    entradas: list[tuple[str, bytes]] = []
    for arquivo in files:
        conteudo = await arquivo.read()
        entradas.append((arquivo.filename or "certidao.pdf", conteudo))

    ordem_lista: list[int] | None = None
    if ordem:
        try:
            ordem_lista = json.loads(ordem)
        except json.JSONDecodeError as exc:
            raise HTTPException(
                status_code=400, detail="Parâmetro 'ordem' deve ser uma lista JSON de índices."
            ) from exc

    try:
        pdf_bytes, relatorio = unificar_certidoes(entradas, ordem=ordem_lista, cnpj=cnpj)
    except CertidaoMergeError as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "error": str(exc),
                "tipoErro": type(exc).__name__,
                "arquivo": exc.arquivo,
            },
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    relatorio_b64 = base64.b64encode(
        json.dumps(relatorio.to_dict(), ensure_ascii=False).encode("utf-8")
    ).decode("ascii")

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{relatorio.nome_arquivo_saida}"',
            "X-Merge-Report": relatorio_b64,
            "Cache-Control": "no-store",
        },
    )
