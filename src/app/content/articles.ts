/**
 * Articles live as Markdown files in content/articles/ (see content/articles/README.md).
 * scripts/build-articles.mjs turns them into articles.generated.ts before every build / `npm start`.
 */
import { GENERATED_ARTICLES } from './articles.generated';

export interface Article {
  slug: string;
  date: string; // ISO yyyy-mm-dd
  title: string;
  excerpt: string;
  image: string;
  /** Article body, already converted from Markdown at build time. */
  html: string;
  /** Only present in local dev (`npm start`); drafts are never built for the live site. */
  draft?: boolean;
}

/** Newest first. */
export const ARTICLES: Article[] = GENERATED_ARTICLES;

export const findArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);
