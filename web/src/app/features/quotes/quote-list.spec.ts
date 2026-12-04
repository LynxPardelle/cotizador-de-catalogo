import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { Auth } from '../../core/auth';
import { signal } from '@angular/core';
import { QuoteApi, QuotePage } from '../../data/quote-api';
import { WorkspaceContext } from '../../core/workspace-context';
import { UsageContext } from '../../core/usage-context';
import { ApplicationsAccess } from '../../core/applications-access';

const quotePage=(id='saved-reference'):QuotePage=>({quotes:[{quoteId:id,issuedAt:'2026-12-03T10:01:00.000Z',catalogId:'oficina',version:2,totalMinor:'12345678901234567890',currency:'MXN',currencyExponent:2}],nextCursor:null,asOf:'2026-12-03T12:00:00.000Z'});
function configure(list:(cursor?:string)=>Promise<QuotePage>){
  const signedIn=signal(true);
  TestBed.configureTestingModule({providers:[provideRouter(routes),provideHttpClient(),{provide:Auth,useValue:{get available(){return signedIn();},role:'reader',busy:()=>false,error:()=>'',login:vi.fn(),logout:vi.fn()}},{provide:QuoteApi,useValue:{list}},{provide:UsageContext,useValue:{load:async()=>{},reset:()=>{},alerts:()=>[]}},{provide:ApplicationsAccess,useValue:{allowed:()=>false,check:async()=>{},reset:()=>{}}}]});
  const workspace=TestBed.inject(WorkspaceContext);workspace.activeOrganizationId.set('org-a');workspace.memberships.set([{organizationId:'org-a',role:'reader'}]);
  return {workspace,signedIn};
}

describe('Private proposal collection route',()=>{
  it('offers an organization proposal list route that asks for authentication',async()=>{
    TestBed.configureTestingModule({providers:[provideRouter(routes),provideHttpClient(),{provide:Auth,useValue:{available:false,role:'reader',busy:()=>false,error:()=>'',login:vi.fn()}}]});
    const harness=await RouterTestingHarness.create('/propuestas');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Propuestas');
    expect(harness.routeNativeElement?.textContent).toContain('Inicia sesión');
    expect(harness.routeNativeElement?.querySelector('table')).toBeNull();
  });
  it('renders immutable date, reference, catalogue version and exact money with a detail link',async()=>{
    configure(async()=>quotePage());const harness=await RouterTestingHarness.create('/propuestas');await harness.fixture.whenStable();
    const page=harness.routeNativeElement!;
    expect(page.textContent).toContain('03/12/2026 10:01');expect(page.textContent).toContain('saved-reference');expect(page.textContent).toContain('Versión 2');
    expect(page.textContent).toContain('123,456,789,012,345,678.90 MXN');
    expect(page.querySelector('a[aria-label="Abrir propuesta saved-reference"]')?.getAttribute('href')).toBe('/propuestas/saved-reference');
    expect(page.querySelector('nav[aria-label="Principal"] a[href="/propuestas"]')).not.toBeNull();
  });
  it('distinguishes a loading page from the empty organization state',async()=>{
    let finish!:(page:QuotePage)=>void;configure(()=>new Promise(resolve=>{finish=resolve;}));
    const harness=await RouterTestingHarness.create('/propuestas');harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Cargando propuestas');expect(harness.routeNativeElement?.textContent).not.toContain('Todavía no hay propuestas');
    finish({quotes:[],nextCursor:null,asOf:'2026-12-03T12:00:00.000Z'});await Promise.resolve();harness.detectChanges();await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('Todavía no hay propuestas');
  });
  it('offers a working retry for a failed collection request',async()=>{
    const list=vi.fn().mockRejectedValueOnce({status:503,error:{error:{message:'No se pudo consultar el histórico.'}}}).mockResolvedValueOnce({quotes:[],nextCursor:null,asOf:'2026-12-03T12:00:00.000Z'});
    configure(list);const harness=await RouterTestingHarness.create('/propuestas');await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent).toContain('No se pudo consultar el histórico');
    [...harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent?.includes('Volver a intentar'))!.click();await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('Todavía no hay propuestas');expect(list).toHaveBeenCalledTimes(2);
  });
  it('hides loaded private references immediately when authentication ends',async()=>{
    const {signedIn}=configure(async()=>quotePage('private-reference'));const harness=await RouterTestingHarness.create('/propuestas');await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('private-reference');signedIn.set(false);harness.detectChanges();await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).not.toContain('private-reference');expect(harness.routeNativeElement?.querySelector('table')).toBeNull();expect(harness.routeNativeElement?.textContent).toContain('Inicia sesión');
  });
});
