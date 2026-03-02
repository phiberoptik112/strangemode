import { defineCollection, z } from 'astro:content';

const postSchema = z.object({
  title:       z.string(),
  description: z.string().optional(),
  pubDate:     z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  tags:        z.array(z.string()).default([]),
  draft:       z.boolean().default(false),
  ogImage:     z.string().optional(),
});

export const collections = {
  blog: defineCollection({ type: 'content', schema: postSchema }),
  dev:  defineCollection({ type: 'content', schema: postSchema }),
  work: defineCollection({ type: 'content', schema: postSchema }),
};
