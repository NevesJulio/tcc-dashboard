import type {WritingDraft} from '../types/writing';
export function parseWritingDraft(raw:string|null,workspaceId:string,topicId:string):WritingDraft|null {
  if(!raw)return null;
  try{const draft=JSON.parse(raw);if(draft.schema!==1||draft.workspaceId!==workspaceId||draft.topicId!==topicId||typeof draft.baseRevision!=='string'||typeof draft.text!=='string'||typeof draft.updatedAt!=='string'||!['rascunho','em-revisao','revisado'].includes(draft.status))return null;return draft;}catch{return null;}
}
export function writingNotes(markdown:string):{kind:string;title:string;body:string}[]{
  const sections=markdown.split(/^## /m).filter(Boolean);
  return sections.map(section=>{const newline=section.indexOf('\n');const heading=(newline<0?section:section.slice(0,newline)).trim();const match=heading.match(/^\[(conceito|roteiro|projeto|pendencia)\]\s*(.*)$/);return {kind:match?.[1]||'conceito',title:match?.[2]||heading.replace(/^#+\s*/,''),body:newline<0?'':section.slice(newline+1).trim()};});
}
