import { PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Auth } from '../../core/auth';
import { WorkspaceContext } from '../../core/workspace-context';
import { QuoteApi, QuotePage, QuoteSummary } from '../../data/quote-api';
import { QuoteListStore } from './quote-list.store';

const row=(id:string):QuoteSummary=>({quoteId:id,issuedAt:'2026-12-03T10:00:00.000Z',catalogId:'oficina',version:1,totalMinor:'12345678901234567890',currency:'MXN',currencyExponent:2});
const page=(id:string,nextCursor:string|null=null):QuotePage=>({quotes:[row(id)],nextCursor,asOf:'2026-12-03T12:00:00.000Z'});
describe('QuoteListStore privacy and paging',()=>{
  let signedIn=signal(true);let workspace={activeOrganizationId:signal('org-a'),sessionVersion:signal(0)};
  beforeEach(()=>{signedIn=signal(true);workspace={activeOrganizationId:signal('org-a'),sessionVersion:signal(0)};TestBed.configureTestingModule({providers:[QuoteListStore,{provide:Auth,useValue:{get available(){return signedIn();}}},{provide:WorkspaceContext,useValue:workspace}]});});
  it('moves forward with the cursor and restores a previous immutable page without refetching it',async()=>{
    const list=vi.fn().mockResolvedValueOnce(page('first','next-page')).mockResolvedValueOnce(page('second'));
    TestBed.configureTestingModule({providers:[{provide:QuoteApi,useValue:{list}}]});const store=TestBed.inject(QuoteListStore);
    await store.load();await store.next();expect(store.quotes()[0].quoteId).toBe('second');expect(store.pageNumber()).toBe(2);
    store.previous();expect(store.quotes()[0].quoteId).toBe('first');expect(store.pageNumber()).toBe(1);
    expect(list.mock.calls).toEqual([[undefined],['next-page']]);expect(store.hasNext()).toBe(true);expect(store.hasPrevious()).toBe(false);
  });
  it('keeps the current page after a paging network failure and retries the same cursor',async()=>{
    const list=vi.fn().mockResolvedValueOnce(page('first','same-cursor')).mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(page('second'));
    TestBed.configureTestingModule({providers:[{provide:QuoteApi,useValue:{list}}]});const store=TestBed.inject(QuoteListStore);
    await store.load();await store.next();expect(store.quotes()[0].quoteId).toBe('first');expect(store.error()).toContain('conexión');
    await store.retry();expect(store.quotes()[0].quoteId).toBe('second');expect(list.mock.calls.slice(1)).toEqual([['same-cursor'],['same-cursor']]);
  });
  it.each(['workspace','logout'])('discards a pending page and cached records after %s',async(change)=>{
    let finish!:(value:QuotePage)=>void;
    const list=vi.fn().mockResolvedValueOnce(page('private-first','next')).mockImplementationOnce(()=>new Promise<QuotePage>(resolve=>{finish=resolve;}));
    TestBed.configureTestingModule({providers:[{provide:QuoteApi,useValue:{list}}]});const store=TestBed.inject(QuoteListStore);
    await store.load();const pending=store.next();
    if(change==='workspace')workspace.activeOrganizationId.set('org-b');else{signedIn.set(false);workspace.sessionVersion.update(value=>value+1);workspace.activeOrganizationId.set('');}
    expect(store.quotes()).toEqual([]);finish(page('private-late'));await pending;
    expect(store.quotes()).toEqual([]);expect(store.hasNext()).toBe(false);expect(store.hasPrevious()).toBe(false);
  });
  it('cannot let an old workspace response replace the newly selected workspace',async()=>{
    let finish!:(value:QuotePage)=>void;const list=vi.fn().mockImplementationOnce(()=>new Promise<QuotePage>(resolve=>{finish=resolve;})).mockResolvedValueOnce(page('new-org'));
    TestBed.configureTestingModule({providers:[{provide:QuoteApi,useValue:{list}}]});const store=TestBed.inject(QuoteListStore);
    const old=store.load();workspace.activeOrganizationId.set('org-b');await store.load();finish(page('old-org'));await old;
    expect(store.quotes().map(row=>row.quoteId)).toEqual(['new-org']);
  });
  it('clears private cached pages when the server denies current membership',async()=>{
    const list=vi.fn().mockResolvedValueOnce(page('private','next')).mockRejectedValueOnce({status:403});
    TestBed.configureTestingModule({providers:[{provide:QuoteApi,useValue:{list}}]});const store=TestBed.inject(QuoteListStore);
    await store.load();await store.next();expect(store.quotes()).toEqual([]);expect(store.hasPrevious()).toBe(false);expect(store.error()).toContain('permiso');
  });
  it('restarts from the first page after a denied request instead of reviving a cached cursor',async()=>{
    const list=vi.fn().mockResolvedValueOnce(page('private','next')).mockRejectedValueOnce({status:403}).mockResolvedValueOnce(page('fresh'));
    TestBed.configureTestingModule({providers:[{provide:QuoteApi,useValue:{list}}]});const store=TestBed.inject(QuoteListStore);
    await store.load();await store.next();await store.retry();
    expect(list.mock.calls).toEqual([[undefined],['next'],[undefined]]);expect(store.pageNumber()).toBe(1);expect(store.hasPrevious()).toBe(false);
  });
  it('never fetches the private collection during SSR',async()=>{
    const list=vi.fn();TestBed.overrideProvider(PLATFORM_ID,{useValue:'server'});TestBed.configureTestingModule({providers:[{provide:QuoteApi,useValue:{list}}]});
    const store=TestBed.inject(QuoteListStore);await store.load();expect(list).not.toHaveBeenCalled();expect(store.quotes()).toEqual([]);
  });
});
