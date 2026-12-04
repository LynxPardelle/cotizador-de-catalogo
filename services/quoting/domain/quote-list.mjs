import { badRequest, HttpError } from '../../shared/errors.mjs';
import { hash, validId } from '../../shared/http.mjs';

const invalidPage=()=>badRequest('La página de propuestas no es válida. Actualiza el listado para comenzar de nuevo.');
const unavailable=()=>new HttpError(503,'QUOTE_LIST_UNAVAILABLE','No pudimos comprobar el histórico de propuestas. Intenta de nuevo o solicita una revisión.');
function canonicalDate(value) {
  if(typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return undefined;
  const timestamp=Date.parse(value);if(!Number.isFinite(timestamp)) return undefined;
  const canonical=new Date(timestamp).toISOString();
  return canonical===(value.includes('.') ? value : value.replace('Z','.000Z')) ? canonical : undefined;
}
export function quoteListOptions(event) {
  const raw=new URLSearchParams(event.rawQueryString ?? '');const parsed=event.queryStringParameters ?? {};
  if([...raw.keys(),...Object.keys(parsed)].some(key=>!['limit','cursor'].includes(key))) throw invalidPage();
  for(const key of ['limit','cursor']) if(raw.getAll(key).length>1) throw invalidPage();
  const limitValue=raw.has('limit') ? raw.get('limit') : parsed.limit;
  const cursor=raw.has('cursor') ? raw.get('cursor') : parsed.cursor;
  if(limitValue!==undefined && (typeof limitValue!=='string' || !/^(?:[1-9]|[1-4][0-9]|50)$/.test(limitValue))) throw invalidPage();
  if(cursor!==undefined && (typeof cursor!=='string' || cursor.length<1 || cursor.length>2048)) throw invalidPage();
  return {limit:limitValue===undefined ? 20 : Number(limitValue),...(cursor!==undefined ? {cursor} : {})};
}
export function quoteListRequest(org,{limit=20,cursor,now=new Date()}={}) {
  if(!Number.isSafeInteger(limit) || limit<1 || limit>50 || !(now instanceof Date) || !Number.isFinite(now.getTime())) throw invalidPage();
  const scope=hash({organizationId:org});
  if(cursor===undefined) return {scope,limit,asOf:now.toISOString(),after:undefined};
  try {
    if(typeof cursor!=='string' || cursor.length>2048 || !/^[A-Za-z0-9_-]+$/.test(cursor)) throw invalidPage();
    const bytes=Buffer.from(cursor,'base64url');if(bytes.toString('base64url')!==cursor) throw invalidPage();
    const value=JSON.parse(bytes.toString('utf8'));
    if(!value || Object.keys(value).length!==4 || Object.keys(value).some(key=>!['v','scope','asOf','after'].includes(key)) || value.v!==1 || value.scope!==scope) throw invalidPage();
    if(canonicalDate(value.asOf)!==value.asOf || value.asOf>now.toISOString()) throw invalidPage();
    if(!value.after || Object.keys(value.after).length!==2 || Object.keys(value.after).some(key=>!['issuedAt','quoteId'].includes(key)) || canonicalDate(value.after.issuedAt)!==value.after.issuedAt || !validId(value.after.quoteId) || value.after.issuedAt>value.asOf) throw invalidPage();
    return {scope,limit,asOf:value.asOf,after:value.after};
  } catch {throw invalidPage();}
}
function summary(quote) {
  const issuedAt=canonicalDate(quote?.issuedAt);
  if(!quote || !validId(quote.quoteId) || !issuedAt || !validId(quote.catalogId) || !Number.isSafeInteger(quote.version) || quote.version<1 || typeof quote.totalMinor!=='string' || !/^(?:0|[1-9][0-9]{0,63})$/.test(quote.totalMinor) || typeof quote.currency!=='string' || !/^[A-Z]{3}$/.test(quote.currency) || !Number.isSafeInteger(quote.currencyExponent) || quote.currencyExponent<0 || quote.currencyExponent>6) throw unavailable();
  return {quoteId:quote.quoteId,issuedAt,catalogId:quote.catalogId,version:quote.version,totalMinor:quote.totalMinor,currency:quote.currency,currencyExponent:quote.currencyExponent};
}
const key=quote=>`${quote.issuedAt}\0${quote.quoteId}`;
export function quoteListPage(records,request) {
  const quotes=records.map(record=>summary(record.quote)).filter(quote=>quote.issuedAt<=request.asOf);
  quotes.sort((a,b)=>key(a)<key(b) ? 1 : key(a)>key(b) ? -1 : 0);
  const after=request.after ? key(request.after) : undefined;
  if(after && !quotes.some(quote=>key(quote)===after)) throw invalidPage();
  const remaining=after ? quotes.filter(quote=>key(quote)<after) : quotes;
  const page=remaining.slice(0,request.limit);const last=page.at(-1);
  const nextCursor=remaining.length>request.limit ? Buffer.from(JSON.stringify({v:1,scope:request.scope,asOf:request.asOf,after:{issuedAt:last.issuedAt,quoteId:last.quoteId}})).toString('base64url') : null;
  return {quotes:page,nextCursor,asOf:request.asOf};
}
