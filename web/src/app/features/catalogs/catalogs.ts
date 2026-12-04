import { DatePipe } from '@angular/common';
import { afterNextRender, Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Catalog } from '../../data/contracts';
import { MoneyPipe } from '../../data/money';
import { CatalogStore } from './catalog.store';
import { CatalogEditor } from './catalog-editor';
import { WorkspaceContext } from '../../core/workspace-context';

@Component({
  imports: [CatalogEditor, DatePipe, RouterLink, MoneyPipe],
  template: `<main class="workspace"><div class="page-heading"><div><p class="eyebrow">Administración comercial</p><h1>Catálogos publicados</h1><p class="lede">Cada versión conserva sus productos, precios y reglas comerciales.</p></div><a routerLink="/cotizar" class="button">Nueva cotización →</a></div>
    @if (!auth.available) { <section class="empty-state"><h2>Los catálogos de tu organización</h2><p>Inicia sesión para consultar las versiones publicadas.</p><button type="button" (click)="auth.login('/catalogos')">Iniciar sesión</button></section> }
    @else {
      @if (store.error()) { <p class="notice error" role="alert">{{ store.error() }}</p> }
      @if (store.errorCode() === 'PLAN_LIMIT_REACHED') { <p><a routerLink="/consumo">Ver consumo del plan y opciones para liberar cupo →</a></p> }
      @if (store.published()) { <p class="notice success" role="status">{{ store.published() }}</p> }
      @if (pendingStatus(); as change) { <section class="remove-confirmation" role="group" aria-labelledby="catalog-status-title"><h3 id="catalog-status-title">{{ change.active ? '¿Reactivar' : '¿Archivar' }} {{ change.catalog.name }}?</h3><p>{{ change.active ? 'El catálogo volverá a estar disponible para nuevas propuestas y ocupará un lugar del cupo de catálogos activos.' : 'El catálogo dejará de usarse en nuevas propuestas y liberará cupo. Sus versiones y las propuestas guardadas se conservan; puedes reactivarlo después.' }}</p><div><button type="button" [disabled]="store.busy()" (click)="changeStatus()">{{ change.active ? 'Sí, reactivar' : 'Sí, archivar' }}</button><button type="button" class="text-button" [disabled]="store.busy()" (click)="pendingStatus.set(undefined)">Cancelar</button></div></section> }
      @if (store.busy()) { <p role="status">Actualizando catálogos…</p> }
      @for (catalog of store.catalogs(); track catalog.catalogId) {
        <section class="catalog-section"><div class="detail-heading"><h2>{{ catalog.name }}</h2><span class="version">Versión {{ catalog.version }}</span></div><p class="muted">{{ catalog.catalogId }} · {{ catalog.currency }} · Vigente hasta {{ catalog.validUntil | date:'dd/MM/yyyy':'UTC' }}</p>
          <div class="table-scroll"><table><caption class="sr-only">Productos de {{ catalog.name }}</caption><thead><tr><th>Producto</th><th>Opciones disponibles</th><th class="number">Precio base</th></tr></thead><tbody>@for (product of catalog.products; track product.id) { <tr><td>{{ product.name }}<small>{{ product.id }}</small></td><td>{{ product.options.length }} opciones</td><td class="number">{{ product.basePriceMinor | money:catalog.currency:catalog.currencyExponent }}</td></tr> }</tbody></table></div>
          <div class="catalog-actions"><span class="muted">{{ catalog.rules.length }} reglas comerciales</span>@if (auth.role === 'admin') { <div class="catalog-status-actions"><button class="text-button" type="button" [disabled]="store.busy()" (click)="prepare(catalog)">Preparar siguiente versión →</button><button class="text-button" type="button" [disabled]="store.busy()" (click)="pendingStatus.set({catalog,active:false})">Archivar</button></div> }</div>
        </section>
      } @empty { @if (!store.busy()) { <section class="empty-state"><h2>Publica tu primer catálogo</h2><p>Las cotizaciones estarán disponibles cuando exista una versión publicada.</p></section> } }
      @if (auth.role === 'admin') {
        @if (store.archivedCatalogs().length) { <section class="archived-catalogs" aria-labelledby="archived-title"><h2 id="archived-title">Catálogos archivados</h2><p class="muted">Conservan sus versiones y propuestas. Reactiva un catálogo cuando tengas cupo disponible.</p>@for (catalog of store.archivedCatalogs(); track catalog.catalogId) { <div class="archived-catalog"><div><strong>{{ catalog.name }}</strong><span class="muted">{{ catalog.catalogId }} · Versión {{ catalog.version }}</span></div><button type="button" class="text-button" [disabled]="store.busy()" (click)="pendingStatus.set({catalog,active:true})">Reactivar →</button></div> }</section> }
        @for(scope of editorScopes();track scope){<app-catalog-editor [busy]="store.busy()" [catalogs]="allCatalogs()" (publishCatalog)="publishCatalog($event)" />}
      }
      <button class="text-button" type="button" [disabled]="store.busy()" (click)="store.load()">Actualizar catálogos</button>
    }
  </main>`,
})
export class Catalogs {
  protected readonly store = inject(CatalogStore); protected readonly auth = inject(Auth);
  private readonly workspace=inject(WorkspaceContext);private readonly editor=viewChild(CatalogEditor);
  protected readonly editorScopes=computed(()=>[`${this.workspace.sessionVersion()}:${this.workspace.activeOrganizationId()}`]);
  protected readonly allCatalogs=computed(()=>[...this.store.catalogs(),...this.store.archivedCatalogs()]);
  protected readonly pendingStatus = signal<{catalog: Catalog;active: boolean} | undefined>(undefined);
  private readonly ready=signal(false);
  constructor() { afterNextRender(()=>this.ready.set(true));effect(()=>{const ready=this.ready();this.workspace.sessionVersion();this.workspace.activeOrganizationId();const available=this.auth.available;untracked(()=>{this.pendingStatus.set(undefined);this.store.reset();if(ready&&available)void this.store.load();});}); }
  protected prepare(catalog: Catalog) { this.editor()?.edit(catalog); document.getElementById('catalog-editor')?.scrollIntoView?.({behavior:'smooth',block:'start'}); }
  protected async changeStatus() { const change = this.pendingStatus(); if (change) { await this.store.setActive(change.catalog.catalogId, change.active); if(this.pendingStatus()===change)this.pendingStatus.set(undefined); } }
  protected publishCatalog(catalog:Catalog) { void this.store.publish(JSON.stringify(catalog)); }
}
