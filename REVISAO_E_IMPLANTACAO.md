# Revisão e implantação

## Alterações incluídas

- A Fábrica de Frações Equivalentes aceita frações impróprias, até três inteiros, inclusive nos desafios aleatórios.
- As representações em círculos usam um inteiro de área fixa: mudar o denominador muda o número de setores, não o tamanho do inteiro. A regra é compartilhada pelos ambientes que usam esse componente.
- O Comparador aceita valores impróprios e ajusta a reta numérica para mostrar mais de um inteiro.
- A Oficina de Adição e Subtração e o Laboratório da Multiplicação têm demonstrações animadas, com reprodução, pausa, avanço, retorno e reinício. A adição/subtração permite também acompanhar as etapas na forma algébrica.
- Foi acrescentado o ambiente Frações Próprias, Impróprias e Aparentes, com exemplos interativos, classificação, círculos do mesmo tamanho, reta numérica, explicação animada e exercício de verificação.
- A navegação, os números dos ambientes e a coleção de medalhas foram atualizados para 11 ambientes.

## Como publicar

Este pacote contém o projeto-fonte corrigido; ele não publica alterações no endereço Base44 por conta própria. Para que o site ao vivo mude, aplique o projeto à aplicação existente no Base44 e faça o deploy pelo fluxo dessa aplicação, preservando as configurações atuais do app.

A compilação local foi concluída, mas o ambiente desta revisão não tinha `VITE_BASE44_APP_ID`. O próprio processo de build avisa que chamadas à API Base44 falharão sem essa configuração. Por isso, o `dist` local não deve ser publicado como site estático separado; faça o build/deploy no ambiente Base44 que já conhece o ID e a URL da aplicação.

## Verificações

- Testes automatizados: 66 aprovados.
- Build de produção: concluído. A saída avisou sobre a configuração Base44 ausente no ambiente local e sobre o tamanho de um bundle já existente.
