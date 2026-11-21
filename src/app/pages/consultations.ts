import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SITE } from '../content/site.config';
import { LOCAL_BUSINESS_LD, SeoService } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { BookingSection, ConsultationInfo } from '../shared/sections';

/**
 * "Консультации": everything about booking in one place (formerly the separate Онлайн and Контакты pages):
 * format (in person / online), address, duration, price, how it goes, and the booking form (#booking).
 * Old URLs /online and /contact redirect here (public/_redirects).
 */
@Component({
  selector: 'app-consultations',
  imports: [Icon, ConsultationInfo, BookingSection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section head">
      <div class="container">
        <p class="eyebrow"><app-icon name="globe" /> Очно в Кишинёве и онлайн</p>
        <h1>Консультации</h1>
        <p class="lead">Личные встречи в Кишинёве и онлайн — для русскоязычных клиентов из разных стран.</p>

        <div class="cards">
          <div class="card" style="background: var(--tint-peach)">
            <span class="icon-badge"><app-icon name="pin" /></span>
            <h2>Очно</h2>
            <p>{{ site.address.street }}<br>{{ site.address.city }}</p>
          </div>
          <div class="card" style="background: var(--tint-sky)">
            <span class="icon-badge"><app-icon name="video" /></span>
            <h2>Онлайн</h2>
            <p>Zoom · Google Meet · WhatsApp<br>из любой точки мира</p>
          </div>
          <div class="card" style="background: var(--tint-lilac)">
            <span class="icon-badge"><app-icon name="clock" /></span>
            <h2>60 минут</h2>
            <p>длительность встречи</p>
          </div>
          <div class="card" style="background: var(--tint-butter)">
            <span class="icon-badge"><app-icon name="wallet" /></span>
            <h2>{{ site.priceEur }} €</h2>
            <p>первая встреча<br>{{ site.responseTime }}</p>
          </div>
        </div>
      </div>
    </section>

    <app-consultation-info [facts]="false" />
    <app-booking-section />
  `,
  styles: `
    .head { text-align: center; background: linear-gradient(180deg, var(--cream), #fff); padding-bottom: 1rem; }
    .eyebrow { display: inline-flex; gap: .4rem; align-items: center; color: var(--primary); font-weight: 600; font-size: .85rem;
      text-transform: uppercase; letter-spacing: .1em; --icon-size: 1rem; margin: 0 0 .5rem; }
    .lead { color: var(--muted-foreground); font-size: 1.1rem; max-width: 40rem; margin: .5rem auto 2.5rem; }
    .cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.25rem; max-width: 62rem; margin-inline: auto; }
    .card { display: grid; justify-items: center; align-content: start; gap: .4rem; }
    .card h2 { font-size: 1.4rem; margin: .5rem 0 0; }
    .card p { margin: 0; color: var(--muted-foreground); line-height: 1.5; }
    @media (max-width: 900px) { .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    /* Phones: a compact 2 x 2 grid instead of four tall cards before the form. */
    @media (max-width: 480px) {
      .cards { gap: .6rem; }
      .card { padding: 1rem .6rem; gap: .25rem; }
      .card .icon-badge { width: 2.4rem; height: 2.4rem; --icon-size: 1.05rem; }
      .card h2 { font-size: 1.15rem; margin-top: .25rem; }
      .card p { font-size: .85rem; line-height: 1.4; }
    }
  `,
})
export class Consultations {
  protected readonly site = SITE;

  constructor() {
    inject(SeoService).set({
      path: '/consultations',
      title: 'Консультации и запись',
      description:
        'Консультации очно в Кишинёве (ул. Болгарская 31/А) и онлайн: Zoom, Google Meet, WhatsApp. 60 минут, первая встреча — 50 евро. Запись онлайн.',
      jsonLd: LOCAL_BUSINESS_LD,
    });
  }
}
