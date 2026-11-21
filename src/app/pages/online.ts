import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { BookingLink } from '../booking/booking-dialog';

@Component({
  selector: 'app-online',
  imports: [BookingLink, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section online">
      <div class="container narrow">
        <p class="eyebrow"><app-icon name="globe" /> Из любой точки мира</p>
        <h1>Онлайн консультации</h1>
        <p class="lead">Консультации проходят онлайн для русскоязычных клиентов из разных стран.</p>
        <div class="cards">
          <div class="card" style="background: var(--tint-sky)">
            <span class="icon-badge"><app-icon name="video" /></span>
            <h3>Формат</h3>
            <ul><li>Zoom</li><li>Google Meet</li><li>WhatsApp</li></ul>
          </div>
          <div class="card" style="background: var(--tint-lilac)">
            <span class="icon-badge"><app-icon name="clock" /></span>
            <h3>Длительность</h3>
            <p class="num">60 <span>минут</span></p>
          </div>
        </div>
        <a routerLink="/contact" fragment="booking" appBooking="online" class="btn btn-primary">Записаться на консультацию <app-icon name="arrow" /></a>
      </div>
    </section>
  `,
  styles: `
    .online { text-align: center; background: linear-gradient(180deg, var(--cream), #fff); min-height: 60vh; }
    .narrow { max-width: 44rem; }
    .eyebrow { display: inline-flex; gap: .4rem; align-items: center; color: var(--primary); font-weight: 600; font-size: .85rem;
      text-transform: uppercase; letter-spacing: .1em; --icon-size: 1rem; }
    .lead { color: var(--muted-foreground); font-size: 1.1rem; margin-bottom: 2.5rem; }
    .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-bottom: 2.5rem; }
    .card { display: grid; justify-items: center; gap: .5rem; }
    .card h3 { margin: .5rem 0 0; font-size: 1.3rem; }
    ul { list-style: none; padding: 0; margin: 0; color: var(--muted-foreground); }
    .num { font-family: var(--font-serif); font-size: 2.5rem; margin: 0; color: var(--primary); line-height: 1; }
    .num span { font-family: var(--font-sans); font-size: 1rem; color: var(--muted-foreground); }
    @media (max-width: 560px) { .cards { grid-template-columns: 1fr; } }
  `,
})
export class Online {
  constructor() {
    inject(SeoService).set({
      path: '/online',
      title: 'Онлайн консультации',
      description: 'Онлайн консультации для русскоязычных клиентов из разных стран: Zoom, Google Meet, WhatsApp. 60 минут.',
    });
  }
}
