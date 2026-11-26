export class WritingApiError extends Error{constructor(public status:number,message:string,public current?:import('../types/writing').WritingDocument){super(message);}}
export async function writingApi<T>(path:string,token?:string,body?:unknown):Promise<T>{
  let response:Response;
  try{response=await fetch('/__writing/'+path,{method:body?'PUT':'GET',cache:'no-store',headers:{...(token?{'X-Writing-Token':token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});}catch{throw new WritingApiError(0,'Sem conexão com o servidor local. Seu rascunho continua disponível nesta tela.');}
  const data=await response.json();if(!response.ok)throw new WritingApiError(response.status,data.error||'Falha ao acessar os arquivos.',data.current);return data as T;
}
export function writingDownload(text:string,filename:string,type='text/markdown;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([text],{type}));const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
