import { MetadataRoute } from 'next';
import { DataService } from '@/services/data-service';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://abrar-astafaraiz.vercel.app';
  const content = DataService.getPublishedContent();

  const projectRoutes: MetadataRoute.Sitemap = content.projects
    .filter((p) => p.is_visible !== false && p.publication_status === 'published')
    .map((p) => ({
      url: `${siteUrl}/projects/${p.slug}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    }));

  const routes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}`,
      lastModified: content.lastUpdated ? new Date(content.lastUpdated) : new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    ...projectRoutes,
  ];

  return routes;
}
