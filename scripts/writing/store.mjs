import {readFile,writeFile,mkdir,readdir,rename,lstat,realpath,open,unlink} from 'node:fs/promises';
import {join,resolve,dirname,relative,isAbsolute} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const stages=['rascunho','em-revisao','revisado'];
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export class WritingError extends Error{constructor(status,message,extra={}){super(message);this.status=status;this.extra=extra;}}
async function optional(path,fallback=''){try{return await readFile(path,'utf8');}catch(error){if(error.code==='ENOENT')return fallback;throw error;}}
async function exclusiveFile(path,content){try{await writeFile(path,content,{flag:'wx'});}catch(error){if(error.code!=='EEXIST')throw error;}}
async function atomicWrite(path,content){const temp=path+'.'+randomUUID()+'.tmp';try{await writeFile(temp,content,{flag:'wx'});await rename(temp,path);}finally{await unlink(temp).catch(()=>{});}}
export async function initializeWriting(root,template){
  await mkdir(root,{recursive:true});
  const schema=JSON.parse(await optional(join(root,'.schema.json'),'{"schema":1}'));
  if(schema.schema!==1)throw new WritingError(409,'Formato de escrita incompatível. Nenhum arquivo foi migrado. Preserve a pasta e exporte uma cópia com a versão compatível.');
  await exclusiveFile(join(root,'.schema.json'),JSON.stringify({schema:1}));
  for(const dir of ['textos','notas','revisoes','.historico','.estado'])await mkdir(join(root,dir),{recursive:true});
  await exclusiveFile(join(root,'.workspace-id'),randomUUID());
  await exclusiveFile(join(root,'estrutura.json'),await readFile(join(template,'topics.json'),'utf8'));
  const topics=JSON.parse(await readFile(join(root,'estrutura.json'),'utf8'));
  for(const topic of topics){
    if(!/^[a-z0-9-]{1,80}$/.test(topic.id))throw new Error('ID inválido na estrutura de escrita.');
    await exclusiveFile(join(root,'textos',topic.id+'.md'),'');
    const notes=await optional(join(template,'topics',topic.id+'.notas.md'),'## [roteiro] Antes de escrever\n\nDefina a ideia central deste tópico e os pontos que o leitor precisa compreender.\n\n## [pendencia] Referências\n\nAssocie cada afirmação técnica às fontes consultadas. Não trate hipóteses como resultados.\n');
    await exclusiveFile(join(root,'notas',topic.id+'.md'),notes);
  }
  // Um encerramento inesperado pode deixar uma trava. Só a arquiva se o processo não existir mais.
  const lockPath=join(root,'.save.lock');
  try{const lock=JSON.parse(await readFile(lockPath,'utf8'));if(Number.isInteger(lock.pid)&&lock.pid>0){try{process.kill(lock.pid,0);}catch(error){if(error.code==='ESRCH')await rename(lockPath,join(root,'.historico','trava-interrompida-'+randomUUID()+'.json'));}}}catch(error){if(error.code!=='ENOENT'&&!(error instanceof SyntaxError))throw error;}
}
export function createWritingStore(root,displayRoot='escrita'){
  root=resolve(root);let queue=Promise.resolve();
  async function safe(path){
    const target=resolve(root,path);const rel=relative(root,target);
    if(rel.startsWith('..')||isAbsolute(rel))throw new WritingError(400,'Caminho inválido.');
    const realRoot=await realpath(root);
    let current=target;
    for(;;){try{const stat=await lstat(current);if(stat.isSymbolicLink())throw new WritingError(400,'Links simbólicos não são aceitos na pasta de escrita.');const actual=await realpath(current);const r=relative(realRoot,actual);if(r.startsWith('..')||isAbsolute(r))throw new WritingError(400,'Arquivo fora da pasta de escrita.');break;}catch(error){if(error.code!=='ENOENT')throw error;current=dirname(current);}}
    return target;
  }
  async function catalog(){const schema=JSON.parse(await optional(await safe('.schema.json'),'{"schema":1}'));if(schema.schema!==1)throw new WritingError(409,'Formato de escrita incompatível; arquivos preservados.');const entries=JSON.parse(await readFile(await safe('estrutura.json'),'utf8'));if(!Array.isArray(entries)||entries.length>200)throw new WritingError(400,'Estrutura de tópicos inválida.');const ids=new Set();for(const t of entries){if(!/^[a-z0-9-]{1,80}$/.test(t?.id)||ids.has(t.id)||typeof t.title!=='string'||typeof t.chapter!=='string')throw new WritingError(400,'Tópico inválido na estrutura.');ids.add(t.id);}return entries;}
  async function topic(id){if(!/^[a-z0-9-]{1,80}$/.test(id))throw new WritingError(400,'Tópico inválido.');const t=(await catalog()).find(t=>t.id===id);if(!t)throw new WritingError(404,'Tópico não encontrado.');return t;}
  async function get(id){const info=await topic(id);const text=await optional(await safe('textos/'+id+'.md'));const notes=await optional(await safe('notas/'+id+'.md'));const proposal=await optional(await safe('revisoes/'+id+'.md'));let status=await optional(await safe('.estado/'+id+'.json'),'"rascunho"');status=JSON.parse(status);if(!stages.includes(status))status='rascunho';const content={text,notes,proposal,status};return {...info,...content,revision:hash(content),path:displayRoot+'/textos/'+id+'.md'};}
  async function snapshot(document,reason){const directory=await safe('.historico/'+document.id);await mkdir(directory,{recursive:true});const versionId=new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();const version={schema:1,versionId,createdAt:new Date().toISOString(),reason,...document};await writeFile(await safe('.historico/'+document.id+'/'+versionId+'.json'),JSON.stringify(version,null,2),{flag:'wx'});return version;}
  async function save(id,input){
    const operation=queue.catch(()=>{}).then(async()=>{
      if(typeof input?.text!=='string'||input.text.length>2_000_000||typeof input.baseRevision!=='string'||!stages.includes(input.status))throw new WritingError(400,'Texto ou versão inválida.');
      // Uma trava também impede dois servidores locais de gravarem simultaneamente.
      let lock;const lockPath=await safe('.save.lock');
      try{lock=await open(lockPath,'wx');}catch(error){if(error.code==='EEXIST')throw new WritingError(423,'Outro salvamento está em andamento. Aguarde e tente novamente.');throw error;}
      try{
        await lock.writeFile(JSON.stringify({pid:process.pid,createdAt:new Date().toISOString()}));
        const current=await get(id);
        if(current.revision!==input.baseRevision)throw new WritingError(409,'Este arquivo mudou desde a abertura. Nenhum texto foi sobrescrito.',{current});
        if(current.text===input.text&&current.status===input.status)return current;
        await snapshot(current,'Antes do salvamento');
        // Confere novamente após criar a cópia de segurança, inclusive para edições externas.
        const checked=await get(id);if(checked.revision!==current.revision)throw new WritingError(409,'O arquivo foi editado por fora durante o salvamento.',{current:checked});
        await atomicWrite(await safe('textos/'+id+'.md'),input.text);
        await atomicWrite(await safe('.estado/'+id+'.json'),JSON.stringify(input.status));
        const saved=await get(id);await snapshot(saved,input.reason==='restore'?'Versão recuperada':input.reason==='proposal'?'Revisão aceita':'Salvamento');
        return saved;
      }finally{await lock.close();await unlink(lockPath);}
    });queue=operation;return operation;
  }
  async function history(id){await topic(id);const path=await safe('.historico/'+id);let files;try{files=await readdir(path);}catch(error){if(error.code==='ENOENT')return [];throw error;}const versions=await Promise.all(files.filter(f=>/^[a-zA-Z0-9-]+\.json$/.test(f)).map(async f=>JSON.parse(await readFile(await safe('.historico/'+id+'/'+f),'utf8'))));return versions.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
  async function backup(){const topics=await catalog();return {kind:'ecglab-writing',schema:1,workspaceId:(await readFile(await safe('.workspace-id'),'utf8')).trim(),exportedAt:new Date().toISOString(),topics:await Promise.all(topics.map(async t=>({document:await get(t.id),history:await history(t.id)})))};}
  async function list(){const topics=await catalog();const documents=await Promise.all(topics.map(t=>get(t.id)));return {workspaceId:(await readFile(await safe('.workspace-id'),'utf8')).trim(),topics:documents.map(({text,notes,proposal,...t})=>({...t,words:text.trim()?text.trim().split(/\s+/u).length:0,hasProposal:Boolean(proposal.trim())}))};}
  return {get,save,history,backup,list};
}
