import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {initializeWriting} from './store.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
export function validateWritingBackup(raw){
  if(Buffer.byteLength(raw)>200_000_000)throw new Error('Backup maior que 200 MB.');
  const data=JSON.parse(raw);
  if(data?.kind!=='ecglab-writing'||data.schema!==1||!Array.isArray(data.topics)||data.topics.length>200)throw new Error('Backup de escrita inválido.');
  const ids=new Set();
  function document(doc){if(!doc||!/^[a-z0-9-]{1,80}$/.test(doc.id)||typeof doc.title!=='string'||typeof doc.chapter!=='string'||typeof doc.text!=='string'||doc.text.length>2_000_000||typeof doc.notes!=='string'||typeof doc.proposal!=='string'||!['rascunho','em-revisao','revisado'].includes(doc.status))throw new Error('Documento inválido no backup.');}
  for(const entry of data.topics){document(entry.document);if(ids.has(entry.document.id)||!Array.isArray(entry.history))throw new Error('Tópico duplicado ou histórico inválido.');ids.add(entry.document.id);for(const version of entry.history){document(version);if(version.id!==entry.document.id||!/^[a-zA-Z0-9-]+$/.test(version.versionId)||typeof version.createdAt!=='string'||typeof version.reason!=='string')throw new Error('Versão inválida no backup.');}}
  if(data.browserDrafts!==undefined&&(!Array.isArray(data.browserDrafts)||data.browserDrafts.length>200||data.browserDrafts.some(d=>!d||!/^[a-z0-9-]{1,80}$/.test(d.topicId)||typeof d.raw!=='string')))throw new Error('Rascunhos de recuperação inválidos.');
  return data;
}
export async function restoreWritingBackup(raw,destination,template){
  const data=validateWritingBackup(raw);
  // Rascunhos ainda só no navegador viram tópicos separados; não substituem o salvo em disco.
  const topics=[...data.topics];
  for(const draft of data.browserDrafts||[]){
    let value;try{value=JSON.parse(draft.raw);}catch{value=null;}
    const original=data.topics.find(entry=>entry.document.id===draft.topicId)?.document;
    const text=typeof value?.text==='string'?value.text:'```json\n'+draft.raw+'\n```';
    if(text===original?.text)continue;
    if(topics.length>=200)break; // A cópia bruta continua preservada no arquivo de recuperação.
    topics.push({document:{id:'recuperado-'+randomUUID().slice(0,8),title:'Rascunho recuperado · '+(original?.title||draft.topicId),chapter:'Rascunhos recuperados',text,notes:'## [pendencia] Conferir este rascunho\n\nEste texto veio da recuperação do navegador. Compare-o com o tópico original antes de incorporar trechos. O original foi mantido separadamente.\n',proposal:'',status:'rascunho'},history:[]});
  }
  // A pasta precisa ser nova. A recuperação nunca substitui um manuscrito existente.
  await mkdir(destination,{recursive:false});
  await writeFile(join(destination,'estrutura.json'),JSON.stringify(topics.map(({document:d})=>({id:d.id,title:d.title,chapter:d.chapter})),null,2));
  await initializeWriting(destination,template);
  for(const {document:d,history} of topics){
    await writeFile(join(destination,'textos',d.id+'.md'),d.text);
    await writeFile(join(destination,'notas',d.id+'.md'),d.notes);
    await writeFile(join(destination,'revisoes',d.id+'.md'),d.proposal);
    await writeFile(join(destination,'.estado',d.id+'.json'),JSON.stringify(d.status));
    await mkdir(join(destination,'.historico',d.id),{recursive:true});
    for(const version of history)await writeFile(join(destination,'.historico',d.id,version.versionId+'.json'),JSON.stringify(version,null,2),{flag:'wx'});
  }
  if(data.browserDrafts?.length)await writeFile(join(destination,'.rascunhos-do-navegador.json'),JSON.stringify(data.browserDrafts,null,2));
  return destination;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.argv[2])throw new Error('Uso: npm run escrita:restaurar -- "/caminho/arquivo.writing-backup.json"');
  const folder='restaurado-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8);
  const parent=join(root,'backups-escrita');await mkdir(parent,{recursive:true});
  await restoreWritingBackup(await readFile(process.argv[2],'utf8'),join(parent,folder),join(root,'writing-template'));
  console.log('Recuperação concluída em uma pasta nova. O manuscrito original não foi modificado.\nPara abrir: npm run escrita -- --pasta backups-escrita/'+folder);
}
