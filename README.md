# ECG Lab · TCC Research Dashboard

Aplicação estática em português para acompanhar pesquisa em representações discretas de ECG com VQ-VAE e Transformers. React, TypeScript, Vite, Tailwind CSS e Lucide. Sem backend, autenticação ou serviços de dados.

## Executar

Requer Node.js 22 e npm.

```bash
npm ci
npm run dev
```

Abra o endereço mostrado pelo Vite, incluindo `/tcc-dashboard/`. Para verificar a versão de produção:

```bash
npm test
npm run build
npm run preview
```

## Funcionalidades

- Visão geral com marcos sugeridos, tarefas e candidatos.
- Diretório de oito pesquisadores: busca, filtros por país e área, ordenação por afinidade editorial ou nome, favoritos, perfil e notas.
- Comparação de dois a quatro pesquisadores.
- Documentos configuráveis, registros ilustrativos de experimentos, tarefas com prioridade, prazo, instruções e status editável, e introdução técnica com pipeline visual.
- Tema claro/escuro persistente e navegação responsiva acessível.
- Exportação e importação conjunta de avaliações e tarefas em JSON, com validação e confirmação antes de substituir dados.

## Editar conteúdo

- `src/data/researchers.ts`: todos os perfis, áreas, links e pontuação editorial para ordenação. Informações fornecidas pelo autor, sem verificação independente. Confirme afiliações e a relação indicada com vq-wav2vec antes de usar esses dados formalmente. Cidades não verificadas ficam como “A confirmar”. As fotos fornecidas pelo autor ficam em `public/images/researchers/`. O campo opcional `image` contém o caminho relativo (por exemplo, `images/researchers/Steffen-Schneider.jpeg`), sem `public/` e sem barra inicial. O componente considera automaticamente o caminho do GitHub Pages. Se a foto estiver ausente ou falhar, mostra as iniciais. Para trocar uma foto, substitua o arquivo ou atualize esse campo.
- `src/data/project.ts`: título, autor, orientador, documentos, tarefas iniciais e experimentos. Substitua `url: null` por URLs reais. Documentos sem endereço não geram links quebrados.
- Experimentos são exemplos de planejamento, sem métricas fabricadas. Substitua ou estenda os registros e seus tipos para incluir resultados reais.
- `src/types/index.ts`: contratos de dados.
- `src/styles/index.css`: design, responsividade e temas.
- `src/components/`: cartões e modal reutilizáveis.

Os status iniciais e o estado do projeto são sugestões a confirmar. O painel não contém prazos ou atualizações científicas inventados. Para ocultar conteúdo público, remova entradas nos arquivos de dados e revise a página correspondente antes de publicar.

## Dados locais e compartilhamento

Favoritos, notas, tarefas e tema são armazenados em `localStorage`, por navegador e origem. Não são sincronizados com o orientador. Limpar os dados do navegador remove esse estado. Exporte regularmente pelo botão **Exportar JSON** nas páginas de banca e cronograma.

Para trocar avaliações, envie o arquivo exportado manualmente. O destinatário escolhe **Importar**, revisa a confirmação e pode exportar seus dados atuais antes de substituí-los. A importação substitui avaliações e status; não faz mesclagem. Aceita versão 1 e arquivos de até 1 MB. Não edite IDs de pesquisadores ou tarefas em arquivos de intercâmbio. Quando a lista oficial cresce, o dashboard preserva os status de IDs ainda existentes e acrescenta as tarefas novas com o status inicial. Títulos, prazos e instruções importados não substituem o conteúdo oficial do código.

## Candidatura Max Planck e primeira versão do TCC

A página **Cronograma e tarefas** contém um plano local para a candidatura MPSCog 2027 e para concluir a primeira versão do TCC. Os requisitos foram conferidos nas páginas oficiais em 24/11/2026, mas o portal de candidatura continua sendo a fonte final. O prazo oficial registrado é 1º de dezembro de 2026; o painel recomenda submissão interna até 30 de novembro.

O repositório é público. Não adicione CV, passaporte, históricos, certificados, cartas, dados de referees ou o Personal Statement ao código. Os cartões registram apenas o procedimento. Status e avaliações ficam no `localStorage` e devem ser exportados regularmente.

O site será público. Não inclua dados confidenciais, credenciais, registros de pacientes ou conteúdo privado no código ou nos arquivos compartilhados. Links para Google Docs não concedem acesso e o painel não incorpora seu conteúdo.

## Publicar no GitHub Pages

1. Crie o repositório `nevesjulio/tcc-dashboard` e envie estes arquivos para a branch `main`, incluindo `package-lock.json`.
2. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions**.
3. O workflow `.github/workflows/deploy.yml` executa instalação, testes e build, e publica o artefato de `dist/` em cada push para `main`. Também pode ser iniciado manualmente em Actions.
4. Após a execução, a URL esperada é `https://nevesjulio.github.io/tcc-dashboard/`.

