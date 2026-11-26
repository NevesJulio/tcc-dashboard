## [roteiro] Escrever para permitir reprodução

- Dados: origem, versão, seleção e separação dos conjuntos.
- Pré-processamento: filtros, normalização e segmentação.
- Modelos: arquitetura e configurações realmente usadas.
- Treinamento: perdas, otimizador, sementes e critério de escolha.
- Avaliação: métricas, comparação e limitações.

## [conceito] Configuração não é execução

Um YAML pode descrever uma possibilidade de experimento. Para afirmar que uma configuração foi executada, associe-a a logs, checkpoints e registros de resultados.

## [projeto] Manter uma trilha de evidências

Anote o hash do commit do repositório de modelos e os arquivos correspondentes. Este dashboard não contém todo o código de treinamento; precisamos consultar o repositório real para descrever a implementação.

## [pendencia] Evitar detalhes inventados

Deixe lacunas explícitas quando faltarem valores ou decisões. Uma indicação “confirmar” é preferível a um parâmetro plausível, mas não verificado.
