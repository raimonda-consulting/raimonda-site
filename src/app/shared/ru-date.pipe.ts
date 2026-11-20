import { Pipe, PipeTransform } from '@angular/core';

const FMT = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** '2025-03-15' -> '15 марта 2025 г.' (no Angular locale data needed). */
@Pipe({ name: 'ruDate' })
export class RuDatePipe implements PipeTransform {
  transform(iso: string): string {
    return FMT.format(new Date(iso + 'T00:00:00Z'));
  }
}
