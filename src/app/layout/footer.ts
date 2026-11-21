import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConsentService } from '../core/consent.service';
import { RouterLink } from '@angular/router';
import { SERVICES } from '../content/services';
import { SITE } from '../content/site.config';
import { Icon } from '../shared/icon';
import { BookingLink } from '../booking/booking-dialog';

@Component({
  selector: 'app-footer',
  imports: [BookingLink, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="footer">
      <div class="container main">
        <p class="brand">{{ site.name }}</p>
        <p class="tagline">Помогаю найти внутреннюю опору</p>
        <a routerLink="/consultations" fragment="booking" appBooking="footer" class="btn btn-outline book">
          Записаться на консультацию <app-icon name="arrow" />
        </a>
        <!-- Topic links (not a copy of the sticky header menu): help visitors and give search engines
             descriptive internal links to /services. Short names here; the full title is the link's label. -->
        <nav class="topics" aria-label="Направления">
          @for (s of services; track s.id) {
            <a routerLink="/services" [fragment]="s.id" [attr.title]="s.title" [attr.aria-label]="s.title">{{ s.short }}</a>
          }
        </nav>
      </div>
      <div class="container bottom">
        <span>© {{ year }} {{ site.name }}</span>
        <span class="addr"><app-icon name="pin" /> {{ site.address.street }}, {{ site.address.city }} · Онлайн</span>
        <a routerLink="/privacy">Политика конфиденциальности</a>
        <button type="button" class="cookie-settings" (click)="consent.open()">Настройки cookie</button>
      </div>
    </footer>
  `,
  styles: `
    .footer { background: var(--cream); padding-top: 3.5rem; margin-top: 0; }
    .main { display: grid; justify-items: center; text-align: center; }
    .brand { font-family: var(--font-serif); font-size: 1.9rem; line-height: 1.2; margin: 0; color: var(--foreground); }
    .tagline { font-family: var(--font-serif); font-style: italic; font-size: 1.15rem; color: var(--muted-foreground); margin: .35rem 0 1.5rem; }
    .book { --icon-size: 1rem; }
    /* One line of topics separated by dots; wraps into centred lines on small screens. */
    .topics { display: flex; flex-wrap: wrap; justify-content: center; margin-top: 1.75rem; max-width: 46rem; }
    .topics a { color: var(--muted-foreground); text-decoration: none; padding: .75rem .1rem; /* 44px tap height */ }
    .topics a:hover { color: var(--primary); }
    .topics a:not(:last-child)::after { content: '·'; margin-inline: .7rem; color: var(--primary); opacity: .6; pointer-events: none; }
    .bottom { border-top: 1px solid var(--border); margin-top: 1.5rem; padding-block: 1.25rem; font-size: .85rem; color: var(--muted-foreground);
      display: flex; flex-wrap: wrap; justify-content: center; align-items: center; column-gap: 1.5rem; row-gap: .4rem; text-align: center; }
    .addr { --icon-size: .95rem; }
    /* Inline (not flex) so the pin stays next to the first word when the address wraps on phones. */
    .addr app-icon { display: inline-block; vertical-align: -.15em; margin-right: .3rem; color: var(--primary); }
    @media (max-width: 600px) {
      /* Phones: topics as a tidy 2 x 3 grid instead of a wrapping line with dangling dots. */
      .topics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; max-width: 20rem; column-gap: .5rem; }
      .topics a { white-space: nowrap; }
      .topics a::after { display: none; }
    }
    .bottom a, .cookie-settings { color: inherit; text-decoration: underline; text-underline-offset: 3px; padding-block: .75rem; margin-block: -.75rem; /* 44px tap area */ }
    .cookie-settings { background: none; border: 0; padding-inline: 0; font: inherit; cursor: pointer; }
    .cookie-settings:hover, .bottom a:hover { color: var(--primary); }
    /* Room for the floating "Записаться" button (sticky-cta.ts) so it never covers the last line. */
    @media (max-width: 1024px) { .bottom { padding-bottom: 5.5rem; } }
  `,
})
export class Footer {
  protected readonly site = SITE;
  protected readonly services = SERVICES;
  protected readonly consent = inject(ConsentService);
  protected readonly year = new Date().getFullYear();
}
