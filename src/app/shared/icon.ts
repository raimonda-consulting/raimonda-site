import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type Shape =
  | { d: string }
  | { c: [number, number, number] }
  | { r: [number, number, number, number, number] };

/** Minimal inline icon set (Lucide-style, 24x24, stroke). */
const ICONS: Record<string, Shape[]> = {
  heart: [{ d: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' }],
  users: [
    { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' },
    { c: [9, 7, 4] },
    { d: 'M22 21v-2a4 4 0 0 0-3-3.87' },
    { d: 'M16 3.13a4 4 0 0 1 0 7.75' },
  ],
  shield: [{ d: 'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z' }],
  brain: [
    { d: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z' },
    { d: 'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12' },
  ],
  globe: [{ c: [12, 12, 10] }, { d: 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20' }, { d: 'M2 12h20' }],
  compass: [
    { c: [12, 12, 10] },
    { d: 'm16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z' },
  ],
  message: [{ d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' }],
  search: [{ c: [11, 11, 8] }, { d: 'm21 21-4.3-4.3' }],
  bulb: [
    { d: 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5' },
    { d: 'M9 18h6' },
    { d: 'M10 22h4' },
  ],
  pin: [
    { d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0' },
    { c: [12, 10, 3] },
  ],
  wallet: [
    { d: 'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1' },
    { d: 'M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4' },
  ],
  clock: [{ c: [12, 12, 10] }, { d: 'M12 6v6l4 2' }],
  video: [
    { d: 'm16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5' },
    { r: [2, 6, 14, 12, 2] },
  ],
  arrow: [{ d: 'M5 12h14' }, { d: 'm12 5 7 7-7 7' }],
  back: [{ d: 'm12 19-7-7 7-7' }, { d: 'M19 12H5' }],
  check: [{ c: [12, 12, 10] }, { d: 'm9 12 2 2 4-4' }],
  menu: [{ d: 'M4 6h16' }, { d: 'M4 12h16' }, { d: 'M4 18h16' }],
  close: [{ d: 'M18 6 6 18' }, { d: 'm6 6 12 12' }],
};

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'icon', 'aria-hidden': 'true' },
  styles: `:host{display:inline-flex;line-height:0} svg{width:var(--icon-size,1.25rem);height:var(--icon-size,1.25rem)}`,
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"
         stroke-linecap="round" stroke-linejoin="round">
      @for (s of shapes(); track $index) {
        @if ('d' in s) { <path [attr.d]="s.d" /> }
        @else if ('c' in s) { <circle [attr.cx]="s.c[0]" [attr.cy]="s.c[1]" [attr.r]="s.c[2]" /> }
        @else { <rect [attr.x]="s.r[0]" [attr.y]="s.r[1]" [attr.width]="s.r[2]" [attr.height]="s.r[3]" [attr.rx]="s.r[4]" /> }
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<string>();
  protected readonly shapes = computed(() => ICONS[this.name()] ?? []);
}
