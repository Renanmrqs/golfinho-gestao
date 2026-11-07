import { readFile } from 'node:fs/promises'
import ts from 'typescript'

// Carrega módulos TypeScript para testes sem adicionar dependências.
export async function modulo(caminho, substituicoes = []) {
  let codigo = await readFile(caminho, 'utf8')
  for (const [origem, destino] of substituicoes) codigo = codigo.replace(origem, destino)
  const { outputText } = ts.transpileModule(codigo, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
}
