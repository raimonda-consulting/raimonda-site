import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from '../core/consent.service';

/**
 * Cookie consent banner (see ConsentService). Not modal: the page stays usable.
 * "Отклонить" is as prominent as "Принять все", as EU consent rules require.
 */
@Component({
  selector: 'app-cookie-banner',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (consent.bannerOpen()) {
      <section class="banner" role="dialog" aria-labelledby="cb-title" aria-describedby="cb-text">
        <h2 id="cb-title">Файлы cookie</h2>
        <p id="cb-text">
          Сайт может использовать cookie Google для статистики и рекламы — только если вы согласны.
          Подробнее — в <a routerLink="/privacy">политике конфиденциальности</a>.
        </p>

        @if (details()) {
          <div class="options">
            <label class="opt">
              <input type="checkbox" checked disabled>
              <span><strong>Необходимые</strong> — запоминают ваш выбор. Всегда включены</span>
            </label>
            <label class="opt">
              <input type="checkbox" [checked]="analytics()" (change)="analytics.set($any($event.target).checked)">
              <span><strong>Статистика</strong> — какие страницы читают, чтобы сайт стал удобнее</span>
            </label>
            <label class="opt">
              <input type="checkbox" [checked]="ads()" (change)="ads.set($any($event.target).checked)">
              <span><strong>Реклама</strong> — какие объявления приводят на сайт, и показ рекламы</span>
            </label>
          </div>
        }

        <div class="actions">
          <button type="button" class="btn btn-primary" (click)="consent.acceptAll()">Принять все</button>
          <button type="button" class="btn btn-outline" (click)="consent.rejectAll()">Отклонить</button>
          @if (details()) {
            <button type="button" class="btn btn-ghost" (click)="saveDetails()">Сохранить выбор</button>
          } @else {
            <button type="button" class="btn btn-ghost" (click)="details.set(true)">Настроить</button>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .banner {
      position: fixed; z-index: 60; left: 1rem; right: 1rem; bottom: 1rem; margin-inline: auto; max-width: 40rem;
      background: #fff; border: 1px solid var(--border); border-radius: 1.25rem; padding: 1.25rem 1.5rem;
      box-shadow: 0 20px 50px -15px rgb(30 35 20 / .35);
    }
    h2 { font-size: 1.35rem; margin: 0 0 .4rem; }
    p { margin: 0; font-size: .92rem; line-height: 1.6; color: hsl(220 12% 28%); }
    p a { color: var(--primary); }
    .options { display: grid; gap: .6rem; margin-top: 1rem; }
    .opt { display: flex; gap: .65rem; align-items: flex-start; font-size: .88rem; line-height: 1.5; cursor: pointer;
      min-height: 2.75rem; padding-block: .25rem; }
    .opt input { width: 1.15rem; height: 1.15rem; margin-top: .15rem; accent-color: var(--primary); flex-shrink: 0; }
    .opt input:disabled + span { color: var(--muted-foreground); }
    .actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }
    .actions .btn { min-height: 2.75rem; }
    @media (max-width: 480px) {
      .banner { left: .5rem; right: .5rem; bottom: .5rem; padding: 1rem 1.1rem; }
      /* Accept and reject side by side at equal width; the third button below. */
      .actions { display: grid; grid-template-columns: 1fr 1fr; }
      .actions .btn-ghost { grid-column: 1 / -1; }
    }
  `,
})
export class CookieBanner {
  protected readonly consent = inject(ConsentService);
  protected readonly details = signal(false);
  protected readonly analytics = signal(false);
  protected readonly ads = signal(false);

  constructor() {
    // Opening the settings pre-fills the switches with the current choice (both off on a first visit).
    effect(() => {
      if (this.consent.bannerOpen()) {
        const c = this.consent.choice();
        this.analytics.set(c?.analytics ?? false);
        this.ads.set(c?.ads ?? false);
        this.details.set(!!c); // changing an earlier choice: show the switches straight away
      }
    });
  }

  protected saveDetails(): void {
    this.consent.save({ analytics: this.analytics(), ads: this.ads() });
  }
}
