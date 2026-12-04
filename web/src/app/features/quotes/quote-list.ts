import { DatePipe } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { WorkspaceContext } from '../../core/workspace-context';
import { RuntimeConfig } from '../../core/runtime-config';
import { MoneyPipe } from '../../data/money';
import { QuoteListStore } from './quote-list.store';

@Component({
  imports: [DatePipe,RouterLink,MoneyPipe],
  selector: 'app-quote-list',
  styleUrl: './quote-list.scss',
  templateUrl: './quote-list.html',
  changeDetection:ChangeDetectionStrategy.OnPush,
})
export class QuoteList {
  protected readonly store=inject(QuoteListStore);protected readonly auth=inject(Auth);
  private readonly workspace=inject(WorkspaceContext);private readonly config=inject(RuntimeConfig);private readonly ready=signal(false);
  protected readonly signedIn=computed(()=>{this.store.clock();return this.auth.available;});
  protected readonly hasWorkspace=computed(()=>!!this.workspace.activeOrganizationId());
  constructor(){
    afterNextRender(()=>{if(this.config.browser)this.ready.set(true);});
    effect(()=>{const ready=this.ready();const available=this.signedIn();const org=this.workspace.activeOrganizationId();this.workspace.sessionVersion();if(ready)untracked(()=>{if(available&&org)void this.store.load();else this.store.reset();});});
  }
}
