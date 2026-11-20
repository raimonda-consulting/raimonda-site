import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SITE } from '../content/site.config';
import { LOCAL_BUSINESS_LD, SeoService } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { BookingSection } from '../shared/sections';

@Component({
  selector: 'app-contact',
  imports: [Icon, BookingSection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section head">
      <div class="container narrow">
        <h1>Контакты</h1>
        <p class="muted">Оставьте заявку — я свяжусь с вами лично для подтверждения встречи.</p>
        <div class="info">
          <div class="card" style="background: var(--tint-peach)">
            <span class="icon-badge"><app-icon name="pin" /></span>
            <h2>Адрес</h2>
            <p>{{ site.address.street }}<br>{{ site.address.city }}</p>
          </div>
          <div class="card" style="background: var(--tint-mint)">
            <span class="icon-badge"><app-icon name="globe" /></span>
            <p class="fmt">Очно в Кишиневе / Онлайн консультации</p>
            <p class="price">Первая встреча — {{ site.priceEur }} евро</p>
          </div>
        </div>
      </div>
    </section>
    <app-booking-section />
  `,
  styles: `
    .head { text-align: center; background: linear-gradient(180deg, var(--cream), #fff); padding-bottom: 0; }
    .narrow { max-width: 48rem; }
    .info { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-top: 2.5rem; }
    .card { display: grid; justify-items: center; gap: .4rem; }
    .card h2 { font-size: 1.4rem; margin: .5rem 0 0; }
    .card p { margin: 0; color: var(--muted-foreground); }
    .fmt { margin-top: .5rem !important; }
    .price { color: var(--primary) !important; font-weight: 600; }
    @media (max-width: 600px) { .info { grid-template-columns: 1fr; } }
  `,
})
export class Contact {
  protected readonly site = SITE;

  constructor() {
    inject(SeoService).set({
      path: '/contact',
      title: 'Контакты и запись',
      description: 'Запись на консультацию. Адрес: ул. Болгарская 31/А, Кишинев. Очно и онлайн. Первая встреча — 50 евро.',
      jsonLd: LOCAL_BUSINESS_LD,
    });
  }
}
