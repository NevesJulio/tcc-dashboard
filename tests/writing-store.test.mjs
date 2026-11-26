import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm,symlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {initializeWriting,createWritingStore} from '../scripts/writing/store.mjs';
import {restoreWritingBackup,validateWritingBackup} from '../scripts/writing/restore.mjs';
import {writingPlugin} from '../scripts/writing/server.mjs';
const template=resolve('writing-template');
const topicId='3-3-autoencoders-e-representacoes-latentes-discretas';
async function fixture(t){const directory=await mkdtemp(join(tmpdir(),'tcc-writing-'));t.after(()=>rm(directory,{recursive:true,force:true}));const root=join(directory,'escrita');await initializeWriting(root,template);return {directory,root,store:createWritingStore(root)};}
const update=(base,text,status='rascunho')=>({baseRevision:base.revision,text,status});
test('reiniciar não substitui texto, notas, estrutura ou identidade da pasta',async t=>{
 const {root,store}=await fixture(t);const initial=await store.get(topicId);await store.save(initial.id,update(initial,'Meu texto original.'));await writeFile(join(root,'notas/'+topicId+'.md'),'Minhas notas pessoais.');const id=await readFile(join(root,'.workspace-id'),'utf8');await initializeWriting(root,template);assert.equal((await store.get(topicId)).text,'Meu texto original.');assert.equal((await store.get(topicId)).notes,'Minhas notas pessoais.');assert.equal(await readFile(join(root,'.workspace-id'),'utf8'),id);
});
test('salvamento cria versões anteriores e posteriores e permite recuperação sem apagar histórico',async t=>{
 const {store}=await fixture(t);const initial=await store.get(topicId);const one=await store.save(initial.id,update(initial,'Primeira versão.'));const two=await store.save(initial.id,update(one,'Segunda versão.','em-revisao'));await store.save(initial.id,{...update(two,one.text),reason:'restore'});const history=await store.history(initial.id);assert.ok(history.some(v=>v.text==='Primeira versão.'));assert.ok(history.some(v=>v.text==='Segunda versão.'));assert.ok(history.some(v=>v.reason==='Versão recuperada'));assert.equal(history.length,6);
});
test('versão desatualizada é recusada e o texto atual permanece intacto',async t=>{
 const {store}=await fixture(t);const base=await store.get(topicId);await store.save(base.id,update(base,'Texto da aba A'));await assert.rejects(store.save(base.id,update(base,'Texto da aba B')),error=>error.status===409&&error.extra.current.text==='Texto da aba A');assert.equal((await store.get(base.id)).text,'Texto da aba A');
});
test('dois salvamentos concorrentes da mesma revisão não se sobrepõem',async t=>{
 const {store}=await fixture(t);const base=await store.get(topicId);const results=await Promise.allSettled([store.save(base.id,update(base,'A')),store.save(base.id,update(base,'B'))]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.filter(r=>r.status==='rejected'&&r.reason.status===409).length,1);
});
test('edições externas em texto e notas provocam conflito e são preservadas',async t=>{
 const {root,store}=await fixture(t);const base=await store.get(topicId);await writeFile(join(root,'textos/'+topicId+'.md'),'Edição externa');await writeFile(join(root,'notas/'+topicId+'.md'),'Nota nova');await assert.rejects(store.save(base.id,update(base,'Texto antigo')),error=>error.status===409);const current=await store.get(base.id);assert.equal(current.text,'Edição externa');assert.equal(current.notes,'Nota nova');
});
test('proposta de revisão não altera o manuscrito até ser aceita',async t=>{
 const {root,store}=await fixture(t);await writeFile(join(root,'revisoes/'+topicId+'.md'),'Sugestão revisada');const current=await store.get(topicId);assert.equal(current.text,'');assert.equal(current.proposal,'Sugestão revisada');await store.save(current.id,{...update(current,current.proposal),reason:'proposal'});assert.equal((await store.get(current.id)).text,'Sugestão revisada');assert.ok((await store.history(current.id)).some(v=>v.reason==='Revisão aceita'));
});
test('backup recupera conteúdo e histórico numa pasta nova sem tocar no original',async t=>{
 const {directory,root,store}=await fixture(t);const base=await store.get(topicId);await store.save(base.id,update(base,'Texto com acentuação: representação.','revisado'));const raw=JSON.stringify(await store.backup());const restored=join(directory,'recuperado');await restoreWritingBackup(raw,restored,template);const other=createWritingStore(restored);assert.equal((await other.get(base.id)).text,(await store.get(base.id)).text);assert.equal((await other.get(base.id)).status,'revisado');assert.equal((await other.history(base.id)).length,2);assert.notEqual(await readFile(join(restored,'.workspace-id'),'utf8'),await readFile(join(root,'.workspace-id'),'utf8'));await assert.rejects(restoreWritingBackup(raw,root,template));assert.equal((await store.get(base.id)).text,'Texto com acentuação: representação.');
});
test('formato futuro não é migrado nem substituído silenciosamente',async t=>{
 const {root,store}=await fixture(t);await writeFile(join(root,'.schema.json'),'{"schema":99}');await assert.rejects(initializeWriting(root,template),error=>error.status===409);await assert.rejects(store.get('quantizacao'),error=>error.status===409);assert.equal(await readFile(join(root,'.schema.json'),'utf8'),'{"schema":99}');assert.throws(()=>validateWritingBackup('{"kind":"ecglab-writing","schema":99,"topics":[]}'));
});
test('caminhos desconhecidos, travessia e links simbólicos externos são recusados',async t=>{
 const {directory,root,store}=await fixture(t);await assert.rejects(store.get('../segredo'),error=>error.status===400);await assert.rejects(store.get('inexistente'),error=>error.status===404);const external=join(directory,'segredo.md');await writeFile(external,'Não ler nem escrever');await rm(join(root,'textos/'+topicId+'.md'));await symlink(external,join(root,'textos/'+topicId+'.md'));await assert.rejects(store.get(topicId),error=>error.status===400);assert.equal(await readFile(external,'utf8'),'Não ler nem escrever');
});
test('API local exige token, bloqueia outra origem e devolve conflito sem gravar',async t=>{
 const {directory}=await fixture(t);let middleware;writingPlugin(directory).configureServer({middlewares:{use(fn){middleware=fn;}}});
 async function request(path,options={}){let code=200,data;const headers={host:'127.0.0.1:5317',...options.headers};const req={url:'/__writing/'+path,method:options.method||'GET',headers,socket:{remoteAddress:options.remote||'127.0.0.1'},async *[Symbol.asyncIterator](){if(options.body)yield Buffer.from(JSON.stringify(options.body));}};const res={setHeader(){},set statusCode(value){code=value;},end(raw){data=JSON.parse(raw);}};await middleware(req,res,()=>{});return {code,data};}
 const session=await request('session');assert.equal(session.code,200);assert.equal((await request('topics/'+topicId)).code,403);assert.equal((await request('session',{headers:{origin:'https://example.com'}})).code,403);assert.equal((await request('session',{remote:'192.168.1.1'})).code,403);const headers={'x-writing-token':session.data.token,'content-type':'application/json'};const base=await request('topics/'+topicId,{headers});assert.equal(base.code,200);assert.equal((await request('topics/'+topicId,{method:'PUT',headers,body:update(base.data,'Escrita pela API')})).code,200);assert.equal((await request('topics/'+topicId,{method:'PUT',headers,body:update(base.data,'Versão velha')})).code,409);
});

test('rascunho não salvo do navegador é recuperado em tópico separado sem substituir o texto salvo',async t=>{
 const {directory,store}=await fixture(t);const base=await store.get(topicId);await store.save(base.id,update(base,'Texto salvo em disco'));const backup=await store.backup();backup.browserDrafts=[{topicId:base.id,raw:JSON.stringify({schema:1,text:'Parágrafo ainda não salvo'})}];const restored=join(directory,'com-rascunho');await restoreWritingBackup(JSON.stringify(backup),restored,template);const other=createWritingStore(restored);const list=await other.list();const extra=list.topics.find(t=>t.chapter==='Rascunhos recuperados');assert.ok(extra);assert.equal((await other.get(extra.id)).text,'Parágrafo ainda não salvo');assert.equal((await other.get(base.id)).text,'Texto salvo em disco');
});
