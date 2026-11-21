import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NAV, SITE } from '../content/site.config';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="header">
      <div class="container bar">
        <a routerLink="/" class="brand" (click)="open.set(false)">{{ site.name }}</a>

        <nav class="nav" [class.open]="open()" aria-label="Основная навигация">
          @for (item of nav; track item.path) {
            <a [routerLink]="item.path" routerLinkActive="active"
               [routerLinkActiveOptions]="{ exact: item.path === '/' }"
               (click)="open.set(false)">{{ item.label }}</a>
          }
          <a routerLink="/contact" fragment="booking" class="btn btn-primary cta-mobile" (click)="open.set(false)">Записаться</a>
        </nav>

        <a routerLink="/contact" fragment="booking" class="btn btn-primary cta">Записаться</a>

        <button type="button" class="burger" (click)="open.set(!open())"
                [attr.aria-expanded]="open()" aria-label="Меню">
          <app-icon [name]="open() ? 'close' : 'menu'" />
        </button>
      </div>
    </header>
  `,
  styles: `
    .header {
      position: sticky; top: 0; z-index: 50;
      background: rgb(245 239 230 / 0.92);
      backdrop-filter: blur(10px);
      box-shadow: 0 4px 24px -12px rgb(0 0 0 / 0.15);
    }
    .bar { display: flex; align-items: center; gap: 2rem; height: 4.5rem; }
    .brand {
      font-family: var(--font-serif); font-size: 1.6rem; font-weight: 600;
      text-decoration: none; white-space: nowrap; margin-right: auto;
      padding-block: .25rem; /* 44px+ tap area; the header bar centers it, so nothing moves */
    }
    .nav { display: flex; gap: 2rem; }
    .nav a:not(.btn) {
      position: relative; text-decoration: none; font-size: 0.95rem; font-weight: 500;
      color: hsl(220 15% 30%); padding-block: 0.4rem; transition: color .2s;
    }
    .nav a:not(.btn):hover, .nav a.active { color: var(--primary); }
    .nav a.active::after {
      content: ''; position: absolute; left: 0; right: 0; bottom: -2px;
      height: 2px; border-radius: 2px; background: var(--primary);
    }
    .cta-mobile, .burger { display: none; }
    .burger {
      background: none; border: 0; padding: .625rem; margin-right: -.125rem; cursor: pointer; color: var(--foreground); /* 44px tap area */
      --icon-size: 1.5rem;
    }
    @media (max-width: 1024px) {
      .cta { display: none; }
      .burger { display: inline-flex; }
      .nav {
        position: absolute; top: 4.5rem; left: 0; right: 0;
        flex-direction: column; gap: 0; padding: 0.5rem 1.5rem 1.5rem;
        background: var(--cream); box-shadow: 0 12px 24px -12px rgb(0 0 0 / .2);
        display: none;
      }
      .nav.open { display: flex; }
      .nav a:not(.btn) { padding-block: .85rem; border-bottom: 1px solid var(--border); }
      .nav a.active::after { display: none; }
      .cta-mobile { display: inline-flex; justify-content: center; margin-top: 1rem; }
    }
  `,
})
export class Header {
  protected readonly nav = NAV;
  protected readonly site = SITE;
  protected readonly open = signal(false);
}
