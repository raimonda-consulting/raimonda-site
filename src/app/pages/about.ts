import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SeoService } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { RouterLink } from '@angular/router';
import { ConsultationInfo } from '../shared/sections';
import { BookingLink } from '../booking/booking-dialog';

@Component({
  selector: 'app-about',
  imports: [BookingLink, RouterLink, Icon, ConsultationInfo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section">
      <div class="container about">
        <div class="portrait-wrap">
          <img src="/images/portrait.jpg" alt="Раймонда Шахрай" width="420" height="560">
          <div class="years"><strong>30+</strong><span>лет практики</span></div>
        </div>
        <div class="text">
          <h1>О специалисте</h1>
          <p class="hello">Меня зовут Раймонда Шахрай.</p>
          <p>Более 30 лет моя профессиональная деятельность связана с работой с людьми, их развитием, взаимоотношениями и принятием важных решений.</p>
          <p>Мой путь включает работу с детьми и родителями, опыт в сфере управления персоналом в крупных компаниях, развитие собственного консалтингового бизнеса, а также многолетнее консультирование предпринимателей, руководителей, специалистов и семей.</p>
          <p>На протяжении многих лет ко мне обращаются люди, которые проходят через сложные периоды в жизни: кризисы в отношениях, развод, переоценку жизненных ценностей, эмоциональное выгорание, чувство одиночества, вопросы карьеры, бизнеса и личного выбора.</p>
          <p>Особое место в моей практике занимает работа с предпринимателями, руководителями и людьми, которые несут высокую ответственность за свои решения. Нередко именно тем, кто привык быть сильным и принимать решения за других, бывает сложнее всего разобраться в собственных переживаниях и найти ответ на вопрос, что делать дальше.</p>
          <p>Многолетний опыт показывает, что за внешне похожими жизненными ситуациями часто скрываются совершенно разные причины. Именно поэтому я убеждена, что универсальных решений не существует, а каждая история требует внимательного и индивидуального подхода.</p>
          <blockquote>В своей работе я придерживаюсь простого принципа: каждый кризис может стать точкой роста, если понять его причины и увидеть новые возможности.</blockquote>
          <p>Главная задача консультации — помочь человеку лучше понять себя, увидеть ситуацию шире и найти решение, которое будет соответствовать его ценностям, жизненным обстоятельствам и целям.</p>
          <p>Консультации проводятся очно в Кишинёве и онлайн для русскоязычных клиентов из разных стран мира. Стоимость первой ознакомительной встречи составляет 50 евро.</p>
        </div>
      </div>
    </section>

    <app-consultation-info />

    <section class="section approach">
      <div class="container narrow">
        <h2>Подход к работе</h2>
        <p class="big">Каждая жизненная ситуация уникальна.</p>
        <p class="muted">Главная задача консультации — помочь человеку увидеть ситуацию шире и найти собственное решение.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head"><h2>Где проходят консультации</h2></div>
        <div class="places">
          <div class="card" style="background: var(--tint-peach)">
            <span class="icon-badge"><app-icon name="pin" /></span>
            <h3>Кишинев</h3><p class="muted">Очно</p>
          </div>
          <div class="card" style="background: var(--tint-mint)">
            <span class="icon-badge"><app-icon name="globe" /></span>
            <h3>Онлайн</h3><p class="muted">Из любой точки мира</p>
          </div>
        </div>
      </div>
    </section>

    <div class="cta-band">
      <a routerLink="/contact" fragment="booking" appBooking="about" class="btn btn-primary">Записаться на консультацию <app-icon name="arrow" /></a>
    </div>
  `,
  styles: `
    .about { display: grid; grid-template-columns: .85fr 1.15fr; gap: 4rem; align-items: start; }
    .portrait-wrap { position: sticky; top: 6.5rem; }
    .portrait-wrap img { border-radius: 1.5rem; box-shadow: var(--shadow-soft); width: 100%; height: auto; }
    .years { position: absolute; right: -1rem; bottom: -1.25rem; background: #fff; border-radius: 1rem; padding: .75rem 1rem; box-shadow: var(--shadow-soft); display: grid; }
    .years strong { font-family: var(--font-serif); font-size: 1.6rem; color: var(--primary); line-height: 1; }
    .years span { font-size: .8rem; color: var(--muted-foreground); }
    .text p { color: var(--muted-foreground); }
    .hello { font-family: var(--font-serif); font-size: 1.5rem; color: var(--foreground) !important; }
    blockquote { margin: 1.5rem 0; padding: 1.25rem 1.5rem; border-left: 3px solid var(--primary); background: var(--accent);
      border-radius: 0 1rem 1rem 0; font-family: var(--font-serif); font-size: 1.3rem; font-style: italic; }
    .approach { background: var(--cream); text-align: center; }
    .narrow { max-width: 42rem; }
    .big { font-family: var(--font-serif); font-size: 1.6rem; }
    .places { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; max-width: 36rem; margin-inline: auto; }
    .places .card { text-align: center; display: grid; justify-items: center; gap: .25rem; }
    .places h3 { margin: .5rem 0 0; }
    .places p { margin: 0; }
    @media (max-width: 860px) {
      .about { grid-template-columns: 1fr; }
      .portrait-wrap { position: relative; top: 0; max-width: 24rem; margin-inline: auto; }
    }
  `,
})
export class About {
  constructor() {
    inject(SeoService).set({
      path: '/about',
      title: 'О специалисте',
      description: 'Раймонда Шахрай — более 30 лет практики консультирования: отношения, кризисы, важные жизненные решения. Кишинев и онлайн.',
    });
  }
}
