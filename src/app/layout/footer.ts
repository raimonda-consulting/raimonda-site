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
      <div class="container grid">
        <div>
          <h3 class="brand">{{ site.name }}</h3>
          <p>Личный консультант по сложным жизненным ситуациям и важным решениям.</p>
          <p class="muted">Кишинев / Онлайн</p>
          <p class="tagline">Помогаю найти внутреннюю опору</p>
        </div>
        <!-- Not a copy of the header menu (that one is sticky): topic links help visitors and give
             search engines descriptive internal links to /services. -->
        <div>
          <h4>Направления</h4>
          <ul>
            @for (s of services; track s.id) {
              <li><a routerLink="/services" [fragment]="s.id">{{ s.title }}</a></li>
            }
          </ul>
        </div>
        <div>
          <h4>Контакты</h4>
          <p class="addr"><app-icon name="pin" /> <span>{{ site.address.street }}<br>{{ site.address.city }}</span></p>
          <a routerLink="/contact" fragment="booking" appBooking="footer" class="book">Записаться на консультацию <app-icon name="arrow" /></a>
        </div>
      </div>
      <div class="container bottom">
        <span>© {{ year }} {{ site.name }}. Все права защищены.</span>
        <a routerLink="/privacy">Политика конфиденциальности</a>
        <button type="button" class="cookie-settings" (click)="consent.open()">Настройки cookie</button>
      </div>
    </footer>
  `,
  styles: `
    .footer { background: var(--cream); padding-top: 4rem; margin-top: 0; }
    .grid { display: grid; grid-template-columns: 2fr 1fr 1.3fr; gap: 3rem; }
    .brand { font-size: 1.75rem; }
    h4 { font-family: var(--font-sans); font-size: .8rem; letter-spacing: .12em; text-transform: uppercase; color: var(--primary); margin-bottom: 1rem; }
    ul { list-style: none; padding: 0; margin: 0; display: grid; gap: .5rem; }
    a { text-decoration: none; color: var(--muted-foreground); }
    a:hover { color: var(--primary); }
    .tagline { font-family: var(--font-serif); font-style: italic; font-size: 1.15rem; }
    .addr { display: flex; gap: .6rem; color: var(--muted-foreground); --icon-size: 1.1rem; }
    .addr app-icon { color: var(--primary); padding-top: .2rem; }
    /* Padding + equal negative margin: a ~44px tap area with no change in layout. */
    .book { display: inline-flex; align-items: center; gap: .4rem; color: var(--primary); font-weight: 600; --icon-size: 1rem;
      padding-block: .6rem; margin-block: -.6rem; }
    .bottom { border-top: 1px solid var(--border); margin-top: 3rem; padding-block: 1.5rem; font-size: .85rem; color: var(--muted-foreground);
      display: flex; flex-wrap: wrap; justify-content: center; column-gap: 1.5rem; row-gap: .25rem; text-align: center; }
    .bottom a, .cookie-settings { text-decoration: underline; text-underline-offset: 3px; padding-block: .75rem; margin-block: -.75rem; /* 44px tap area */ }
    .cookie-settings { background: none; border: 0; padding-inline: 0; font: inherit; color: inherit; cursor: pointer; }
    .cookie-settings:hover, .bottom a:hover { color: var(--primary); }
    /* Room for the floating "Записаться" button (sticky-cta.ts) so it never covers the last line. */
    @media (max-width: 1024px) { .bottom { padding-bottom: 5.5rem; } }
    @media (max-width: 768px) {
      .grid { grid-template-columns: 1fr; gap: 2rem; }
      /* Touch: each menu link gets a 44px tall row (was 20px text + 8px gap), so taps can't land between or on the wrong one. */
      ul { gap: 0; margin-block: -.75rem; }
      ul a { display: inline-block; padding-block: .75rem; }
    }
  `,
})
export class Footer {
  protected readonly site = SITE;
  protected readonly services = SERVICES;
  protected readonly consent = inject(ConsentService);
  protected readonly year = new Date().getFullYear();
}
