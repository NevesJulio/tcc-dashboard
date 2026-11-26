export type WritingStatus='rascunho'|'em-revisao'|'revisado';
export type WritingTopicKind='manuscript'|'support'|'archive';
export interface WritingTopic {id:string;chapter:string;title:string;kind?:WritingTopicKind;revision:string;status:WritingStatus;words:number;hasProposal:boolean;path:string}
export interface WritingDocument {id:string;chapter:string;title:string;kind?:WritingTopicKind;text:string;notes:string;proposal:string;status:WritingStatus;revision:string;path:string}
export interface WritingVersion extends WritingDocument {schema:number;versionId:string;createdAt:string;reason:string}
export interface WritingSession {workspaceId:string;token:string;topics:WritingTopic[]}
export interface WritingDraft {schema:1;workspaceId:string;topicId:string;baseRevision:string;text:string;status:WritingStatus;updatedAt:string}
