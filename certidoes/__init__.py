"""Pacote de utilitários de certidões — GELIC / GoiásFomento."""

from .merge import (
    CertidaoCorrompidaError,
    CertidaoCriptografadaError,
    ContagemDePaginasError,
    ConversaoDocxIndisponivelError,
    FRASE_FIDELIDADE,
    ItemRelatorio,
    Relatorio,
    gerar_nome_saida,
    identificar_tipo_certidao,
    unificar_certidoes,
)

__all__ = [
    "CertidaoCorrompidaError",
    "CertidaoCriptografadaError",
    "ContagemDePaginasError",
    "ConversaoDocxIndisponivelError",
    "FRASE_FIDELIDADE",
    "ItemRelatorio",
    "Relatorio",
    "gerar_nome_saida",
    "identificar_tipo_certidao",
    "unificar_certidoes",
]
