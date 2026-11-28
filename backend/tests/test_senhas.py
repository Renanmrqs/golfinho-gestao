import pytest

from app.senhas import gerar_hash, verificar_senha


def test_hash_tem_salt_e_verifica_sem_armazenar_senha():
    senha = "senha-ficticia-de-teste"
    primeiro = gerar_hash(senha)
    assert primeiro != gerar_hash(senha)
    assert senha not in primeiro
    assert verificar_senha(senha, primeiro)
    assert not verificar_senha("outra-senha-ficticia", primeiro)


@pytest.mark.parametrize("valor", ["", "scrypt-v1$a$b", "outro$a$b", "scrypt-v1$!!!$!!!"])
def test_hash_invalido_nao_autoriza(valor):
    assert not verificar_senha("senha-ficticia-de-teste", valor)


def test_senha_curta_nao_pode_ser_configurada():
    assert verificar_senha("123456", gerar_hash("123456"))
    with pytest.raises(ValueError):
        gerar_hash("curta")
