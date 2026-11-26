export interface Researcher { id:string; name:string; institution:string; country:string; city:string; areas:string[]; tags:string[]; bio:string; relevance:string; score?:number; website:string; image?:string; lattes?:string; links?:{label:string;url:string}[]; verifiedOn?:string }
export interface Evaluation { favorite:boolean; notes:string }
export type Evaluations = Record<string, Evaluation>;
export type TaskStatus = 'A fazer' | 'Em andamento' | 'Concluído';
export type TaskPriority = 'Crítica' | 'Alta' | 'Normal';
export interface Task { id:string; title:string; category:string; status:TaskStatus; priority?:TaskPriority; deadline?:string; description?:string; items?:string[]; url?:string }
export interface DocumentLink { title:string; category:string; description:string; url:string|null }
export type Page = 'overview'|'committee'|'documents'|'experiments'|'timeline'|'about'|'mural'|'writing';
