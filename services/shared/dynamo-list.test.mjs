import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuoteRepository } from './dynamo.mjs';

const now=new Date('2026-12-03T12:00:00.000Z');
const quote=id=>({quoteId:id,issuedAt:'2026-12-03T10:00:00.000Z',catalogId:'catalog',version:1,totalMinor:'450000',currency:'MXN',currencyExponent:2});
function client(respond){const commands=[];return {commands,async send(command){commands.push(command);return respond(command,commands);}};}
test('DynamoDB list is a strong organization query with minimal projection and every legacy page',async()=>{
  const api=client(command=>command.input.ExclusiveStartKey ? {Items:[{quote:quote('a')}]} : {Items:[{quote:quote('c')},{quote:quote('b')}],LastEvaluatedKey:{PK:'ORG#org-a',SK:'QUOTE#b'}});
  const repository=createQuoteRepository({client:api,table:'quotes'});
  assert.equal(typeof repository.list,'function');
  const first=await repository.list('org-a',{limit:2,now});assert.deepEqual(first.quotes.map(quote=>quote.quoteId),['c','b']);
  const last=await repository.list('org-a',{limit:2,cursor:first.nextCursor,now});assert.deepEqual(last.quotes.map(quote=>quote.quoteId),['a']);assert.equal(last.nextCursor,null);
  assert.equal(api.commands.length,4);
  for(const command of api.commands){
    assert.equal(command.constructor.name,'QueryCommand');assert.equal(command.input.ExpressionAttributeValues[':pk'],'ORG#org-a');
    assert.equal(command.input.ExpressionAttributeValues[':prefix'],'QUOTE#');assert.equal(command.input.ConsistentRead,true);
    assert.ok(command.input.ProjectionExpression);assert.ok(!command.input.ProjectionExpression.includes('pilot'));assert.ok(!command.input.ProjectionExpression.includes('actorKey'));
  }
});
test('invalid collection cursors are rejected before any database read',async()=>{
  const api=client(()=>{throw new Error('must not query');});const repository=createQuoteRepository({client:api,table:'quotes'});
  assert.equal(typeof repository.list,'function');
  await assert.rejects(repository.list('org-a',{cursor:'bad',now}),{statusCode:400});assert.equal(api.commands.length,0);
});
test('quote list page and row budgets fail explicitly without returning a truncated collection',async()=>{
  for(const budget of [{maxPages:1,maxRecords:100,deadlineMs:6000},{maxPages:100,maxRecords:1,deadlineMs:6000}]) {
    const api=client(command=>({Items:[{quote:quote('a')},{quote:quote('b')}],...(command.input.ExclusiveStartKey ? {} : {LastEvaluatedKey:{PK:'ORG#org-a',SK:'QUOTE#next'}})}));
    const repository=createQuoteRepository({client:api,table:'quotes',listBudget:budget});assert.equal(typeof repository.list,'function');
    await assert.rejects(repository.list('org-a',{now}),{statusCode:503,code:'QUOTE_LIST_LIMIT'});
  }
});
test('quote list deadline also checks a read that completed too late',async()=>{
  let elapsed=0;const api=client(()=>{elapsed=10;return {Items:[{quote:quote('one')}]};});
  const repository=createQuoteRepository({client:api,table:'quotes',listBudget:{maxPages:100,maxRecords:100,deadlineMs:5},listNow:()=>elapsed});assert.equal(typeof repository.list,'function');
  await assert.rejects(repository.list('org-a',{now}),{statusCode:503,code:'QUOTE_LIST_LIMIT'});
});
