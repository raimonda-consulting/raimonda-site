import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SeoService } from '../core/seo.service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section nf">
      <div class="container">
        <p class="code">404</p>
        <h1>Страница не найдена</h1>
        <p class="muted">Возможно, она была перемещена или удалена.</p>
        <a routerLink="/" class="btn btn-primary">На главную</a>
      </div>
    </section>
  `,
  styles: `
    .nf { text-align: center; min-height: 60vh; display: grid; place-items: center; }
    .code { font-family: var(--font-serif); font-size: 6rem; color: var(--primary); line-height: 1; margin: 0; }
  `,
})
export class NotFound {
  constructor() {
    inject(SeoService).set({ path: '/404', title: 'Страница не найдена' });
    inject(Meta).updateTag({ name: 'robots', content: 'noindex' });
  }
}
