import { isPlatformBrowser } from '@angular/common';
import { computed, DestroyRef, inject, PLATFORM_ID } from '@angular/core';
import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { Auth } from '../../core/auth';
import { WorkspaceContext } from '../../core/workspace-context';
import { apiMessage } from '../../data/catalog-api';
import { QuoteApi, QuotePage, QuoteSummary } from '../../data/quote-api';

interface QuoteListState {rows:QuoteSummary[];nextCursor:string|null;asOf:string;previousPages:QuotePage[];scope:string;busy:boolean;errorText:string;clock:number}
export const QuoteListStore=signalStore(
  withState<QuoteListState>(()=>({rows:[],nextCursor:null,asOf:'',previousPages:[],scope:'',busy:false,errorText:'',clock:Date.now()})),
  withComputed((store,workspace=inject(WorkspaceContext),auth=inject(Auth),platform=inject(PLATFORM_ID))=>{
    const scoped=()=>{store.clock();return isPlatformBrowser(platform)&&auth.available&&!!workspace.activeOrganizationId()&&store.scope()===`${workspace.sessionVersion()}:${workspace.activeOrganizationId()}`;};
    return {quotes:computed(()=>scoped()?store.rows():[]),error:computed(()=>scoped()?store.errorText():''),hasNext:computed(()=>scoped()&&!!store.nextCursor()),hasPrevious:computed(()=>scoped()&&store.previousPages().length>0),pageNumber:computed(()=>scoped()?store.previousPages().length+1:1)};
  }),
  withMethods((store,api=inject(QuoteApi),workspace=inject(WorkspaceContext),auth=inject(Auth),platform=inject(PLATFORM_ID))=>{
    let generation=0;let lastAttempt:{mode:'initial'|'next';cursor?:string;scope:string}|undefined;
    const scopeKey=()=>`${workspace.sessionVersion()}:${workspace.activeOrganizationId()}`;
    const allowed=()=>isPlatformBrowser(platform)&&auth.available&&!!workspace.activeOrganizationId();
    const reset=()=>{generation++;lastAttempt=undefined;patchState(store,{rows:[],nextCursor:null,asOf:'',previousPages:[],scope:'',busy:false,errorText:''});};
    async function fetchPage(mode:'initial'|'next',cursor?:string) {
      if(!allowed()){reset();return;}
      const scope=scopeKey();const current=++generation;
      const before:QuotePage={quotes:store.rows(),nextCursor:store.nextCursor(),asOf:store.asOf()};
      const history=store.previousPages();lastAttempt={mode,cursor,scope};
      const clear=mode==='initial'||store.scope()!==scope;
      patchState(store,{scope,busy:true,errorText:'',...(clear ? {rows:[],nextCursor:null,asOf:'',previousPages:[]} : {})});
      const valid=()=>current===generation&&allowed()&&scopeKey()===scope;
      try {
        const page=await api.list(cursor);
        if(valid()){patchState(store,{rows:page.quotes,nextCursor:page.nextCursor,asOf:page.asOf,previousPages:mode==='next'?[...history,before]:[]});lastAttempt=undefined;}
      } catch(error) {
        if(valid()) {
          const denied=[401,403].includes((error as {status?:number}).status ?? 0);
          if(denied)lastAttempt={mode:'initial',scope};
          patchState(store,{errorText:apiMessage(error),...(denied?{rows:[],nextCursor:null,asOf:'',previousPages:[]}: {})});
        }
      } finally {if(current===generation)patchState(store,{busy:false});}
    }
    return {reset,load:()=>fetchPage('initial'),next:()=>!store.busy()&&store.hasNext()?fetchPage('next',store.nextCursor()!):Promise.resolve(),
      previous(){if(store.busy()||!store.hasPrevious())return;generation++;lastAttempt=undefined;const pages=store.previousPages();const page=pages.at(-1)!;patchState(store,{rows:page.quotes,nextCursor:page.nextCursor,asOf:page.asOf,previousPages:pages.slice(0,-1),errorText:''});},
      retry:()=>lastAttempt&&lastAttempt.scope===scopeKey()&&!store.busy()?fetchPage(lastAttempt.mode,lastAttempt.cursor):fetchPage('initial')};
  }),
  withHooks({onInit(store){if(isPlatformBrowser(inject(PLATFORM_ID))){const timer=setInterval(()=>patchState(store,{clock:Date.now()}),1000);inject(DestroyRef).onDestroy(()=>clearInterval(timer));}},onDestroy(store){store.reset();}}),
);
