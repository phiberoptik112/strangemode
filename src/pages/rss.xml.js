import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context) {
  const [blogPosts, devPosts] = await Promise.all([
    getCollection('blog', ({ data }) => !data.draft),
    getCollection('dev',  ({ data }) => !data.draft),
  ]);

  const allPosts = [...blogPosts, ...devPosts].sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
  );

  return rss({
    title:       'strangemode.dev',
    description: 'A dark, terminal-aesthetic personal hub by a developer, audio nerd, and creative technologist.',
    site:        context.site,
    items:       allPosts.map((post) => ({
      title:       post.data.title,
      description: post.data.description,
      pubDate:     post.data.pubDate,
      link:        `/${post.collection}/${post.slug}/`,
    })),
    customData: `<language>en-us</language>`,
  });
}
