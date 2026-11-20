import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FOCUS_AREAS, WHEN_TO_COME } from '../content/services';
import { LOCAL_BUSINESS_LD, SeoService } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { BookingSection, ConsultationInfo, Separator } from '../shared/sections';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, BookingSection, ConsultationInfo, Separator],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <img class="hero-bg" src="/images/hero-bg.jpg" alt="" fetchpriority="high">
      <div class="hero-inner container">
        <h1>Иногда самый сложный разговор&nbsp;—<br>это разговор с самим собой.</h1>
        <p class="lead">Консультации по вопросам отношений, кризисным ситуациям и важных жизненных решений.</p>
        <p class="lead">Более 30 лет опыта работы с людьми.</p>
        <p class="badge"><app-icon name="pin" /> Кишинев очно / Онлайн консультации</p>
        <div><a routerLink="/" fragment="booking" class="btn btn-primary">Записаться на консультацию <app-icon name="arrow" /></a></div>
      </div>
    </section>

    <section class="section">
      <div class="container intro">
        <div class="portrait-wrap">
          <img src="/images/portrait.jpg" alt="Раймонда Шахрай" width="420" height="560" loading="lazy">
          <div class="years"><strong>30+</strong><span>лет практики</span></div>
        </div>
        <div>
          <p class="muted">Эксперт по отношениям, кризисным ситуациям и вопросам личного выбора.</p>
          <p class="muted">Более 30 лет практики консультирования.</p>
          <p class="muted">Основные направления:</p>
          <ul class="dots">
            @for (f of focus; track f) { <li>{{ f }}</li> }
          </ul>
          <a routerLink="/about" class="btn btn-outline">Подробнее о специалисте <app-icon name="arrow" /></a>
        </div>
      </div>
    </section>

    <app-separator image="/images/separator-interior.jpg" />

    <section class="section when">
      <div class="container">
        <div class="section-head">
          <h2>Когда стоит обратиться</h2>
          <p>Когда может быть полезна консультация:</p>
        </div>
        <div class="when-grid">
          @for (w of when; track w.label) {
            <div class="card" [style.background]="'var(--tint-' + w.tint + ')'">
              <span class="icon-badge"><app-icon [name]="w.icon" /></span>
              <p>{{ w.label }}</p>
            </div>
          }
        </div>
      </div>
    </section>

    <div class="cta-band">
      <a routerLink="/" fragment="booking" class="btn btn-primary">Записаться на консультацию <app-icon name="arrow" /></a>
    </div>

    <app-consultation-info />
    <app-separator image="/images/separator-light.jpg" />
    <app-booking-section />
  `,
  styles: `
    .hero { position: relative; min-height: min(88vh, 46rem); display: grid; place-items: center; overflow: hidden; text-align: center; }
    .hero-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .hero::after { content: ''; position: absolute; inset: 0;
      background: linear-gradient(180deg, rgb(60 45 30 / .25), rgb(60 45 30 / .15) 70%, #fff); }
    .hero-inner { position: relative; z-index: 1; color: #fff; padding-block: 5rem; max-width: 44rem; }
    .hero h1 { text-shadow: 0 2px 20px rgb(0 0 0 / .25); }
    .lead { font-size: 1.1rem; margin: 0 0 .4rem; color: rgb(255 255 255 / .92); }
    .badge { display: inline-flex; align-items: center; gap: .4rem; margin: 1.5rem 0 2rem; padding: .45rem 1rem;
      border-radius: 999px; background: rgb(255 255 255 / .18); border: 1px solid rgb(255 255 255 / .3);
      font-size: .82rem; backdrop-filter: blur(6px); --icon-size: .9rem; }

    .intro { display: grid; grid-template-columns: 1fr 1.1fr; gap: 4rem; align-items: center; }
    .portrait-wrap { position: relative; max-width: 26rem; }
    .portrait-wrap img { border-radius: 1.5rem; box-shadow: var(--shadow-soft); width: 100%; height: auto; object-fit: cover; }
    .years { position: absolute; right: -1rem; bottom: -1.25rem; background: #fff; border-radius: 1rem;
      padding: .75rem 1rem; box-shadow: var(--shadow-soft); display: grid; }
    .years strong { font-family: var(--font-serif); font-size: 1.6rem; color: var(--primary); line-height: 1; }
    .years span { font-size: .8rem; color: var(--muted-foreground); }
    .dots { padding: 0; margin: 0 0 2rem; list-style: none; display: grid; gap: .55rem; }
    .dots li { position: relative; padding-left: 1.1rem; }
    .dots li::before { content: ''; position: absolute; left: 0; top: .6em; width: .45rem; height: .45rem; border-radius: 50%; background: var(--primary); }

    .when { background: linear-gradient(135deg, var(--cream), #fbf7f1); }
    /* minmax(0, 1fr): a plain 1fr column can't shrink below its longest word, which pushed the cards
       past the screen edge on phones. */
    .when-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem; max-width: 50rem; margin-inline: auto; }
    .when-grid .card { display: grid; gap: 1rem; align-content: start; min-height: 9rem; }
    .when-grid p { margin: 0; font-weight: 500; overflow-wrap: break-word; hyphens: auto; }
    .cta-band { background: #f8f8f6; text-align: center; padding: 3rem 1rem; }

    @media (max-width: 768px) {
      .intro { grid-template-columns: 1fr; gap: 3rem; }
      .portrait-wrap { margin-inline: auto; }
      .when-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 480px) {
      .when-grid { grid-template-columns: 1fr; }
      .when-grid .card { min-height: 0; grid-template-columns: auto 1fr; align-items: center; padding: 1.25rem; }
    }
  `,
})
export class Home {
  protected readonly focus = FOCUS_AREAS;
  protected readonly when = WHEN_TO_COME;

  constructor() {
    inject(SeoService).set({ path: '/', jsonLd: LOCAL_BUSINESS_LD });
  }
}
