## [conceito] Relações entre elementos da sequência

A arquitetura Transformer usa mecanismos de atenção para modelar relações entre elementos de uma sequência. Ao explicar seu modelo, identifique a sequência de entrada, a saída e a informação de posição.

[Fonte primária: Vaswani et al., Attention Is All You Need](https://arxiv.org/abs/1706.03762).

## [roteiro] Não escrever “um Transformer” sem especificar

- Qual sequência entra: ECG, texto ou ambas?
- A tarefa é classificação, geração ou reconstrução condicionada?
- Qual informação fica disponível em cada passo?
- Como são representadas posição e modalidade?

## [projeto] Atenção cruzada e condicionamento

Se houver atenção cruzada, explique de onde vêm as consultas, chaves e valores no modelo implementado. Se a geração for causal, descreva a máscara efetivamente aplicada. Confirme essas decisões no código.

## [pendencia] Limites das afirmações

Os resultados do artigo original não são resultados deste TCC. Cite a arquitetura como fundamentação e apresente seus próprios experimentos separadamente.
