import type {Evaluations,Task,TaskStatus} from '../types';
import {researchers} from '../data/researchers';
import {initialTasks} from '../data/project';
export function exportData(evaluations:Evaluations,tasks:Task[]){const blob=new Blob([JSON.stringify({version:1,evaluations,tasks},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='ecg-lab-avaliacoes.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function mergeTasks(value:unknown):Task[]{
if(!Array.isArray(value))throw Error('Lista de tarefas inválida.');
const statuses:TaskStatus[]=['A fazer','Em andamento','Concluído'];const ids=new Set<string>();const saved=new Map<string,TaskStatus>();
for(const task of value as Task[]){if(!task||typeof task.id!=='string'||ids.has(task.id)||!statuses.includes(task.status))throw Error('Tarefa inválida no arquivo.');if(!initialTasks.some(item=>item.id===task.id))throw Error('Tarefa desconhecida no arquivo.');ids.add(task.id);saved.set(task.id,task.status);}
return initialTasks.map(task=>({...task,status:saved.get(task.id)??task.status}));
}
export function parseImport(raw:string):{evaluations:Evaluations;tasks:Task[]}{
const data=JSON.parse(raw);if(!data||data.version!==1||!data.evaluations||typeof data.evaluations!=='object'||Array.isArray(data.evaluations)||!Array.isArray(data.tasks))throw Error('Formato inválido. Use um arquivo exportado pelo ECG Lab.');
const evaluations:Evaluations={};for(const [id,value]of Object.entries(data.evaluations)){const v=value as {favorite?:unknown;notes?:unknown};if(!researchers.some(r=>r.id===id)||!v||typeof v.favorite!=='boolean'||typeof v.notes!=='string'||v.notes.length>20000)throw Error('Avaliação inválida no arquivo.');evaluations[id]={favorite:v.favorite,notes:v.notes};}
return {evaluations,tasks:mergeTasks(data.tasks)};
}
