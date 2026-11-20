import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ARTICLES } from '../content/articles';
import { SeoService } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { RuDatePipe } from '../shared/ru-date.pipe';

@Component({
  selector: 'app-blog',
  imports: [RouterLink, Icon, RuDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container">
        <div class="section-head">
          <h1>Статьи</h1>
          <p>Размышления о жизненных ситуациях, с которыми мы сталкиваемся</p>
        </div>
        <div class="list">
          @for (a of articles; track a.slug) {
            <article class="post">
              <a [routerLink]="['/blog', a.slug]" class="img-link" tabindex="-1" aria-hidden="true">
                <img [src]="a.image" [alt]="a.title" loading="lazy" width="600" height="400">
              </a>
              <div class="body">
                <time [attr.datetime]="a.date">{{ a.date | ruDate }}</time>
                <h2><a [routerLink]="['/blog', a.slug]">{{ a.title }}</a></h2>
                <p>{{ a.excerpt }}</p>
                <a [routerLink]="['/blog', a.slug]" class="more">Читать статью <app-icon name="arrow" /></a>
              </div>
            </article>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .list { display: grid; gap: 2rem; max-width: 60rem; margin-inline: auto; }
    .post { display: grid; grid-template-columns: 18rem 1fr; gap: 2rem; align-items: center;
      background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
    .post img { width: 100%; height: 100%; min-height: 12rem; object-fit: cover; }
    .img-link { display: block; height: 100%; }
    .body { padding: 1.5rem 1.5rem 1.5rem 0; }
    time { font-size: .8rem; color: var(--primary); font-weight: 600; text-transform: uppercase; letter-spacing: .08em; }
    h2 { font-size: 1.6rem; margin: .4rem 0 .6rem; }
    h2 a { text-decoration: none; }
    h2 a:hover { color: var(--primary); }
    .body p { color: var(--muted-foreground); }
    .more { display: inline-flex; gap: .4rem; align-items: center; color: var(--primary); font-weight: 600; text-decoration: none; --icon-size: 1rem; }
    @media (max-width: 720px) {
      .post { grid-template-columns: 1fr; }
      .body { padding: 0 1.5rem 1.5rem; }
    }
  `,
})
export class Blog {
  protected readonly articles = ARTICLES;

  constructor() {
    inject(SeoService).set({
      path: '/blog',
      title: 'Статьи',
      description: 'Статьи о кризисе среднего возраста, отношениях, одиночестве, эмиграции и поиске смысла.',
    });
  }
}
