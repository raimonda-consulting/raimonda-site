import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAV, SITE } from '../content/site.config';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon],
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
        <div>
          <h4>Навигация</h4>
          <ul>
            @for (item of links; track item.path) {
              <li><a [routerLink]="item.path">{{ item.label }}</a></li>
            }
          </ul>
        </div>
        <div>
          <h4>Контакты</h4>
          <p class="addr"><app-icon name="pin" /> <span>{{ site.address.street }}<br>{{ site.address.city }}</span></p>
          <a routerLink="/contact" fragment="booking" class="book">Записаться на консультацию <app-icon name="arrow" /></a>
        </div>
      </div>
      <div class="container bottom">© {{ year }} {{ site.name }}. Все права защищены.</div>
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
    .bottom { border-top: 1px solid var(--border); margin-top: 3rem; padding-block: 1.5rem; font-size: .85rem; color: var(--muted-foreground); text-align: center; }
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
  protected readonly links = NAV.filter((n) => n.path !== '/');
  protected readonly year = new Date().getFullYear();
}
