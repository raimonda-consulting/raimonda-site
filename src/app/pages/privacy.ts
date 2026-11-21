import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../content/site.config';
import { ConsentService } from '../core/consent.service';
import { SeoService } from '../core/seo.service';
import { BookingLink } from '../booking/booking-dialog';

/**
 * DRAFT privacy policy. It describes what the site actually does (booking form fields, Firestore in
 * Warsaw, Telegram + Gmail notifications, rate limiting, GTM/Google Analytics on the real domain), but it
 * is NOT legal advice: the consultant or a lawyer must review it, fill in the [bracketed] gaps
 * (legal status, contact email, retention period, date), and then set DRAFT to false.
 */
const DRAFT = true;

@Component({
  selector: 'app-privacy',
  imports: [BookingLink, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="section">
      <div class="container narrow">
        @if (draft) {
          <p class="draft" role="note">
            Черновик: текст требует проверки и дополнения (поля в квадратных скобках) перед публикацией.
          </p>
        }
        <h1>Политика конфиденциальности</h1>
        <p class="muted">Редакция от [дата]</p>

        <h2>1. Кто обрабатывает данные</h2>
        <p>
          Оператор персональных данных — {{ site.name }} [правовой статус, IDNO при наличии],
          {{ site.address.street }}, {{ site.address.city }}.
          По вопросам, связанным с персональными данными, пишите на [адрес электронной почты].
        </p>

        <h2>2. Какие данные мы получаем</h2>
        <p>Когда вы оставляете заявку на консультацию через форму на сайте:</p>
        <ul>
          <li>имя, адрес электронной почты и номер телефона;</li>
          <li>желаемые дату и время встречи;</li>
          <li>подтверждение того, что вы ознакомлены со стоимостью консультации.</li>
        </ul>
        <p>
          Вместе с заявкой автоматически сохраняются технические данные: время отправки, сведения о браузере
          (user agent) и зашифрованный отпечаток IP-адреса (хеш). Сам IP-адрес не хранится.
        </p>

        <h2>3. Зачем мы их используем</h2>
        <ul>
          <li>чтобы связаться с вами, подтвердить время и провести консультацию;</li>
          <li>чтобы защитить форму от спама и злоупотреблений (ограничение количества заявок с одного адреса).</li>
        </ul>
        <p>
          Мы обрабатываем данные на основании вашего согласия, которое вы даёте, отправляя форму,
          и для подготовки консультации по вашему запросу. Данные не продаются и не используются для рассылок.
        </p>

        <h2>4. Где хранятся данные и кто их видит</h2>
        <ul>
          <li>Заявки хранятся в базе данных Google Cloud Firestore в дата-центре в Варшаве (Польша, ЕС).</li>
          <li>
            Уведомление о новой заявке приходит консультанту в Telegram и по электронной почте (Gmail).
            Эти сервисы получают содержание заявки только для доставки уведомления.
          </li>
          <li>Сайт размещён на платформе Cloudflare Pages.</li>
        </ul>
        <p>Доступ к заявкам есть только у {{ site.name }}.</p>

        <h2>5. Сколько хранятся данные</h2>
        <p>
          Заявки хранятся [например, 12 месяцев после консультации], затем удаляются.
          Технические данные для защиты от спама удаляются автоматически в течение часа.
        </p>

        <h2>6. Файлы cookie и аналитика</h2>
        <p>
          Сайт может использовать Google Analytics (посещаемость сайта) и Google Ads (оценка и показ рекламы)
          через Google Tag Manager. Они загружаются <strong>только с вашего согласия</strong>, которое вы даёте
          в окне о файлах cookie; без согласия сайт не передаёт в Google никаких данных. С согласия эти сервисы
          сохраняют в браузере cookie (например, _ga, _gcl_au) сроком до 2 лет.
        </p>
        <p>
          Ваш выбор хранится в браузере 12 месяцев. Изменить или отозвать согласие можно в любой момент —
          <button type="button" class="link" (click)="consent.open()">настройки cookie</button>
          (ссылка также есть внизу каждой страницы). При отзыве согласия ранее сохранённые cookie Google удаляются.
        </p>

        <h2>7. Ваши права</h2>
        <p>
          Вы можете в любой момент запросить доступ к своим данным, их исправление или удаление, а также отозвать
          согласие — напишите на [адрес электронной почты]. Если вы считаете, что ваши права нарушены, вы можете
          обратиться в Национальный центр по защите персональных данных Республики Молдова.
        </p>

        <p class="back"><a routerLink="/consultations" fragment="booking" appBooking="privacy">Вернуться к записи на консультацию</a></p>
      </div>
    </article>
  `,
  styles: `
    .narrow { max-width: 48rem; }
    h1 { font-size: clamp(2rem, 4.5vw, 3rem); margin-bottom: .5rem; }
    h2 { font-size: 1.4rem; margin: 2.25rem 0 .75rem; }
    p, li { line-height: 1.75; color: hsl(220 12% 28%); }
    ul { padding-left: 1.25rem; }
    li { margin-bottom: .4rem; }
    li::marker { color: var(--primary); }
    .muted { color: var(--muted-foreground); }
    .draft { background: #fff4d6; border: 1px solid #e8c766; border-radius: .75rem; padding: .85rem 1.1rem; color: #6b5200; font-weight: 500; }
    .link { background: none; border: 0; padding: 0; font: inherit; color: var(--primary); text-decoration: underline; cursor: pointer; }
    .back { margin-top: 2.5rem; }
    .back a { color: var(--primary); display: inline-block; padding-block: .75rem; margin-block: -.75rem; /* 44px tap area */ }
  `,
})
export class Privacy {
  protected readonly site = SITE;
  protected readonly draft = DRAFT;
  protected readonly consent = inject(ConsentService);

  constructor() {
    inject(SeoService).set({
      path: '/privacy',
      title: 'Политика конфиденциальности',
      description: 'Как сайт обрабатывает данные из формы записи на консультацию.',
    });
  }
}
