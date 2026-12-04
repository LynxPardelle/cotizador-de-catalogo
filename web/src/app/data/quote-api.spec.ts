import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { QuoteApi } from './quote-api';

describe('QuoteApi collection',()=>{
  it('uses the authenticated collection with an encoded cursor and disabled transfer caching',async()=>{
    TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});
    const api=TestBed.inject(QuoteApi) as QuoteApi & {list?:(cursor?:string)=>Promise<unknown>};
    expect(typeof api.list).toBe('function');
    const pending=api.list!('cursor-with+reserved/chars');
    const request=TestBed.inject(HttpTestingController).expectOne(request=>request.url==='/api/v1/quotes');
    expect(request.request.params.get('limit')).toBe('20');expect(request.request.params.get('cursor')).toBe('cursor-with+reserved/chars');
    expect(request.request.transferCache).toBe(false);
    const result={quotes:[],nextCursor:null,asOf:'2026-12-03T12:00:00.000Z'};request.flush(result);expect(await pending).toEqual(result);
    TestBed.inject(HttpTestingController).verify();
  });
});
