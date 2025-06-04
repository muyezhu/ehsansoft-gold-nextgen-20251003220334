"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  Clock,
  Calendar,
  Facebook,
  Twitter,
  Linkedin,
  Copy,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  BookOpen
} from 'lucide-react';
import { allAcademyArticles } from 'contentlayer/generated';
import { MDXContent } from '../MDXContent';

// Types for article content
interface ArticleContent {
  id: string;
  title: string;
  slug: string;
  content: string;
  coverImage: string;
  category: string;
  categoryName: string;
  author: {
    name: string;
    avatar: string;
    role: string;
  };
  tags: string[];
  readTime: number;
  publishedAt: string;
  relatedArticles: RelatedArticle[];
}

interface RelatedArticle {
  slug: string;
  title: string;
  coverImage: string;
  category: string;
}


// Categories mapping
const CATEGORIES: Record<string, string> = {
  'basics': 'مبانی سرمایه‌گذاری در طلا',
  'strategies': 'استراتژی‌های معاملاتی',
  'guides': 'راهنمای کاربردی',
  'video-tutorials': 'آموزش‌های ویدیویی',
  'market-analysis': 'تحلیل بازار',
  'community': 'انجمن سرمایه‌گذاران',
};

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const router = useRouter();
  const [article, setArticle] = useState<ArticleContent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copySuccess, setCopySuccess] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<'helpful' | 'not-helpful' | null>(null);

  // Format date in Persian
  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(dateString));
  };

  // Load article content from Contentlayer
  useEffect(() => {
    const loadArticle = () => {
      setIsLoading(true);
      const found = allAcademyArticles.find(a => a.slug === params.slug);

      if (!found) {
        router.push('/academy');
        return;
      }

      const related: RelatedArticle[] = (found.relatedArticles ?? [])
        .map(slug => {
          const rel = allAcademyArticles.find(a => a.slug === slug);
          return rel
            ? {
                slug: rel.slug,
                title: rel.title,
                coverImage: rel.coverImage,
                category: rel.category,
              }
            : null;
        })
        .filter(Boolean) as RelatedArticle[];

      setArticle({
        id: found._id,
        title: found.title,
        slug: found.slug,
        content: found.body.code,
        coverImage: found.coverImage,
        category: found.category,
        categoryName: CATEGORIES[found.category],
        author: found.author,
        tags: found.tags,
        readTime: found.readTime,
        publishedAt: new Date(found.publishedAt).toISOString(),
        relatedArticles: related,
      });
      setIsLoading(false);
    };

    if (params.slug) {
      loadArticle();
    }
  }, [params.slug, router]);

  // Handle copy link
  const handleCopyLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 3000);
    });
  };

  // Handle feedback
  const handleFeedback = (type: 'helpful' | 'not-helpful') => {
    // In a real app, this would send feedback to an API
    setFeedbackGiven(type);
    console.log(`User found article ${type}`);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-4xl text-center">
        <h1 className="text-2xl font-bold mb-4">مقاله یافت نشد</h1>
        <p className="text-gray-600 mb-6">متأسفانه مقاله مورد نظر شما یافت نشد.</p>
        <Link 
          href="/academy" 
          className="inline-flex items-center text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft className="w-4 h-4 ml-1" />
          بازگشت به آکادمی
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Breadcrumb */}
      <div className="text-sm text-gray-500 mb-6">
        <Link href="/" className="hover:text-blue-600">خانه</Link>
        <span className="mx-2">/</span>
        <Link href="/academy" className="hover:text-blue-600">آکادمی</Link>
        <span className="mx-2">/</span>
        <Link href={`/academy?category=${article.category}`} className="hover:text-blue-600">
          {article.categoryName}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-gray-700">{article.title}</span>
      </div>

      {/* Article header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">{article.title}</h1>
        
        <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
          <div className="flex items-center">
            <Image
              src={article.author.avatar}
              alt={article.author.name}
              width={40}
              height={40}
              className="rounded-full mr-3"
            />
            <div>
              <div className="font-medium">{article.author.name}</div>
              <div className="text-sm text-gray-500">{article.author.role}</div>
            </div>
          </div>
          
          <div className="flex items-center text-sm text-gray-500">
            <div className="flex items-center ml-4">
              <Calendar className="w-4 h-4 ml-1" />
              {formatDate(article.publishedAt)}
            </div>
            <div className="flex items-center">
              <Clock className="w-4 h-4 ml-1" />
              {article.readTime} دقیقه مطالعه
            </div>
          </div>
        </div>
        
        <div className="relative h-[400px] mb-8 rounded-lg overflow-hidden">
          <Image
            src={article.coverImage}
            alt={article.title}
            fill
            className="object-cover"
          />
        </div>
      </div>

      {/* Article content */}
      <div className="mb-10">
        <div className="prose prose-lg max-w-none">
          <MDXContent code={article.content} />
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-2 mb-8">
        {article.tags.map(tag => (
          <Link
            key={tag}
            href={`/academy?tag=${tag}`}
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-1 rounded-full text-sm transition-colors"
          >
            #{tag}
          </Link>
        ))}
      </div>

      {/* Feedback and share */}
      <div className="border-t border-b border-gray-200 py-6 mb-10">
        <div className="flex flex-col md:flex-row justify-between gap-4">
          {/* Feedback */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">آیا این مقاله برای شما مفید بود؟</h3>
            <div className="flex gap-2">
              <button
                onClick={() => handleFeedback('helpful')}
                disabled={feedbackGiven !== null}
                className={`
                  flex items-center px-4 py-2 text-sm rounded-md
                  ${feedbackGiven === 'helpful'
                    ? 'bg-green-100 text-green-800 border border-green-300'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'
                  }
                `}
              >
                <ThumbsUp className="w-4 h-4 ml-1" />
                بله، مفید بود
              </button>
              <button
                onClick={() => handleFeedback('not-helpful')}
                disabled={feedbackGiven !== null}
                className={`
                  flex items-center px-4 py-2 text-sm rounded-md
                  ${feedbackGiven === 'not-helpful'
                    ? 'bg-red-100 text-red-800 border border-red-300'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'
                  }
                `}
              >
                <ThumbsDown className="w-4 h-4 ml-1" />
                خیر، مفید نبود
              </button>
            </div>
          </div>
          
          {/* Share */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">اشتراک‌گذاری مقاله</h3>
            <div className="flex gap-2">
              <button
                className="bg-[#3b5998] text-white p-2 rounded-full hover:bg-[#3b5998]/80"
                title="اشتراک‌گذاری در فیسبوک"
              >
                <Facebook className="w-5 h-5" />
              </button>
              <button
                className="bg-[#1da1f2] text-white p-2 rounded-full hover:bg-[#1da1f2]/80"
                title="اشتراک‌گذاری در توییتر"
              >
                <Twitter className="w-5 h-5" />
              </button>
              <button
                className="bg-[#0077b5] text-white p-2 rounded-full hover:bg-[#0077b5]/80"
                title="اشتراک‌گذاری در لینکدین"
              >
                <Linkedin className="w-5 h-5" />
              </button>
              <button
                onClick={handleCopyLink}
                className="bg-gray-200 text-gray-800 p-2 rounded-full hover:bg-gray-300"
                title="کپی لینک"
              >
                <Copy className="w-5 h-5" />
              </button>
              {copySuccess && (
                <span className="text-green-600 text-sm self-center">لینک کپی شد!</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related articles */}
      <div className="mb-10">
        <h2 className="text-2xl font-bold mb-6">مقالات مرتبط</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {article.relatedArticles.map(related => (
            <Link
              key={related.id}
              href={`/academy/${related.slug}`}
              className="group"
            >
              <div className="relative h-48 mb-2 overflow-hidden rounded-lg">
                <Image
                  src={related.coverImage}
                  alt={related.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                />
              </div>
              <h3 className="font-medium group-hover:text-blue-600 transition-colors">
                {related.title}
              </h3>
              <div className="text-sm text-gray-500 mt-1">
                {CATEGORIES[related.category]}
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Call to action */}
      <div className="bg-blue-50 rounded-lg p-6 border border-blue-100 mb-10">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="flex-shrink-0">
            <BookOpen className="w-16 h-16 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold mb-2 text-blue-800">مطالب بیشتری مطالعه کنید</h3>
            <p className="text-blue-700 mb-4">
              با مطالعه مقالات آموزشی بیشتر در آکادمی ملی‌گلد، دانش خود را درباره سرمایه‌گذاری در طلا افزایش دهید.
            </p>
            <Link
              href="/academy"
              className="inline-flex items-center px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              مشاهده همه مقالات
            </Link>
          </div>
        </div>
      </div>

      {/* Comments section - just a placeholder for now */}
      <div className="mb-10">
        <h2 className="text-2xl font-bold mb-6 flex items-center">
          <MessageCircle className="w-6 h-6 ml-2" />
          نظرات و پرسش‌ها
        </h2>
        <div className="bg-gray-50 p-8 rounded-lg text-center">
          <p className="text-gray-600 mb-4">برای ارسال نظر یا پرسش خود وارد حساب کاربری شوید.</p>
          <Link
            href="/login"
            className="inline-flex items-center px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            ورود به حساب کاربری
          </Link>
        </div>
      </div>

      {/* Back button */}
      <div className="text-center">
        <Link
          href="/academy"
          className="inline-flex items-center text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft className="w-5 h-5 ml-1" />
          بازگشت به آکادمی
        </Link>
      </div>
    </div>
  );
} 