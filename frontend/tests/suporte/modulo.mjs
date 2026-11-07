import { readFile } from 'node:fs/promises'
import ts from 'typescript'

// Carrega módulos TypeScript para testes sem adicionar dependências.
export async function modulo(caminho, substituicoes = []) {
  let codigo = await readFile(caminho, 'utf8')
  for (const [origem, destino] of substituicoes) codigo = codigo.replace(origem, destino)
  const { outputText } = ts.transpileModule(codigo, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  let resolvido = outputText
  // Resolve também serviços relacionados, como despesas derivadas de contas pagas.
  for (const match of outputText.matchAll(/from\s+(['"])(\.[^'"]+)\1/g)) {
    const destino = await modulo(new URL(`${match[2]}.ts`, caminho))
    resolvido = resolvido.replace(match[0], `from ${JSON.stringify(destino)}`)
  }
  return `data:text/javascript;base64,${Buffer.from(resolvido).toString('base64')}`
}
