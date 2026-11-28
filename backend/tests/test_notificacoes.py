import secrets
import struct

import pytest
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from app.services.notificacoes import moeda_br
from app.services.webpush import (
    assinar_cabecalho_vapid,
    b64url_encode,
    criptografar_payload_aes128gcm,
    gerar_par_vapid,
    validar_endpoint_push,
)


def test_vapid_e_criptografia_rfc8291_decodificam_pelo_navegador():
    pub_vapid, priv_vapid = gerar_par_vapid()
    cabecalho = assinar_cabecalho_vapid(
        "https://fcm.googleapis.com/fcm/send/abc",
        pub_vapid,
        priv_vapid,
    )
    assert cabecalho.startswith("vapid t=")
    assert f", k={pub_vapid}" in cabecalho

    # Simula chave do navegador (User Agent) e descriptografa conforme RFC 8291
    ua_priv = ec.generate_private_key(ec.SECP256R1())
    ua_pub_bytes = ua_priv.public_key().public_bytes(
        serialization.Encoding.X962,
        serialization.PublicFormat.UncompressedPoint,
    )
    auth_secret = secrets.token_bytes(16)
    mensagem = b'{"titulo":"Renan gerou o fechamento","corpo":"Total: R$ 1.950,00"}'

    pacote = criptografar_payload_aes128gcm(
        mensagem,
        b64url_encode(ua_pub_bytes),
        b64url_encode(auth_secret),
    )

    salt = pacote[:16]
    (rs,) = struct.unpack(">I", pacote[16:20])
    idlen = pacote[20]
    assert rs == 4096 and idlen == 65
    as_pub_bytes = pacote[21 : 21 + idlen]
    cifrado = pacote[21 + idlen :]

    as_pub = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), as_pub_bytes)
    shared = ua_priv.exchange(ec.ECDH(), as_pub)
    ikm = HKDF(
        hashes.SHA256(),
        32,
        salt=auth_secret,
        info=b"WebPush: info\x00" + ua_pub_bytes + as_pub_bytes,
    ).derive(shared)
    cek = HKDF(hashes.SHA256(), 16, salt=salt, info=b"Content-Encoding: aes128gcm\x00").derive(ikm)
    nonce = HKDF(hashes.SHA256(), 12, salt=salt, info=b"Content-Encoding: nonce\x00").derive(ikm)

    decifrado = AESGCM(cek).decrypt(nonce, cifrado, None)
    assert decifrado.endswith(b"\x02")
    assert decifrado[:-1] == mensagem
    assert moeda_br(195000) == "R$ 1.950,00"


@pytest.mark.parametrize(
    "endpoint",
    [
        "http://fcm.googleapis.com/send/1",
        "https://localhost/push",
        "https://127.0.0.1/push",
        "https://192.168.0.10/push",
    ],
)
def test_bloqueia_endpoints_inseguros_ou_privados(endpoint):
    with pytest.raises(ValueError):
        validar_endpoint_push(endpoint)
