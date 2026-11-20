/**
 * Create a new article draft:
 *
 *   npm run new-article -- "Заголовок статьи"
 *   npm run new-article -- "Заголовок статьи" my-custom-url
 *
 * Writes content/articles/<slug>.md with today's date and `draft: true`.
 * The URL slug is transliterated from the title unless you pass one.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [title, slugArg] = process.argv.slice(2);

if (!title) {
  console.error('Usage: npm run new-article -- "Заголовок статьи" [url-slug]');
  process.exit(1);
}

const RU = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[а-яё]/g, (c) => RU[c])
    .normalize('NFKD') // ă â î ș ț -> a a i s t
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .slice(0, 6) // keep URLs short
    .join('-');

const slug = slugArg ? slugify(slugArg) : slugify(title);
if (!slug) {
  console.error('Could not make a URL from that title; pass one explicitly as the second argument.');
  process.exit(1);
}
const file = join(root, 'content/articles', `${slug}.md`);
if (existsSync(file)) {
  console.error(`${relative(root, file)} already exists.`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  file,
  `---
title: ${JSON.stringify(title)}
date: ${today}
excerpt: "Одно-два предложения: показываются в списке статей и в Google."
image: /images/blog/${slug}.jpg
draft: true
---

Первый абзац статьи.

## Подзаголовок

Текст. **Жирный**, *курсив*, [ссылка](/contact).

- пункт списка;
- ещё пункт.
`,
);

console.log(`Created ${relative(root, file)}
  URL:   /blog/${slug}
  Image: put a 1200×675 JPG at public/images/blog/${slug}.jpg
  Preview with "npm start", then delete the "draft: true" line to publish.`);
