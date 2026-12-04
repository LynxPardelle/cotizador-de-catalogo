import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface QuoteSummary {
  quoteId:string;issuedAt:string;catalogId:string;version:number;
  totalMinor:string;currency:string;currencyExponent:number;
}
export interface QuotePage {quotes:QuoteSummary[];nextCursor:string|null;asOf:string}

@Injectable({providedIn:'root'})
export class QuoteApi {
  private readonly http=inject(HttpClient);
  list(cursor?:string) {
    let params=new HttpParams().set('limit','20');if(cursor!==undefined)params=params.set('cursor',cursor);
    return firstValueFrom(this.http.get<QuotePage>('/api/v1/quotes',{params,transferCache:false}));
  }
}
