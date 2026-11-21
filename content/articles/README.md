# Статьи / Articles

Each `.md` file in this folder is one article on <https://raimondaconsulting.com/blog>.
The file name is the address: `krizis-posle-35.md` → `/blog/krizis-posle-35`.
After a push to `main` the site rebuilds by itself (~2 min). The blog list, the article page,
"Другие статьи" and `sitemap.xml` all update automatically.

## File format

```markdown
---
title: "Заголовок статьи"
date: 2025-03-15
excerpt: "Одно-два предложения: показываются в списке статей и в Google."
image: /images/blog/my-article.jpg
draft: true
---

Первый абзац.

## Подзаголовок

Обычный текст, **жирный**, *курсив*, [ссылка](/consultations).

- пункт списка;
- ещё пункт.

> Цитата.

![Описание картинки](/images/blog/photo-inside.jpg)
```

| Field | Rule |
|---|---|
| `title` | In quotes if it contains `:` |
| `date` | `YYYY-MM-DD`. Articles are sorted newest first by this date |
| `excerpt` | 1–2 sentences. Also used as the Google description |
| `image` | Path under `public/`. Use 1200×675 (16:9) JPG, under ~300 KB |
| `draft` | `true` = only visible locally (`npm start`), never on the live site. Delete the line to publish |

The file name must be lowercase Latin letters, digits and dashes.

## Three ways to add an article

**1. Command line (fastest):**

```powershell
npm run new-article -- "Заголовок статьи"
```

This creates `content/articles/<slug>.md` as a draft with today's date. Write the text,
put the image in `public/images/blog/`, check it with `npm start`, delete `draft: true`, then commit and push.

**2. In the browser on GitHub (no tools needed):**

1. Open the repo → `public/images/blog` → **Add file → Upload files**, and upload the cover image.
2. Open `content/articles` → **Add file → Create new file**, name it `my-article.md`,
   and paste the template above.
3. **Commit changes** to `main`. The site updates in ~2 minutes (watch the **Actions** tab).

To try it on a preview URL first, choose "Create a new branch" when committing. The Actions run
then prints a `https://<branch>.raimonda-site.pages.dev` link.

**3. Editing an existing article:** open its `.md` file on GitHub → pencil icon → commit.

If a file has a mistake (a missing field or a bad date), the build stops with a message naming
the file and the problem, and the live site stays as it was.
