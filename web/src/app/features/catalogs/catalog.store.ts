import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { apiCode, apiMessage, CatalogApi } from '../../data/catalog-api';
import { Catalog } from '../../data/contracts';
import { UsageContext } from '../../core/usage-context';
import { WorkspaceContext } from '../../core/workspace-context';

export const CatalogStore = signalStore(
  withState({ catalogs: [] as Catalog[], archivedCatalogs: [] as Catalog[], busy: false, error: '', errorCode: '', published: '' }),
  withMethods((store, api = inject(CatalogApi), usage = inject(UsageContext), workspace=inject(WorkspaceContext)) => {
    let publicationDocument = ''; let publicationKey = '';let generation=0;let scope='';
    const context=()=>`${workspace.sessionVersion()}:${workspace.activeOrganizationId()}`;
    function reset(){generation++;scope=context();publicationDocument='';publicationKey='';patchState(store,{catalogs:[],archivedCatalogs:[],busy:false,error:'',errorCode:'',published:''});}
    function begin(){if(scope!==context())reset();const currentScope=scope;const currentGeneration=++generation;return ()=>currentScope===context()&&currentGeneration===generation;}
    async function refresh(current:()=>boolean) { const result = await api.list(); if(current())patchState(store, { catalogs: result.catalogs, archivedCatalogs: result.archivedCatalogs ?? [] }); }
    return {
      reset,
      async load() {
        const current=begin();
        patchState(store, { busy: true, error: '', errorCode: '' });
        try { await refresh(current); }
        catch (error) { if(current())patchState(store, { error: apiMessage(error), errorCode: apiCode(error) }); }
        finally { if(current())patchState(store, { busy: false }); }
      },
      async publish(document: string) {
        const current=begin();
        let catalog: Catalog;
        try {
          catalog = JSON.parse(document);
          if (!catalog || typeof catalog.catalogId !== 'string' || !Array.isArray(catalog.products)) throw new Error('catalog');
        } catch { patchState(store, { error: 'Revisa el documento: debe contener un catálogo JSON válido con productos.', published: '' }); return; }
        if (publicationDocument !== document) { publicationDocument = document; publicationKey = crypto.randomUUID(); }
        patchState(store, { busy: true, error: '', errorCode: '', published: '' });
        try {
          await api.publish(catalog, publicationKey);
          if(!current())return;void usage.refresh(); await refresh(current);
          if(current())patchState(store, { published: `Publicamos ${catalog.name}, versión ${catalog.version}. Las propuestas anteriores conservan sus importes.` });
        } catch (error) { if(current()){patchState(store, { error: apiMessage(error), errorCode: apiCode(error) }); if (apiCode(error) === 'PLAN_LIMIT_REACHED') void usage.refresh();} }
        finally { if(current())patchState(store, { busy: false }); }
      },
      async setActive(catalogId: string, active: boolean) {
        if (store.busy()) return;
        const current=begin();
        patchState(store, { busy: true, error: '', errorCode: '', published: '' });
        try { await api.status(catalogId, active);if(!current())return;void usage.refresh(); await refresh(current);if(current())patchState(store, { published: active ? 'Catálogo reactivado. Ya puedes usarlo para nuevas propuestas.' : 'Catálogo archivado. Sus versiones y propuestas se conservan.' }); }
        catch (error) { if(current()){patchState(store, { error: apiMessage(error), errorCode: apiCode(error) }); if (apiCode(error) === 'PLAN_LIMIT_REACHED') void usage.refresh();} }
        finally { if(current())patchState(store, { busy: false }); }
      },
    };
  }),
);
