## [conceito] O que está sendo quantizado?

O codificador produz vetores contínuos. A quantização associa cada vetor a uma entrada de um conjunto finito de vetores aprendidos: o **codebook**. O índice escolhido pode ser tratado como um token.

Um vetor latente, uma entrada do codebook e o índice dessa entrada são objetos diferentes. Explique essa distinção antes de descrever a sequência de tokens.

[Leitura primária: van den Oord et al., Neural Discrete Representation Learning](https://arxiv.org/abs/1711.00937).

## [roteiro] Um caminho para o seu parágrafo

- Apresente o problema de representar sinais contínuos por um vocabulário finito.
- Defina vetor latente, codebook, índice e sequência.
- Explique a escolha da entrada mais próxima.
- Relacione tamanho do vocabulário, reconstrução e modelagem posterior como questões a investigar.

Pergunta de verificação: **o token guarda uma amplitude do ECG ou o índice de uma representação aprendida?**

## [projeto] Conectar com a implementação real

No repositório de modelos, confirme a dimensão dos embeddings, o número de entradas e a regra de atualização. Diferencie configurações planejadas de experimentos executados.

O painel registra configurações, mas isso não comprova os detalhes do treinamento. Antes de escrever “utilizou-se”, localize o arquivo e o resultado correspondentes.

## [pendencia] Não antecipar resultados

Não conclua que um vocabulário maior é melhor sem comparação experimental. Registre a configuração usada e reserve conclusões para os resultados.
