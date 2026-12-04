import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { CatalogStore } from './catalog.store';
import { CatalogApi } from '../../data/catalog-api';
import { WorkspaceContext } from '../../core/workspace-context';
import { EXAMPLE_CATALOG } from './catalog-example';

describe('Catalog workspace scope',()=>{
  it('clears the prior organization and ignores a catalogue response from its previous request',async()=>{
    let finish!:(result:{catalogs:typeof EXAMPLE_CATALOG[]})=>void;
    const old=new Promise<{catalogs:typeof EXAMPLE_CATALOG[]}>(resolve=>finish=resolve);
    const list=vi.fn().mockReturnValueOnce(old).mockResolvedValueOnce({catalogs:[]});
    TestBed.configureTestingModule({providers:[provideHttpClient(),CatalogStore,{provide:CatalogApi,useValue:{list}}]});
    const workspace=TestBed.inject(WorkspaceContext);workspace.activeOrganizationId.set('A');
    const store=TestBed.inject(CatalogStore);const first=store.load();workspace.activeOrganizationId.set('B');await store.load();
    finish({catalogs:[EXAMPLE_CATALOG]});await first;expect(store.catalogs()).toEqual([]);expect(store.busy()).toBe(false);
  });
});
