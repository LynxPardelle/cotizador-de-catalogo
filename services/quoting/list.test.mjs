import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuotingHandler } from './index.mjs';
import { createMemoryRepositories } from '../shared/memory.mjs';

const event=(query='')=>({version:'2.0',rawPath:'/api/v1/quotes',rawQueryString:query,headers:{},requestContext:{requestId:'list-test',http:{method:'GET'}}});
const summary=(id,issuedAt='2026-12-03T10:00:00.000Z')=>({quoteId:id,issuedAt,catalogId:'oficina',version:1,totalMinor:'12345678901234567890',currency:'MXN',currencyExponent:2});
async function setup(){
  const repositories=createMemoryRepositories();
  const user={subject:'reader-subject',organizationId:'org-a',role:'reader'};
  let now=new Date('2026-12-03T12:00:00.000Z');
  const handler=createQuotingHandler({repository:repositories.quotes,readCatalog:async()=>undefined,authorize:async()=>user,clock:()=>new Date(now)});
  const seed=async(org,quote)=>repositories.quotes.issue(org,`seed-${quote.quoteId}`,`hash-${quote.quoteId}`,quote);
  return {repositories,handler,user,seed,setNow:date=>{now=new Date(date);}};
}
const decode=result=>({status:result.statusCode,body:JSON.parse(result.body)});
test('listing reads all legacy proposals newest first with an immutable reference tie-breaker and summary-only fields',async()=>{
  const {handler,seed}=await setup();
  await seed('org-a',{...summary('a'),lines:[{name:'Private line'}],items:[{quantity:1}],pilot:{flowId:'private-flow'},actorKey:'never-public'});
  await seed('org-a',summary('b'));await seed('org-a',summary('older','2026-12-02T10:00:00.000Z'));
  await seed('org-b',summary('other-organization'));
  const result=decode(await handler(event()));assert.equal(result.status,200);
  assert.deepEqual(result.body.quotes.map(quote=>quote.quoteId),['b','a','older']);
  assert.deepEqual(Object.keys(result.body.quotes[0]).sort(),Object.keys(summary('b')).sort());
  assert.equal(result.body.quotes[0].totalMinor,'12345678901234567890');
  assert.equal(result.body.nextCursor,null);assert.equal(result.body.asOf,'2026-12-03T12:00:00.000Z');
  assert.ok(!JSON.stringify(result.body).includes('private-flow'));assert.ok(!JSON.stringify(result.body).includes('other-organization'));
});
test('pagination preserves the first watermark and never repeats proposals when new proposals arrive',async()=>{
  const {handler,seed,setNow}=await setup();
  for(const id of ['a','b','c','d']) await seed('org-a',summary(id));
  const first=decode(await handler(event('limit=2'))).body;
  assert.deepEqual(first.quotes.map(quote=>quote.quoteId),['d','c']);assert.equal(typeof first.nextCursor,'string');
  await seed('org-a',summary('new','2026-12-03T12:00:01.000Z'));setNow('2026-12-03T12:00:02.000Z');
  const second=decode(await handler(event(`limit=2&cursor=${encodeURIComponent(first.nextCursor)}`))).body;
  assert.deepEqual(second.quotes.map(quote=>quote.quoteId),['b','a']);assert.equal(second.nextCursor,null);
  assert.equal(second.asOf,first.asOf);
  const refreshed=decode(await handler(event('limit=2'))).body;assert.equal(refreshed.quotes[0].quoteId,'new');
});
test('empty organizations return an empty page without disclosing another organization',async()=>{
  const {handler,seed}=await setup();await seed('org-b',summary('private'));
  assert.deepEqual(decode(await handler(event())).body,{quotes:[],nextCursor:null,asOf:'2026-12-03T12:00:00.000Z'});
});
test('every query and cursor is validated and cursors cannot be replayed in another organization',async()=>{
  const {handler,seed,user}=await setup();for(const id of ['a','b']) await seed('org-a',summary(id));
  for(const query of ['limit=0','limit=51','limit=2.5','limit=02','limit=2&limit=3','cursor=bad','cursor=','sort=oldest','cursor=a&cursor=b']) assert.equal(decode(await handler(event(query))).status,400,query);
  const first=decode(await handler(event('limit=1'))).body;
  user.organizationId='org-b';assert.equal((await handler(event(`cursor=${first.nextCursor}`))).statusCode,400);
});
test('all current organization roles may read the collection without changing quota or snapshots',async()=>{
  const {handler,seed,user,repositories}=await setup();const original={...summary('one'),items:[],lines:[],appliedRules:[]};await seed('org-a',original);
  for(const role of ['admin','seller','reader']) {user.role=role;assert.equal((await handler(event())).statusCode,200);}
  assert.deepEqual(await repositories.quotes.get('org-a','one'),original);
});
test('a malformed legacy proposal fails explicitly rather than returning a silently partial list',async()=>{
  const {handler,seed}=await setup();await seed('org-a',summary('valid'));await seed('org-a',{...summary('invalid'),currency:undefined});
  const result=decode(await handler(event()));assert.equal(result.status,503);assert.equal(result.body.error.code,'QUOTE_LIST_UNAVAILABLE');
  assert.ok(!Object.hasOwn(result.body,'quotes'));
});