Não são necessários secrets ou variáveis de ambiente. O `base` do Vite é `/tcc-dashboard/`; altere `vite.config.ts` se mudar o nome do repositório. A navegação usa fragmentos (`#/committee`), permitindo abrir links internos e recarregar páginas no GitHub Pages sem configurar fallback de servidor.

Publicação não é executada automaticamente pelo ambiente local: é necessário enviar os arquivos ao repositório e ativar Pages.

## Mural de fotos

O mural, a apresentação e o slide PNG mostram **somente fotos**, sem títulos, legendas visíveis, frases, bordas ou espaços. A composição preenche a área 16:9, inclusive a última linha. As imagens são recortadas ao centro para preencher suas células. **Apresentar** oculta o painel; Esc sai. **Baixar slide PNG** gera um arquivo 1920 × 1080.

### Publicar fotos a cada push

1. Coloque os arquivos JPG, JPEG, PNG ou WebP em `public/images/mural/` (subpastas também são aceitas).
2. Para definir a ordem sem configuração adicional, use nomes como `01-familia.jpg`, `02-amigos.jpg`.
3. Faça commit e push normalmente:

```bash
git add .
git commit -m "Atualiza fotos do mural"
git push
```

O build descobre as imagens automaticamente e as inclui no site. **Não é necessário cadastrar cada foto em TypeScript.** Para remover uma foto publicada, retire o arquivo da pasta e faça outro commit/push. Depois de alterar a pasta durante o desenvolvimento, reinicie `npm run dev` para regenerar a lista. O manifesto `src/data/muralPhotos.generated.json` é gerado antes de dev/build/test e não deve ser editado ou versionado. O workflow existente já executa esse processo com `npm run build`.

### Levar as fotos do navegador ao projeto

**Adicionar fotos locais** cria rascunhos no navegador, sem acesso ao seu Git ou ao disco do projeto. Para publicá-los:

1. Na página, clique em **Backup do mural**.
2. No terminal da pasta do projeto, execute:

```bash
npm run mural:import -- "/caminho/para/ecglab-mural-backup.json"
```

3. Faça commit e push como acima.

O comando extrai as fotos do backup para `public/images/mural/` e registra sua ordem em `photos.json`. Não apaga arquivos já existentes. Reimportar o mesmo backup reutiliza os mesmos arquivos. Essas fotos passam a ser públicas após o push/deploy. Fotografias já publicadas não ficam duplicadas nos rascunhos importados desse mesmo backup. Novas imagens publicadas são incorporadas mesmo quando há um mural local salvo; fotos de arquivos removidos do projeto deixam de aparecer após o deploy, exceto cópias independentes salvas como rascunho.

As fotos locais são reduzidas para até 1.600 px, salvas em IndexedDB e ficam disponíveis no mesmo navegador, perfil e endereço. **Backup do mural** guarda as imagens e a ordem. **Restaurar backup** valida e pede confirmação antes de substituir a cópia local. Backups antigos continuam aceitos, mas suas frases e legendas não aparecem no mural. Limpar os dados do navegador remove os rascunhos. O backup do mural é independente das avaliações da banca.

## Atualizar o catálogo da pesquisa

Para reler as configurações do repositório local do TCC:

```bash
npm run research:sync -- "/home/julio-neves/Área de trabalho/TCC/VQ-VAE-ECG-main"
```

O comando atualiza `src/data/research-catalog.json`, exibido na aba Experimentos.
Exporta somente nomes e caminhos relativos das configurações em `configs/experiments/`;
não lê exames, laudos nem checkpoints. A lista é uma fotografia da última sincronização,
não uma consulta em tempo real. Para atualizar o site, publique as alterações pelo fluxo
normal de commit e push para `main`.

Os quatro cartões destacados em `src/data/project.ts` descrevem configurações reais,
mas sua existência não comprova execução. Métricas ainda não são importadas.

## Pesquisadores e candidatura Max Planck

A seção **Pesquisadores** reúne os candidatos à banca e os três fellows em consideração
para a candidatura Max Planck. Use os filtros **Banca do TCC** e **Candidatura Max Planck**,
ou o atalho na visão geral. A busca aceita nome, instituição, cidade, área e tag, sem
diferenciar acentos. Os filtros combinam com país, área e favoritos.

Os perfis ficam em `src/data/researchers.ts`. O campo `tags` permite que um pesquisador
pertença a mais de uma lista; `links` contém atalhos rotulados para fontes, grupos e
publicações. A tag de candidatura representa a seleção pessoal do autor. Os vínculos
institucionais são descritos individualmente. `verifiedOn` registra a consulta das fontes.
Favoritos e notas continuam locais e compatíveis com os arquivos JSON anteriores.

## Ateliê de escrita local

Execute `npm run escrita` e abra `http://127.0.0.1:5317/tcc-dashboard/#/writing`. Esse modo usa somente seu computador e inclui uma pequena API de arquivos no servidor de desenvolvimento; não depende de um serviço remoto. O site de produção continua estático. A área de escrita só aparece nesse comando e não é publicada no GitHub Pages.

