from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.models import ConfiguracaoPush, Fechamento, InscricaoPush, Perfil
from app.schemas.notificacoes import SalvarInscricaoPush
from app.services.webpush import (
    b64url_decode,
    enviar_push_http,
    gerar_par_vapid,
    validar_endpoint_push,
)


def moeda_br(centavos: int) -> str:
    inteiro = centavos // 100
    fracao = centavos % 100
    milhar = f"{inteiro:,}".replace(",", ".")
    return f"R$ {milhar},{fracao:02d}"


def obter_ou_criar_vapid(db: Session) -> ConfiguracaoPush:
    atual = db.get(ConfiguracaoPush, 1)
    if atual is not None:
        return atual
    publica, privada_pem = gerar_par_vapid()
    db.execute(
        pg_insert(ConfiguracaoPush)
        .values(id=1, chave_publica=publica, chave_privada_pem=privada_pem)
        .on_conflict_do_nothing(index_elements=["id"])
    )
    db.commit()
    criada = db.get(ConfiguracaoPush, 1)
    assert criada is not None
    return criada


def registrar_inscricao(db: Session, dados: SalvarInscricaoPush, perfil_id: UUID) -> None:
    endpoint = dados.endpoint.strip()
    validar_endpoint_push(endpoint)
    p256dh = dados.keys.p256dh.strip()
    auth = dados.keys.auth.strip()
    try:
        pub = b64url_decode(p256dh)
        segredo = b64url_decode(auth)
    except Exception as erro:
        raise ValueError("Chaves criptográficas da inscrição inválidas.") from erro
    if len(pub) != 65 or pub[0] != 0x04 or len(segredo) != 16:
        raise ValueError("Tamanho inválido nas chaves da inscrição Web Push.")

    existente = db.scalar(select(InscricaoPush).where(InscricaoPush.endpoint == endpoint))
    if existente is None:
        db.add(
            InscricaoPush(
                endpoint=endpoint,
                p256dh=p256dh,
                auth=auth,
                perfil_id=perfil_id,
            )
        )
    else:
        existente.p256dh = p256dh
        existente.auth = auth
        existente.perfil_id = perfil_id
        existente.atualizado_em = datetime.now(UTC)
    db.commit()


def remover_inscricao(db: Session, endpoint: str) -> None:
    db.execute(delete(InscricaoPush).where(InscricaoPush.endpoint == endpoint.strip()))
    db.commit()


def disparar_para_inscricoes(
    db: Session,
    inscricoes: list[InscricaoPush],
    payload: dict,
) -> int:
    if not inscricoes:
        return 0
    vapid = obter_ou_criar_vapid(db)
    alvos = [(i.id, i.endpoint, i.p256dh, i.auth) for i in inscricoes]

    def _enviar(item: tuple[UUID, str, str, str]) -> tuple[UUID, int]:
        id_insc, endpoint, p256dh, auth = item
        status = enviar_push_http(
            endpoint=endpoint,
            p256dh=p256dh,
            auth=auth,
            payload=payload,
            chave_publica=vapid.chave_publica,
            chave_privada_pem=vapid.chave_privada_pem,
        )
        return id_insc, status

    with ThreadPoolExecutor(max_workers=min(4, len(alvos))) as pool:
        resultados = list(pool.map(_enviar, alvos))

    expirados = [id_insc for id_insc, status in resultados if status in (404, 410)]
    if expirados:
        db.execute(delete(InscricaoPush).where(InscricaoPush.id.in_(expirados)))
        db.commit()

    return sum(1 for _, status in resultados if 200 <= status < 300)


def enviar_teste(db: Session, perfil: Perfil, endpoint: str | None = None) -> int:
    consulta = select(InscricaoPush)
    if endpoint:
        consulta = consulta.where(InscricaoPush.endpoint == endpoint.strip())
    else:
        consulta = consulta.where(InscricaoPush.perfil_id == perfil.id)
    inscricoes = list(db.scalars(consulta).all())
    payload = {
        "titulo": "Golfinho Gestão · Alertas ativos!",
        "corpo": (
            f"Tudo certo, {perfil.nome}! Você receberá um aviso quando um fechamento for salvo."
        ),
        "url": "/fechamentos",
        "tag": "golfinho-teste-push",
    }
    return disparar_para_inscricoes(db, inscricoes, payload)


def notificar_fechamento_salvo(
    db: Session,
    fechamento: Fechamento,
    perfil: Perfil,
    editado: bool = False,
) -> None:
    try:
        inscricoes = list(db.scalars(select(InscricaoPush)).all())
        if not inscricoes:
            return
        data_br = fechamento.data.strftime("%d/%m/%Y")
        verbo = "atualizou o fechamento" if editado else "gerou o fechamento"
        payload = {
            "titulo": f"{perfil.nome} {verbo} de {data_br}",
            "corpo": f"Total registrado: {moeda_br(fechamento.total_centavos)}",
            "url": "/fechamentos",
            "tag": f"fechamento-{fechamento.data.isoformat()}",
        }
        disparar_para_inscricoes(db, inscricoes, payload)
    except Exception:
        db.rollback()
