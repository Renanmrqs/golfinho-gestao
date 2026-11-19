"""Senha da instalação: scrypt da biblioteca padrão; nunca armazenar senha em texto."""

import base64
import hashlib
import secrets
from getpass import getpass


def gerar_hash(senha: str) -> str:
    if not 12 <= len(senha) <= 256:
        raise ValueError("Use uma senha entre 12 e 256 caracteres.")
    salt = secrets.token_bytes(16)
    digest = _derivar(senha, salt)
    return "scrypt-v1$" + base64.b64encode(salt).decode() + "$" + base64.b64encode(digest).decode()


def _derivar(senha: str, salt: bytes) -> bytes:
    return hashlib.scrypt(
        senha.encode(), salt=salt, n=32768, r=8, p=3, dklen=32, maxmem=128 * 1024 * 1024
    )


def verificar_senha(senha: str, codificado: str) -> bool:
    try:
        versao, salt, digest = codificado.split("$")
        salt_bytes = base64.b64decode(salt, validate=True)
        digest_bytes = base64.b64decode(digest, validate=True)
        if versao != "scrypt-v1" or len(salt_bytes) != 16 or len(digest_bytes) != 32:
            return False
        return secrets.compare_digest(_derivar(senha, salt_bytes), digest_bytes)
    except (ValueError, TypeError):
        return False


def main() -> None:
    senha = getpass("Senha da instalação (mínimo 12 caracteres): ")
    if senha != getpass("Repita a senha: "):
        raise SystemExit("Senhas diferentes. Nada alterado.")
    try:
        print("Adicione ao backend/.env local (não envie ao Git):")
        print("ACCESS_PASSWORD_HASH='" + gerar_hash(senha) + "'")
    except ValueError as erro:
        raise SystemExit(str(erro)) from None


if __name__ == "__main__":
    main()
