import base64
import ipaddress
import json
import secrets
import struct
import time
import urllib.error
import urllib.parse
import urllib.request

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF


def b64url_encode(dados: bytes) -> str:
    return base64.urlsafe_b64encode(dados).rstrip(b"=").decode("ascii")


def b64url_decode(texto: str) -> bytes:
    limpo = texto.strip()
    padding = "=" * ((4 - len(limpo) % 4) % 4)
    return base64.urlsafe_b64decode(limpo + padding)


def gerar_par_vapid() -> tuple[str, str]:
    privada = ec.generate_private_key(ec.SECP256R1())
    publica_bytes = privada.public_key().public_bytes(
        serialization.Encoding.X962,
        serialization.PublicFormat.UncompressedPoint,
    )
    privada_pem = privada.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    ).decode("ascii")
    return b64url_encode(publica_bytes), privada_pem


def validar_endpoint_push(endpoint: str) -> str:
    partes = urllib.parse.urlsplit(endpoint.strip())
    if partes.scheme != "https" or not partes.hostname or partes.username or partes.password:
        raise ValueError("Endpoint de notificação inválido; exige HTTPS.")
    host = partes.hostname.lower()
    if host in {"localhost", "127.0.0.1", "::1"} or host.endswith((".local", ".internal")):
        raise ValueError("Host local não permitido para endpoint de notificação.")
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise ValueError("Endereço IP privado não permitido para endpoint de notificação.")
    except ValueError as erro:
        if "privado" in str(erro):
            raise
    return f"{partes.scheme}://{partes.netloc}"


def assinar_cabecalho_vapid(
    endpoint: str,
    chave_publica: str,
    chave_privada_pem: str,
    sub: str = "mailto:contato@golfinhogestao.app",
) -> str:
    audiencia = validar_endpoint_push(endpoint)
    privada = serialization.load_pem_private_key(chave_privada_pem.encode("ascii"), password=None)
    if not isinstance(privada, ec.EllipticCurvePrivateKey):
        raise ValueError("Chave VAPID incompatível.")

    header = b64url_encode(
        json.dumps({"typ": "JWT", "alg": "ES256"}, separators=(",", ":")).encode()
    )
    claims = b64url_encode(
        json.dumps(
            {"aud": audiencia, "exp": int(time.time()) + 43200, "sub": sub},
            separators=(",", ":"),
        ).encode()
    )
    entrada = f"{header}.{claims}".encode("ascii")
    der_sig = privada.sign(entrada, ec.ECDSA(hashes.SHA256()))
    r, s = decode_dss_signature(der_sig)
    assinatura = b64url_encode(r.to_bytes(32, "big") + s.to_bytes(32, "big"))
    return f"vapid t={header}.{claims}.{assinatura}, k={chave_publica}"


def criptografar_payload_aes128gcm(
    mensagem_utf8: bytes,
    p256dh_b64: str,
    auth_b64: str,
    salt: bytes | None = None,
) -> bytes:
    ua_public_bytes = b64url_decode(p256dh_b64)
    auth_secret = b64url_decode(auth_b64)
    if len(ua_public_bytes) != 65 or ua_public_bytes[0] != 0x04 or len(auth_secret) != 16:
        raise ValueError("Chaves da inscrição Web Push inválidas.")

    ua_public_key = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), ua_public_bytes)
    as_private = ec.generate_private_key(ec.SECP256R1())
    as_public_bytes = as_private.public_key().public_bytes(
        serialization.Encoding.X962,
        serialization.PublicFormat.UncompressedPoint,
    )
    ecdh_secret = as_private.exchange(ec.ECDH(), ua_public_key)
    salt_efetivo = salt if salt is not None else secrets.token_bytes(16)

    ikm = HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=auth_secret,
        info=b"WebPush: info\x00" + ua_public_bytes + as_public_bytes,
    ).derive(ecdh_secret)
    cek = HKDF(
        algorithm=hashes.SHA256(),
        length=16,
        salt=salt_efetivo,
        info=b"Content-Encoding: aes128gcm\x00",
    ).derive(ikm)
    nonce = HKDF(
        algorithm=hashes.SHA256(),
        length=12,
        salt=salt_efetivo,
        info=b"Content-Encoding: nonce\x00",
    ).derive(ikm)

    cifrado = AESGCM(cek).encrypt(nonce, mensagem_utf8 + b"\x02", None)
    cabecalho = salt_efetivo + struct.pack(">I", 4096) + b"\x41" + as_public_bytes
    return cabecalho + cifrado


def enviar_push_http(
    endpoint: str,
    p256dh: str,
    auth: str,
    payload: dict,
    chave_publica: str,
    chave_privada_pem: str,
) -> int:
    autorizacao = assinar_cabecalho_vapid(endpoint, chave_publica, chave_privada_pem)
    texto = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    corpo = criptografar_payload_aes128gcm(texto, p256dh, auth)

    req = urllib.request.Request(
        endpoint,
        data=corpo,
        method="POST",
        headers={
            "Authorization": autorizacao,
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            "Content-Length": str(len(corpo)),
            "TTL": "86400",
            "Urgency": "high",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=6) as resp:
            return int(resp.status)
    except urllib.error.HTTPError as erro:
        return int(erro.code)
    except Exception:
        return 0
