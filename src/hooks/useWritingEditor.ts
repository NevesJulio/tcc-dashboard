import {useCallback,useEffect,useRef,useState} from 'react';
import type {WritingDocument,WritingDraft,WritingSession,WritingStatus} from '../types/writing';
import {parseWritingDraft} from '../utils/writing';
import {writingApi,WritingApiError,writingDownload} from '../utils/writingApi';

export function useWritingEditor(session:WritingSession,topicId:string){
  const [document,setDocument]=useState<WritingDocument|null>(null);
  const [text,setText]=useState('');const [status,setStatus]=useState<WritingStatus>('rascunho');
  const [saving,setSaving]=useState(false);const [message,setMessage]=useState('');const [storageError,setStorageError]=useState('');
  const [unknownDraft,setUnknownDraft]=useState<string|null>(null);const [recovery,setRecovery]=useState<WritingDraft|null>(null);const [conflict,setConflict]=useState<WritingDocument|null>(null);
  const [lastSaved,setLastSaved]=useState<string|null>(null);
  const baseRef=useRef<WritingDocument|null>(null);const valueRef=useRef({text:'',status:'rascunho' as WritingStatus});
  const busyRef=useRef(false);const reasonRef=useRef('save');const active=useRef(true);
  const key='ecglab-writing:'+session.workspaceId+':'+topicId;
  const persist=useCallback((value:{text:string;status:WritingStatus},revision?:string)=>{
    try{localStorage.setItem(key,JSON.stringify({schema:1,workspaceId:session.workspaceId,topicId,baseRevision:revision||baseRef.current?.revision||'',...value,updatedAt:new Date().toISOString()}));setStorageError('');}
    catch{setStorageError('A cópia de recuperação do navegador está indisponível. Baixe o Markdown se não conseguir salvar em disco.');}
  },[key,session.workspaceId,topicId]);
  function adopt(doc:WritingDocument){baseRef.current=doc;valueRef.current={text:doc.text,status:doc.status};setDocument(doc);setText(doc.text);setStatus(doc.status);}
  useEffect(()=>{
    active.current=true;let cancelled=false;
    writingApi<WritingDocument>('topics/'+topicId,session.token).then(doc=>{
      if(cancelled)return;adopt(doc);
      try{const raw=localStorage.getItem(key);const draft=parseWritingDraft(raw,session.workspaceId,topicId);if(raw&&!draft)setUnknownDraft(raw);else if(draft&&(draft.text!==doc.text||draft.status!==doc.status))setRecovery(draft);}catch{setStorageError('Não foi possível ler a recuperação do navegador. Os arquivos .md continuam no disco.');}
    }).catch(e=>{if(!cancelled)setMessage(e.message);});
    return()=>{cancelled=true;active.current=false;};
  },[key,session.token,session.workspaceId,topicId]);
  function edit(next:string,nextStatus=valueRef.current.status){const value={text:next,status:nextStatus};valueRef.current=value;setText(next);setStatus(nextStatus);persist(value);setMessage('');}
  const save=useCallback(async(against?:WritingDocument)=>{
    const base=against||baseRef.current;if(!base||busyRef.current)return false;
    const value={...valueRef.current};if(!against&&base.text===value.text&&base.status===value.status)return true;
    busyRef.current=true;setSaving(true);setMessage('');
    try{
      const saved=await writingApi<WritingDocument>('topics/'+topicId,session.token,{baseRevision:base.revision,...value,reason:reasonRef.current});
      baseRef.current=saved;reasonRef.current='save';
      if(!active.current)return false;
      setDocument(saved);setConflict(null);setLastSaved(new Date().toISOString());
      // Uma resposta antiga nunca substitui o texto digitado durante a requisição.
      if(valueRef.current.text===value.text&&valueRef.current.status===value.status){try{localStorage.removeItem(key);}catch{ /* A cópia existente continua recuperável. */ }}
      else persist(valueRef.current,saved.revision);
      return valueRef.current.text===value.text&&valueRef.current.status===value.status;
    }catch(e){if(active.current){if(e instanceof WritingApiError&&e.status===409&&e.current)setConflict(e.current);setMessage(e instanceof Error?e.message:'Não foi possível salvar.');}return false;}
    finally{busyRef.current=false;if(active.current)setSaving(false);}
  },[key,persist,session.token,topicId]);
  const dirty=Boolean(document&&(text!==document.text||status!==document.status));
  useEffect(()=>{if(!document||!dirty||conflict||recovery||saving||message||unknownDraft)return;const timeout=setTimeout(()=>{void save();},1600);return()=>clearTimeout(timeout);},[document,dirty,text,status,conflict,recovery,saving,save,message,unknownDraft]);
  useEffect(()=>{
    function unload(event:BeforeUnloadEvent){if(baseRef.current&&(baseRef.current.text!==valueRef.current.text||baseRef.current.status!==valueRef.current.status)){event.preventDefault();event.returnValue='';}}
    function shortcut(event:KeyboardEvent){if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();if(!conflict&&!recovery&&!unknownDraft)void save();}}
    window.addEventListener('beforeunload',unload);window.addEventListener('keydown',shortcut);
    return()=>{window.removeEventListener('beforeunload',unload);window.removeEventListener('keydown',shortcut);};
  },[save,conflict,recovery,unknownDraft]);
  useEffect(()=>{
    if(!document||conflict||recovery||unknownDraft)return;
    let cancelled=false;
    const interval=setInterval(async()=>{
      if(busyRef.current||!baseRef.current)return;
      try{const current=await writingApi<WritingDocument>('topics/'+topicId,session.token);if(cancelled||busyRef.current||!baseRef.current||current.revision===baseRef.current.revision)return;
        if(valueRef.current.text!==baseRef.current.text||valueRef.current.status!==baseRef.current.status){persist(valueRef.current);setConflict(current);setMessage('O arquivo mudou fora desta tela. Compare as versões antes de continuar.');}
        else adopt(current);
      }catch{ /* Salvamentos e tentativas manuais mostram falhas sem apagar o conteúdo. */ }
    },8000);
    return()=>{cancelled=true;clearInterval(interval);};
  },[document,conflict,recovery,unknownDraft,persist,session.token,topicId]);
  function archiveUnknownDraft(){if(!unknownDraft)return;writingDownload(unknownDraft,topicId+'-recuperacao-original.json','application/json');try{localStorage.setItem(key+':incompativel:'+Date.now(),unknownDraft);localStorage.removeItem(key);setUnknownDraft(null);}catch{setStorageError('Não foi possível arquivar a cópia antiga no navegador. Ela foi mantida sem alterações. Guarde o arquivo baixado antes de limpar manualmente o armazenamento.');}}
  function recoverDraft(){if(!recovery||!baseRef.current)return;const draft=recovery;setRecovery(null);edit(draft.text,draft.status);if(draft.baseRevision!==baseRef.current.revision)setConflict(baseRef.current);}
  function keepDisk(){if(recovery){writingDownload(recovery.text,topicId+'-rascunho-recuperado.md');setRecovery(null);try{localStorage.removeItem(key);}catch{}}}
  function useDisk(){if(!conflict)return;writingDownload(valueRef.current.text,topicId+'-antes-do-conflito.md');adopt(conflict);setConflict(null);setMessage('Versão do disco aberta. Seu texto anterior foi baixado em Markdown.');try{localStorage.removeItem(key);}catch{}}
  function replaceText(value:string,reason='restore'){reasonRef.current=reason;edit(value);}
  return {document,text,status,dirty,saving,message,storageError,recovery,unknownDraft,conflict,lastSaved,edit,save,recoverDraft,archiveUnknownDraft,keepDisk,useDisk,replaceText};
}
