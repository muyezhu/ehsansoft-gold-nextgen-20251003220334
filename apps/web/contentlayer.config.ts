import { defineDocumentType, makeSource } from 'contentlayer/source-files';
import rehypePrettyCode from 'rehype-pretty-code';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import remarkGfm from 'remark-gfm';

export const FAQ = defineDocumentType(() => ({
  name: 'FAQ',
  filePathPattern: 'faq/**/*.mdx',
  contentType: 'mdx',
  fields: {
    title: {
      type: 'string',
      required: true,
    },
    category: {
      type: 'string',
      required: true,
    },
    tags: {
      type: 'list',
      of: { type: 'string' },
      required: true,
    },
    excerpt: {
      type: 'string',
      required: false,
    },
    published: {
      type: 'boolean',
      default: true,
    },
    sortOrder: {
      type: 'number',
      default: 999,
    },
    updatedAt: {
      type: 'date',
      required: false,
    },
  },
  computedFields: {
    slug: {
      type: 'string',
      resolve: (doc) => doc._raw.flattenedPath.replace(/^faq\//, ''),
    },
    url: {
      type: 'string',
      resolve: (doc) => `/faq/${doc._raw.flattenedPath.replace(/^faq\//, '')}`,
    },
  },
}));

export const AcademyArticle = defineDocumentType(() => ({
  name: 'AcademyArticle',
  filePathPattern: 'academy/**/*.mdx',
  contentType: 'mdx',
  fields: {
    title: {
      type: 'string',
      required: true,
    },
    excerpt: {
      type: 'string',
      required: true,
    },
    coverImage: {
      type: 'string',
      required: true,
    },
    category: {
      type: 'string',
      required: true,
    },
    tags: {
      type: 'list',
      of: { type: 'string' },
      required: true,
    },
    readTime: {
      type: 'number',
      required: true,
    },
    publishedAt: {
      type: 'date',
      required: true,
    },
    popular: {
      type: 'boolean',
      default: false,
    },
    author: {
      type: 'json',
      required: true,
    },
    published: {
      type: 'boolean',
      default: true,
    },
    relatedArticles: {
      type: 'list',
      of: { type: 'string' },
      required: false,
    },
  },
  computedFields: {
    slug: {
      type: 'string',
      resolve: (doc) => doc._raw.flattenedPath.replace(/^academy\//, ''),
    },
    url: {
      type: 'string',
      resolve: (doc) => `/academy/${doc._raw.flattenedPath.replace(/^academy\//, '')}`,
    },
  },
}));

export default makeSource({
  contentDirPath: 'content',
  documentTypes: [FAQ, AcademyArticle],
  mdx: {
    remarkPlugins: [remarkGfm],
    rehypePlugins: [
      rehypeSlug,
      [
        rehypePrettyCode,
        {
          theme: 'github-dark',
          onVisitLine(node) {
            // Prevent lines from collapsing in `display: grid` mode, and
            // allow empty lines to be copy/pasted
            if (node.children.length === 0) {
              node.children = [{ type: 'text', value: ' ' }];
            }
          },
          onVisitHighlightedLine(node) {
            node.properties.className.push('highlighted');
          },
          onVisitHighlightedWord(node) {
            node.properties.className = ['word'];
          },
        },
      ],
      [
        rehypeAutolinkHeadings,
        {
          properties: {
            className: ['anchor'],
          },
        },
      ],
    ],
  },
}); 