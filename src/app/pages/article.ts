import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ARTICLES, findArticle } from '../content/articles';
import { SITE } from '../content/site.config';
import { SeoService } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { RuDatePipe } from '../shared/ru-date.pipe';
import { NotFound } from './not-found';

@Component({
  selector: 'app-article',
  imports: [RouterLink, Icon, RuDatePipe, NotFound],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (article(); as a) {
      <article class="section">
        <div class="container narrow">
          <a routerLink="/blog" class="back"><app-icon name="back" /> Все статьи</a>
          <time [attr.datetime]="a.date">{{ a.date | ruDate }}</time>
          <h1>{{ a.title }}</h1>
          <img [src]="a.image" [alt]="a.title" class="cover" width="1200" height="675">
          <div class="content">
            @for (b of a.body; track $index) {
              @if ('h2' in b) { <h2>{{ b.h2 }}</h2> }
              @else if ('p' in b) { <p>{{ b.p }}</p> }
              @else { <ul>@for (li of b.list; track li) { <li>{{ li }}</li> }</ul> }
            }
          </div>
          <div class="cta">
            <a routerLink="/contact" fragment="booking" class="btn btn-primary">Записаться на консультацию <app-icon name="arrow" /></a>
          </div>
          @if (others().length) {
            <aside class="others">
              <h2>Другие статьи</h2>
              <ul>
                @for (o of others(); track o.slug) {
                  <li><a [routerLink]="['/blog', o.slug]">{{ o.title }}</a></li>
                }
              </ul>
            </aside>
          }
        </div>
      </article>
    } @else {
      <app-not-found />
    }
  `,
  styles: `
    .narrow { max-width: 46rem; }
    .back { display: inline-flex; gap: .4rem; align-items: center; color: var(--muted-foreground); text-decoration: none;
      font-size: .9rem; margin-bottom: 2rem; --icon-size: 1rem; }
    .back:hover { color: var(--primary); }
    time { display: block; font-size: .8rem; color: var(--primary); font-weight: 600; text-transform: uppercase; letter-spacing: .08em; margin-bottom: .5rem; }
    h1 { font-size: clamp(2rem, 4.5vw, 3rem); }
    .cover { width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 1.25rem; margin: 1.5rem 0 2.5rem; }
    .content { font-size: 1.08rem; line-height: 1.75; }
    .content p, .content li { color: hsl(220 12% 28%); }
    .content h2 { font-size: 1.8rem; margin-top: 2rem; }
    .content ul { padding-left: 1.25rem; margin: 0 0 1.25rem; }
    .content li { margin-bottom: .35rem; }
    .content li::marker { color: var(--primary); }
    .cta { text-align: center; margin: 3rem 0; padding: 2.5rem 1rem; background: var(--cream); border-radius: 1.25rem; }
    .others { border-top: 1px solid var(--border); padding-top: 2rem; }
    .others h2 { font-size: 1.5rem; }
    .others ul { list-style: none; padding: 0; display: grid; gap: .6rem; }
    .others a { color: var(--primary); text-decoration: none; }
    .others a:hover { text-decoration: underline; }
  `,
})
export class ArticlePage implements OnInit {
  /** Bound from the :slug route param (withComponentInputBinding). */
  readonly slug = input.required<string>();

  protected readonly article = computed(() => findArticle(this.slug()));
  protected readonly others = computed(() => ARTICLES.filter((a) => a.slug !== this.slug()).slice(0, 3));

  private readonly seo = inject(SeoService);

  /** Inputs are bound before ngOnInit, which also runs during prerender. */
  ngOnInit(): void {
    const a = this.article();
    if (!a) return;
    this.seo.set({
      path: `/blog/${a.slug}`,
      title: a.title,
      description: a.excerpt,
      image: a.image,
      type: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: a.title,
        description: a.excerpt,
        datePublished: a.date,
        image: SITE.siteUrl + a.image,
        inLanguage: 'ru',
        author: { '@type': 'Person', name: SITE.name },
        mainEntityOfPage: `${SITE.siteUrl}/blog/${a.slug}`,
      },
    });
  }
}
