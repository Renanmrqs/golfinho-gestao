from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import EventoContaPagar, EventoDespesa, EventoFechamento, Perfil
from app.schemas.historico import FiltroModuloHistorico, ItemHistoricoPublico


def listar_eventos(
    db: Session,
    modulo: FiltroModuloHistorico = "todos",
    limite: int = 50,
) -> list[ItemHistoricoPublico]:
    itens: list[ItemHistoricoPublico] = []

    if modulo in ("todos", "fechamentos"):
        linhas = db.execute(
            select(EventoFechamento, Perfil.nome)
            .join(Perfil, Perfil.id == EventoFechamento.perfil_id)
            .order_by(EventoFechamento.ocorrido_em.desc(), EventoFechamento.id.desc())
            .limit(limite)
        ).all()
        for evento, nome in linhas:
            itens.append(
                ItemHistoricoPublico(
                    id=evento.id,
                    modulo="fechamentos",
                    registro_id=evento.fechamento_id,
                    acao=evento.acao,
                    perfil_id=evento.perfil_id,
                    perfil_nome=nome,
                    ocorrido_em=evento.ocorrido_em,
                    antes=evento.antes,
                    depois=evento.depois,
                )
            )

    if modulo in ("todos", "despesas"):
        linhas = db.execute(
            select(EventoDespesa, Perfil.nome)
            .join(Perfil, Perfil.id == EventoDespesa.perfil_id)
            .order_by(EventoDespesa.ocorrido_em.desc(), EventoDespesa.id.desc())
            .limit(limite)
        ).all()
        for evento, nome in linhas:
            itens.append(
                ItemHistoricoPublico(
                    id=evento.id,
                    modulo="despesas",
                    registro_id=evento.despesa_id,
                    acao=evento.acao,
                    perfil_id=evento.perfil_id,
                    perfil_nome=nome,
                    ocorrido_em=evento.ocorrido_em,
                    antes=evento.antes,
                    depois=evento.depois,
                )
            )

    if modulo in ("todos", "contas"):
        linhas = db.execute(
            select(EventoContaPagar, Perfil.nome)
            .join(Perfil, Perfil.id == EventoContaPagar.perfil_id)
            .order_by(EventoContaPagar.ocorrido_em.desc(), EventoContaPagar.id.desc())
            .limit(limite)
        ).all()
        for evento, nome in linhas:
            itens.append(
                ItemHistoricoPublico(
                    id=evento.id,
                    modulo="contas",
                    registro_id=evento.conta_id,
                    acao=evento.acao,
                    perfil_id=evento.perfil_id,
                    perfil_nome=nome,
                    ocorrido_em=evento.ocorrido_em,
                    antes=evento.antes,
                    depois=evento.depois,
                )
            )

    itens.sort(key=lambda item: (item.ocorrido_em, item.id.int), reverse=True)
    return itens[:limite]