A interface tem capítulos à esquerda, editor Markdown no centro e notas coloridas à direita. **Ler** formata títulos, listas, tabelas e equações (`$...$` e `$$...$$`). **Revisão** compara seu texto com uma proposta separada. O ateliê usa tema escuro independentemente do tema do painel. No celular, as notas ficam acima do editor e podem ser recolhidas.

### Arquivos e colaboração

O primeiro início cria a pasta local `escrita/` sem substituir arquivos existentes:

- `estrutura.json`: tópicos e capítulos (IDs únicos com letras minúsculas, números e hífens).
- `textos/<id>.md`: sua escrita, fonte principal do manuscrito.
- `notas/<id>.md`: apoio de estudo e escrita. Seções `## [conceito]`, `## [roteiro]`, `## [projeto]` e `## [pendencia]` viram cartões coloridos.
- `revisoes/<id>.md`: propostas de revisão. Não substituem seu texto até você aceitar no editor.
- `.historico/<id>/`: cópias dos conteúdos antes e depois dos salvamentos.
- `.estado/`: etapa de cada tópico.

Peça aqui na conversa para eu ler um tópico, completar notas ou preparar uma revisão. Posso editar esses arquivos locais; a interface verifica alterações externas a cada 8 segundos. O editor **não tem IA conectada automaticamente**. As notas iniciais são orientações de escrita e estudo, com fontes primárias para VQ-VAE e Transformers; não certificam os detalhes do seu código nem inventam resultados experimentais. Confirme a implementação no repositório de modelos antes de descrevê-la como realizada.

Para acrescentar um tópico, adicione sua entrada em `escrita/estrutura.json` e reinicie o ateliê. O início cria apenas os arquivos que faltam; nunca redefine o que você já escreveu.

### Como seu progresso é protegido

1. Cada mudança tenta guardar uma cópia de recuperação no navegador, associada ao identificador desta pasta de trabalho e ao tópico.
2. Após uma pausa na digitação, o texto é salvo no `.md`; **Salvar agora** ou Ctrl/Cmd+S fazem o mesmo imediatamente.
3. Cada salvamento envia o hash da versão aberta. Se outra aba ou um editor externo tiver alterado o arquivo, a gravação é recusada com conflito. As duas versões aparecem para comparação.
4. O histórico preserva cópias antes e depois de cada salvamento. Recuperar uma versão cria outra versão, sem apagar o histórico existente.
5. Ao reabrir um tópico com rascunho não salvo, você escolhe recuperá-lo ou baixar uma cópia e manter o disco. Uma resposta de salvamento nunca substitui caracteres digitados enquanto a requisição estava em andamento.

Se o servidor cair ou o disco não puder ser gravado, a tela mostra o erro e mantém o texto. Baixe o Markdown antes de sair se não conseguir salvar. A recuperação do navegador pode falhar se seu armazenamento estiver bloqueado ou cheio; a interface avisa. Não existe garantia contra pane do disco, exclusão manual ou limpeza de todas as cópias: faça backup fora do computador.

### Backup e restauração sem substituir o original

**Backup completo**, na interface, tenta salvar o tópico aberto antes de baixar textos, notas, propostas e histórico. Se houver conflito ou salvamento pendente, pede sua atenção antes de continuar. Também inclui eventuais cópias de recuperação de outros tópicos presentes nesse navegador. Pelo terminal, `npm run escrita:backup` cria um arquivo em `backups-escrita/`. Copie esses arquivos regularmente para outro dispositivo ou um armazenamento privado escolhido por você.

Para recuperar:

```bash
npm run escrita:restaurar -- "/caminho/arquivo.writing-backup.json"
```

O comando valida o formato e cria uma **pasta nova** dentro de `backups-escrita/`; nunca sobrescreve `escrita/`. Ele mostra o comando `npm run escrita -- --pasta backups-escrita/restaurado-...` para abrir a cópia. Feche o ateliê anterior antes de abrir outra pasta na mesma porta. Rascunhos de navegador incluídos no backup são recuperados em tópicos separados, sem substituir a versão salva; sua cópia bruta fica também em `.rascunhos-do-navegador.json`.

### GitHub Pages e Git

`escrita/`, `backups-escrita/` e arquivos `*.writing-backup.json` estão no `.gitignore`. O build público não importa os textos nem inclui o editor local. O servidor de desenvolvimento também bloqueia acesso direto às pastas privadas pelos caminhos de arquivos do Vite. Os templates sem conteúdo pessoal em `writing-template/` são a única parte de estudo incluída no código-fonte.

Atualizar o dashboard ou publicar no Pages **não sincroniza nem substitui seu manuscrito**. O histórico de escrita em disco é independente do Git do dashboard. Se quiser versionar o manuscrito remotamente, use um repositório privado separado e uma rotina de backup explícita; não remova os bloqueios deste repositório público para isso. Antes de qualquer migração de formato, exporte um backup e preserve a pasta antiga. Não execute limpeza ou restauração destrutiva do Git sobre seus arquivos privados.
