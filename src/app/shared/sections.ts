import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingLink } from '../booking/booking-dialog';
import { STEPS } from '../content/services';
import { SITE } from '../content/site.config';
import { Icon } from './icon';

/**
 * "Записаться на консультацию" invitation with a button that opens the booking popup (the form itself
 * lives only in the popup, so it is the same everywhere). Anchor: #booking
 */
@Component({
  selector: 'app-booking-section',
  imports: [BookingLink, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section booking" id="booking">
      <div class="container center">
        <h2>Записаться на консультацию</h2>
        <p class="muted">Оставьте заявку — я свяжусь с вами лично для подтверждения встречи</p>
        <p class="pill"><app-icon name="wallet" /> Стоимость первой встречи — {{ price }} евро</p>
        <a routerLink="/consultations" fragment="booking" appBooking="consultations" class="btn btn-primary">
          Записаться на консультацию <app-icon name="arrow" />
        </a>
      </div>
    </section>
  `,
  styles: `
    .booking { background: radial-gradient(circle at 85% 20%, var(--secondary), transparent 40%), #fff; scroll-margin-top: 5rem; }
    .center { text-align: center; }
    .pill { margin: 1.25rem 0 1.75rem; }
  `,
})
export class BookingSection {
  protected readonly price = SITE.priceEur;
}

/** "Как проходит консультация": 3 steps + format/price/duration cards. */
@Component({
  selector: 'app-consultation-info',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container">
        <div class="section-head"><h2>Как проходит консультация</h2></div>
        <ol class="steps">
          @for (s of steps; track s.label; let i = $index) {
            <li>
              <span class="step-icon"><app-icon [name]="s.icon" /></span>
              <span class="step-no">Шаг 0{{ i + 1 }}</span>
              <p>{{ s.label }}</p>
            </li>
          }
        </ol>
        @if (facts()) {
          <div class="facts">
            <div class="card fact" style="background: var(--tint-sky)">
              <span class="icon-badge"><app-icon name="pin" /></span>
              <h3>Формат</h3>
              <p>Очно в Кишиневе<br>Онлайн консультации</p>
            </div>
            <div class="card fact" style="background: var(--tint-butter)">
              <span class="icon-badge"><app-icon name="wallet" /></span>
              <h3>Стоимость</h3>
              <p class="strong">первая встреча — {{ price }} евро</p>
            </div>
            <div class="card fact" style="background: var(--tint-lilac)">
              <span class="icon-badge"><app-icon name="clock" /></span>
              <h3>Длительность</h3>
              <p>Примерно 60 минут</p>
            </div>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .steps { list-style: none; padding: 0; margin: 0 auto 3.5rem; max-width: 48rem;
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; text-align: center; position: relative; }
    .steps li { display: grid; justify-items: center; gap: .6rem; position: relative; }
    .steps li:not(:last-child)::after { content: ''; position: absolute; top: 1.6rem; left: calc(50% + 2.2rem);
      width: calc(100% - 2.4rem); height: 1px; background: linear-gradient(90deg, var(--accent), var(--primary), transparent); opacity: .5; }
    .step-icon { display: grid; place-items: center; width: 3.25rem; height: 3.25rem; border-radius: 1rem;
      background: linear-gradient(135deg, var(--primary), hsl(75 36% 44%)); color: #fff; --icon-size: 1.3rem;
      box-shadow: var(--shadow-btn); }
    .step-no { font-size: .72rem; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: hsl(75 30% 55%); }
    .steps p { margin: 0; color: var(--muted-foreground); }
    .facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.25rem; max-width: 50rem; margin-inline: auto; }
    .fact { text-align: center; display: grid; justify-items: center; gap: .5rem; }
    .fact h3 { font-size: 1.25rem; margin: .25rem 0 0; }
    .fact p { margin: 0; color: var(--muted-foreground); }
    .fact .strong { color: var(--foreground); font-weight: 500; }
    @media (max-width: 768px) {
      .steps, .facts { grid-template-columns: 1fr; }
      .steps li::after { display: none; }
    }
  `,
})
export class ConsultationInfo {
  /** Show the format / price / duration cards (off where the page already shows them). */
  readonly facts = input(true);
  protected readonly steps = STEPS;
  protected readonly price = SITE.priceEur;
}

/** Full-width decorative image band between sections. */
@Component({
  selector: 'app-separator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="band" [style.background-image]="'url(' + image() + ')'" role="presentation"></div>`,
  styles: `.band { height: clamp(10rem, 22vw, 16rem); background-size: cover; background-position: center; }`,
})
export class Separator {
  readonly image = input.required<string>();
}
