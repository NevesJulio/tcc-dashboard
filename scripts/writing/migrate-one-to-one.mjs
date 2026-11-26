import {copyFile,readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {resolve,join} from 'node:path';

const root=resolve(process.cwd(),'escrita');
const textDir=join(root,'textos');
const noteDir=join(root,'notas');
const reviewDir=join(root,'revisoes');
const stateDir=join(root,'.estado');

const exists=async path=>access(path).then(()=>true,()=>false);
const writeNew=async(path,text)=>{if(!await exists(path))await writeFile(path,text,'utf8');};
const copyNew=async(source,target)=>{if(await exists(source)&&!await exists(target))await copyFile(source,target);};
const read=path=>readFile(path,'utf8');

await Promise.all([textDir,noteDir,reviewDir,stateDir].map(path=>mkdir(path,{recursive:true})));

const defaultNotes=title=>`## [roteiro] Função desta seção\n\nEscreva apenas o conteúdo correspondente a **${title}**. Evite repetir conceitos desenvolvidos em outras seções; quando necessário, faça uma referência curta à seção apropriada.\n\n## [pendencia] Revisão objetiva\n\nMarque dúvidas no texto com \`TODO:\`. Antes de considerar a seção pronta, confira fatos, referências e a relação dela com o objetivo do trabalho.\n`;

function splitMarkdown(source,prefix){
  const matches=[...source.matchAll(/^##\s+(.+)$/gmu)];
  const sections=new Map();
  for(let i=0;i<matches.length;i++){
    const heading=matches[i][1].trim();
    if(!heading.startsWith(prefix))continue;
    const start=matches[i].index;
    const end=matches[i+1]?.index??source.length;
    sections.set(heading.slice(0,heading.indexOf(' ')),source.slice(start,end).trim()+'\n');
  }
  return sections;
}

function cleanPdfExtract(value){
  return value
    .replace(/^---\s*$/gmu,'')
    .replace(/^\s*\d+\s*$/gmu,'')
    .replace(/\n{4,}/gu,'\n\n')
    .trim();
}

function pdfSections(source,labels){
  const lines=source.split(/\r?\n/u);
  const starts=labels.map(label=>{
    const positions=[];
    lines.forEach((line,index)=>{if(line.trim()===label)positions.push(index);});
    return positions.at(-1)??-1;
  });
  const result=new Map();
  labels.forEach((label,index)=>{
    const start=starts[index];
    const later=starts.slice(index+1).filter(value=>value>start);
    const end=later.length?Math.min(...later):lines.length;
    const body=start>=0?cleanPdfExtract(lines.slice(start+1,end).join('\n')):'';
    result.set(label,`## ${label}\n\n${body}${body?'\n':''}`);
  });
  return result;
}

const methodology=splitMarkdown(await read(join(textDir,'metodologia.md')),'4.');
const results=splitMarkdown(await read(join(textDir,'resultados.md')),'5.');
const originalResults=new Map(results);
const under=(number,text)=>text.replace(new RegExp('^##\\s+'+number.replace('.','\\.')+'\\s+[^\\n]+','u'),match=>'### '+match.slice(3));
results.clear();
results.set('5.1',originalResults.get('5.1').replace(/^##\s+5\.1\s+[^\n]+/u,'## 5.1 Caracterização da base e dos rótulos'));
results.set('5.2',originalResults.get('5.2').replace(/^##\s+5\.2\s+[^\n]+/u,'## 5.2 Reconstrução e representação discreta pelo VQ-VAE'));
results.set('5.3','## 5.3 Evolução dos experimentos de tokenização\n');
results.set('5.4','## 5.4 Geração autoregressiva de uma derivação\n');
results.set('5.5','## 5.5 Geração independente das derivações\n');
results.set('5.6','## 5.6 Geração multiderivação condicionada por âncora\n');
results.set('5.7',originalResults.get('5.4').replace(/^##\s+5\.4\s+[^\n]+/u,'## 5.7 Desempenho do classificador validador'));
results.set('5.8',originalResults.get('5.5').replace(/^##\s+5\.5\s+[^\n]+/u,'## 5.8 Fidelidade diagnóstica dos ECGs sintéticos'));
results.set('5.9',[
  '## 5.9 Estudos de ablação e análise dos erros',
  under('5.3',originalResults.get('5.3')),
  under('5.6',originalResults.get('5.6')),
  under('5.7',originalResults.get('5.7'))
].join('\n\n'));
results.set('5.10',originalResults.get('5.8').replace(/^##\s+5\.8\s+[^\n]+/u,'## 5.10 Limitações'));
const pdf=await read(join(textDir,'manuscrito-pdf.md'));
const earlyLabels=[
  '1.1 Contextualização do eletrocardiograma','1.2 Problema de pesquisa','1.3 Hipótese e proposta','1.4 Contribuições do trabalho','1.5 Organização do trabalho',
  '2.1 Objetivo geral','2.2 Objetivos específicos',
  '3.1 O eletrocardiograma de 12 derivações e a prática clínica','3.2 Aprendizado profundo aplicado a sinais eletrocardiográficos','3.3 Autoencoders e representações latentes discretas','3.4 Transformers e modelagem autoregressiva','3.5 Aprendizado multimodal entre sinais e texto','3.6 Trabalhos relacionados e lacuna de pesquisa',
  '4. METODOLOGIA'
];
const early=pdfSections(pdf,earlyLabels);

const summaryStart=pdf.lastIndexOf('\nRESUMO\n');
const abstractStart=pdf.lastIndexOf('\nABSTRACT\n');
const introStart=pdf.lastIndexOf('\n1. INTRODUÇÃO\n');
const summary=summaryStart>=0&&abstractStart>summaryStart?cleanPdfExtract(pdf.slice(summaryStart+8,abstractStart)):'';
const abstract=abstractStart>=0&&introStart>abstractStart?cleanPdfExtract(pdf.slice(abstractStart+10,introStart)):'';

const topics=[
  ['resumo','Elementos pré-textuais','Resumo','manuscript',`# RESUMO\n\n${summary}\n`],
  ['abstract','Elementos pré-textuais','Abstract','manuscript',`# ABSTRACT\n\n${abstract}\n`],
  ...earlyLabels.slice(0,13).map(label=>{
    const number=label.split(' ')[0];
    const id=number.replace('.','-')+'-'+label.slice(number.length+1).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
    return [id,number.startsWith('1.')?'1 INTRODUÇÃO':number.startsWith('2.')?'2 OBJETIVOS':'3 REVISÃO BIBLIOGRÁFICA',label,'manuscript',early.get(label)];
  }),
  ...[...methodology.entries()].map(([number,text])=>[number.replace('.','-'),'4 METODOLOGIA',text.match(/^##\s+(.+)$/mu)?.[1]??number,'manuscript',text]),
  ...[...results.entries()].map(([number,text])=>[number.replace('.','-'),'5 RESULTADOS E DISCUSSÃO',text.match(/^##\s+(.+)$/mu)?.[1]??number,'manuscript',text]),
  ['6-1-sintese','6 CONCLUSÕES','6.1 Síntese dos resultados','manuscript','## 6.1 Síntese dos resultados\n'],
  ['6-2-contribuicoes','6 CONCLUSÕES','6.2 Contribuições','manuscript','## 6.2 Contribuições\n'],
  ['6-3-trabalhos-futuros','6 CONCLUSÕES','6.3 Trabalhos futuros','manuscript','## 6.3 Trabalhos futuros\n'],
  ['7-referencias','7 REFERÊNCIAS','7 Referências','manuscript','# 7 REFERÊNCIAS\n'],
  ['plano-revisao','Material de apoio','Plano de conclusão','support',null],
  ['mapa-evidencias','Material de apoio','Mapa dos experimentos e evidências','support',null],
  ['avaliacao-vqvae','Material de apoio','Dossiê: reconstrução do VQ-VAE','support',null],
  ['avaliacao-ecg-texto','Material de apoio','Dossiê: ECG→texto e round-trip','support',null],
  ['avaliacao-clinica','Material de apoio','Dossiê: validador e fidelidade','support',null],
  ['avaliacao-distribucional','Material de apoio','Dossiê: similaridade distribucional','support',null],
  ['geracao-autoregressiva','Material de apoio','Histórico da geração autorregressiva','support',null],
  ['fechamento-avaliativo','Material de apoio','Síntese crítica dos experimentos','support',null],
  ['comparacao-literatura','Material de apoio','Comparações com a literatura','support',null],
  ['manuscrito-pdf','Arquivo preservado','Transcrição integral do documento anterior','archive',null],
  ['ecg','Arquivo preservado','Rascunho anterior: ECG','archive',null],
  ['quantizacao','Arquivo preservado','Rascunho anterior: quantização','archive',null],
  ['vqvae','Arquivo preservado','Rascunho anterior: VQ-VAE','archive',null],
  ['transformers','Arquivo preservado','Rascunho anterior: Transformers','archive',null],
  ['metodologia','Arquivo preservado','Capítulo consolidado antes da divisão','archive',null],
  ['resultados','Arquivo preservado','Capítulo de resultados antes da divisão','archive',null]
];

for(const [id,,title,,text] of topics){
  if(text!=null)await writeNew(join(textDir,id+'.md'),text);
  await writeNew(join(noteDir,id+'.md'),defaultNotes(title));
}

const migratedConcepts=[
  ['ecg',topics.find(([id])=>id.startsWith('3-1-'))?.[0]],
  ['quantizacao',topics.find(([id])=>id.startsWith('3-3-'))?.[0]],
  ['vqvae',topics.find(([id])=>id.startsWith('3-3-'))?.[0]],
  ['transformers',topics.find(([id])=>id.startsWith('3-4-'))?.[0]]
].filter(([,target])=>target);
for(const [source,target] of migratedConcepts){
  await copyNew(join(noteDir,source+'.md'),join(noteDir,target+'.md'));
  await copyNew(join(reviewDir,source+'.md'),join(reviewDir,target+'.md'));
}

const structure=topics.map(([id,chapter,title,kind])=>({id,chapter,title,kind}));
await writeFile(join(root,'estrutura.json'),JSON.stringify(structure,null,2)+'\n','utf8');
await writeFile(resolve(process.cwd(),'writing-template/topics.json'),JSON.stringify(structure.filter(topic=>topic.kind==='manuscript'),null,2)+'\n','utf8');

console.log(`Migração concluída: ${structure.filter(t=>t.kind==='manuscript').length} seções do manuscrito, ${structure.filter(t=>t.kind==='support').length} materiais de apoio e ${structure.filter(t=>t.kind==='archive').length} arquivos preservados.`);
