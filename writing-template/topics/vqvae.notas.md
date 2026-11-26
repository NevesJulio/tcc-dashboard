## [conceito] Codificar, quantizar e reconstruir

O VQ-VAE aprende representações discretas usando um codificador, uma etapa de quantização e um decodificador. Descreva a função de cada parte e o que é reconstruído.

A quantização exige cuidado no treinamento: confira na fonte e no seu código como os gradientes e as atualizações do codebook são tratados. Não confunda a formulação original com a variante EMA.

[Fonte primária: Neural Discrete Representation Learning](https://arxiv.org/abs/1711.00937).

## [roteiro] O que o leitor precisa encontrar

- Um diagrama com entrada, representação, quantização e saída.
- A definição da função de perda realmente utilizada.
- As dimensões e a redução temporal da arquitetura implementada.
- A diferença entre configuração da arquitetura e configuração do treinamento.

## [projeto] Anotar evidências antes de redigir

Registre o caminho do arquivo de configuração, a versão do código e o identificador de cada experimento. Confira o que foi de fato executado.

## [pendencia] Separar reconstrução e utilidade

Uma boa reconstrução não demonstra, sozinha, que a representação funciona para todas as tarefas posteriores. Defina como cada objetivo será avaliado.
