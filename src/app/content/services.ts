export interface Service {
  /** Anchor on /services (e.g. /services#emigraciya), used by the footer links. */
  id: string;
  title: string;
  /** Short name for compact places (footer topic line). */
  short: string;
  text: string;
  image: string;
}

export const SERVICES: Service[] = [
  {
    id: 'semya',
    short: 'Отношения',
    title: 'Отношения и семья',
    text: 'Кризисы в отношениях, конфликты, эмоциональная дистанция, потеря взаимопонимания и поиск баланса между близостью и личным пространством.',
    image: '/images/service-family.jpg',
  },
  {
    id: 'razvod',
    short: 'Развод',
    title: 'Развод и сложные решения',
    text: 'Период расставания, принятие непростых решений, восстановление внутренней устойчивости и поиск новых ориентиров после завершения отношений.',
    image: '/images/service-crisis.jpg',
  },
  {
    id: 'krizis-35',
    short: 'Кризис 35+',
    title: 'Кризис после 35 и переоценка ценностей',
    text: 'Кризис среднего возраста, потеря смысла, эмоциональное выгорание, переосмысление жизненных приоритетов и поиск нового направления.',
    image: '/images/service-decisions.jpg',
  },
  {
    id: 'emigraciya',
    short: 'Эмиграция',
    title: 'Эмиграция и адаптация',
    text: 'Переезд в другую страну, чувство одиночества, адаптация к новой среде, поиск внутренней опоры и уверенности в период перемен.',
    image: '/images/service-emigration.jpg',
  },
  {
    id: 'karera',
    short: 'Карьера',
    title: 'Карьера, бизнес и высокая ответственность',
    text: 'Сложные профессиональные ситуации, управление изменениями, принятие решений, эмоциональная нагрузка и поиск баланса между работой и личной жизнью.',
    image: '/images/service-career.jpg',
  },
  {
    id: 'vybor',
    short: 'Личный выбор',
    title: 'Личный выбор и новые ориентиры',
    text: 'Ситуации, когда важно разобраться в себе, понять свои истинные потребности и определить дальнейший путь в жизни.',
    image: '/images/service-choice.jpg',
  },
];

/** "Основные направления" bullet list on the home page. */
export const FOCUS_AREAS = [
  'отношения, семейные кризисы и разводы',
  'кризис среднего возраста',
  'важные жизненные решения',
  'эмоциональное выгорание и потеря смысла',
  'чувство одиночества',
  'эмиграция и адаптация',
  'сложные личные и профессиональные ситуации',
];

/** "Когда стоит обратиться" cards on the home page. */
export const WHEN_TO_COME: { label: string; icon: string; tint: string }[] = [
  { label: 'Кризис в отношениях', icon: 'heart', tint: 'rose' },
  { label: 'Мысли о разводе', icon: 'users', tint: 'peach' },
  { label: 'Чувство одиночества', icon: 'shield', tint: 'sky' },
  { label: 'Сложный жизненный период', icon: 'brain', tint: 'lilac' },
  { label: 'Эмиграция и адаптация', icon: 'globe', tint: 'mint' },
  { label: 'Необходимость принять важное решение', icon: 'compass', tint: 'butter' },
];

export const STEPS = [
  { icon: 'message', label: 'Вы записываетесь на консультацию' },
  { icon: 'search', label: 'Мы обсуждаем вашу ситуацию' },
  { icon: 'bulb', label: 'Вместе ищем причины и возможные решения' },
];
