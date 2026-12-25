import { publicArticleSources } from './article-sources.mjs';

export interface Article {
  slug: string;
  title: string;
  description: string;
  publishDate: string;
  readTime: string;
  category: string;
  tags: string[];
  author: string;
  content: string;
}

function deriveCategory(data: Record<string, unknown>): string {
  if (data.category && typeof data.category === 'string') return data.category;
  const tags = Array.isArray(data.tags) ? (data.tags as string[]) : [];
  if (tags.length === 0) return '';
  // Map common tags to display categories
  const tagLower = tags.map((t) => t.toLowerCase());
  if (tagLower.some((t) => t.includes('finops') || t.includes('fin ops'))) return 'FinOps';
  if (tagLower.some((t) => t.includes('kubernetes') || t === 'k8s')) return 'Kubernetes';
  if (tagLower.some((t) => t.includes('machine learning') || t.includes('ml') || t === 'gpu' || t.includes('ai/ml'))) return 'AI/ML';
  if (tagLower.some((t) => t === 'aws' || t.includes('amazon web'))) return 'AWS';
  if (tagLower.some((t) => t.includes('soc') || t.includes('security'))) return 'Security';
  if (tagLower.some((t) => t.includes('cloud cost') || t.includes('cloud costs'))) return 'Cloud Costs';
  return tags[0];
}

function toArticle(source: ReturnType<typeof publicArticleSources>[number]): Article {
  const { slug, data, publishDate, content } = source;
  return {
    slug,
    title: (data.title as string) || '',
    description: (data.description as string) || '',
    publishDate,
    readTime: (data.readTime as string) || '8 min',
    category: deriveCategory(data),
    tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
    author: (data.author as string) || 'Cesar',
    content,
  };
}

export function getAllArticles(): Article[] {
  const allArticlesData = publicArticleSources().map(toArticle);
  return allArticlesData.sort((a, b) => {
    const da = a.publishDate ? new Date(a.publishDate).getTime() : 0;
    const db = b.publishDate ? new Date(b.publishDate).getTime() : 0;
    return db - da;
  });
}

export function getArticle(slug: string): Article | null {
  if (!slug) return null;
  const source = publicArticleSources(slug)[0];
  return source ? toArticle(source) : null;
}

export function getAdjacentArticles(slug: string): { prev: Article | null; next: Article | null } {
  const articles = getAllArticles(); // sorted newest first
  const idx = articles.findIndex((a) => a.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  // "next" in terms of UI = older article (higher index = older)
  // "prev" in terms of UI = newer article (lower index = newer)
  return {
    prev: idx > 0 ? articles[idx - 1] : null,       // newer
    next: idx < articles.length - 1 ? articles[idx + 1] : null, // older
  };
}
