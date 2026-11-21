import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SERVICES } from '../content/services';
import { SeoService } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { BookingLink } from '../booking/booking-dialog';

@Component({
  selector: 'app-services',
  imports: [BookingLink, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container">
        <div class="section-head">
          <h1>Направления работы</h1>
          <p>Основные области, в которых я помогаю своим клиентам</p>
        </div>
        <div class="grid">
          @for (s of services; track s.title) {
            <article class="service" [id]="s.id">
              <img [src]="s.image" [alt]="s.title" loading="lazy" width="600" height="400">
              <div class="body">
                <h3>{{ s.title }}</h3>
                <p>{{ s.text }}</p>
              </div>
            </article>
          }
        </div>
        <div class="cta">
          <a routerLink="/contact" fragment="booking" appBooking="services" class="btn btn-primary">Записаться на консультацию <app-icon name="arrow" /></a>
        </div>
      </div>
    </section>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
    .service { scroll-margin-top: 6rem; /* footer links jump here (app.ts also offsets Angular's anchor scrolling) */
      background: var(--card); border-radius: var(--radius); overflow: hidden; border: 1px solid var(--border);
      transition: transform .25s, box-shadow .25s; }
    .service:hover { transform: translateY(-4px); box-shadow: var(--shadow-soft); }
    .service img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
    .body { padding: 1.5rem; }
    .body h3 { font-size: 1.4rem; }
    .body p { color: var(--muted-foreground); margin: 0; font-size: .95rem; }
    .cta { text-align: center; margin-top: 3rem; }
    @media (max-width: 960px) { .grid { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 600px) { .grid { grid-template-columns: 1fr; } }
  `,
})
export class Services {
  protected readonly services = SERVICES;

  constructor() {
    inject(SeoService).set({
      path: '/services',
      title: 'Направления работы',
      description: 'Отношения и семья, развод, кризис после 35, эмиграция и адаптация, карьера и бизнес, личный выбор — направления консультаций.',
    });
  }
}
