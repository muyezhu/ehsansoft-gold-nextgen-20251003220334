"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { 
  ArrowLeft, 
  Clock, 
  Calendar, 
  Share2, 
  Bookmark, 
  Facebook, 
  Twitter, 
  Linkedin, 
  Copy,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  BookOpen
} from 'lucide-react';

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
  id: string;
  title: string;
  slug: string;
  coverImage: string;
  category: string;
}

// Mock data for a single article
const ARTICLE_DATA: Record<string, ArticleContent> = {
  'comprehensive-guide-gold-investment': {
    id: 'article-1',
    title: 'راهنمای جامع برای شروع سرمایه‌گذاری در طلا',
    slug: 'comprehensive-guide-gold-investment',
    content: `
      <h2>مقدمه</h2>
      <p>طلا از دیرباز به عنوان یکی از ارزشمندترین دارایی‌ها شناخته شده است. سرمایه‌گذاری در طلا می‌تواند روشی مطمئن برای حفظ ارزش پول در برابر تورم و نوسانات اقتصادی باشد. در این مقاله، قصد داریم به طور جامع به معرفی سرمایه‌گذاری در طلا، مزایا و معایب آن، و روش‌های مختلف سرمایه‌گذاری بپردازیم.</p>

      <h2>چرا در طلا سرمایه‌گذاری کنیم؟</h2>
      <p>سرمایه‌گذاری در طلا مزایای متعددی دارد که برخی از مهم‌ترین آن‌ها عبارتند از:</p>
      <ul>
        <li><strong>حفظ ارزش در برابر تورم:</strong> طلا به عنوان یک دارایی فیزیکی، ارزش خود را در طول زمان حفظ می‌کند و معمولاً با افزایش تورم، قیمت طلا نیز افزایش می‌یابد.</li>
        <li><strong>تنوع‌بخشی به پورتفوی:</strong> اضافه کردن طلا به پورتفوی سرمایه‌گذاری می‌تواند به کاهش ریسک کلی پورتفوی کمک کند، زیرا قیمت طلا معمولاً ارتباط معکوسی با بازارهای سهام دارد.</li>
        <li><strong>امنیت در زمان بحران:</strong> در زمان‌های بی‌ثباتی اقتصادی، جنگ، یا بحران‌های سیاسی، سرمایه‌گذاران معمولاً به سمت طلا روی می‌آورند که منجر به افزایش قیمت آن می‌شود.</li>
        <li><strong>نقدشوندگی بالا:</strong> طلا را می‌توان به راحتی و در سراسر جهان خرید و فروش کرد.</li>
      </ul>

      <h2>روش‌های مختلف سرمایه‌گذاری در طلا</h2>
      <p>روش‌های متعددی برای سرمایه‌گذاری در طلا وجود دارد که هر کدام مزایا و معایب خاص خود را دارند:</p>

      <h3>1. طلای فیزیکی</h3>
      <p>خرید طلا به صورت فیزیکی (شمش، سکه، یا جواهرات) یکی از رایج‌ترین روش‌های سرمایه‌گذاری است. این روش به شما امکان می‌دهد طلای خود را در اختیار داشته باشید، اما نیاز به محل امن برای نگهداری دارد و ممکن است هزینه‌های اضافی مانند بیمه را به همراه داشته باشد.</p>

      <h3>2. صندوق‌های قابل معامله در بورس (ETF)</h3>
      <p>ETF‌های طلا به شما امکان می‌دهند بدون نیاز به نگهداری فیزیکی، در طلا سرمایه‌گذاری کنید. این صندوق‌ها معمولاً با قیمت طلا حرکت می‌کنند و نقدشوندگی بالایی دارند.</p>

      <h3>3. سهام شرکت‌های معدنی طلا</h3>
      <p>سرمایه‌گذاری در سهام شرکت‌های استخراج و تولید طلا می‌تواند بازدهی بالاتری نسبت به طلای فیزیکی داشته باشد، اما ریسک بیشتری نیز به همراه دارد.</p>

      <h3>4. گواهی سپرده طلا</h3>
      <p>این گواهی‌ها نشان‌دهنده مالکیت شما بر مقدار مشخصی طلا هستند که در خزانه‌های امن نگهداری می‌شود. مزیت این روش، عدم نیاز به نگهداری فیزیکی و امکان تحویل گرفتن طلا در صورت نیاز است.</p>

      <h3>5. پلتفرم‌های آنلاین مانند ملی‌گلد</h3>
      <p>پلتفرم‌های آنلاین مانند ملی‌گلد به شما امکان می‌دهند به راحتی و با مبالغ کمتر در طلا سرمایه‌گذاری کنید. این پلتفرم‌ها معمولاً امکانات متنوعی مانند خرید و فروش آنلاین، نگهداری امن، و در برخی موارد تحویل فیزیکی را ارائه می‌دهند.</p>

      <h2>نکات مهم برای سرمایه‌گذاری در طلا</h2>
      <p>برای موفقیت در سرمایه‌گذاری در طلا، در نظر گرفتن نکات زیر ضروری است:</p>
      <ul>
        <li><strong>اهداف سرمایه‌گذاری:</strong> اهداف خود از سرمایه‌گذاری در طلا را مشخص کنید (حفظ ارزش، سود کوتاه‌مدت، یا بلندمدت).</li>
        <li><strong>تنوع‌بخشی:</strong> طلا را به عنوان بخشی از پورتفوی متنوع سرمایه‌گذاری در نظر بگیرید، نه تنها دارایی.</li>
        <li><strong>بررسی روندها:</strong> روندهای بازار طلا، عوامل تأثیرگذار بر قیمت، و اخبار مرتبط را به طور منظم بررسی کنید.</li>
        <li><strong>هزینه‌ها:</strong> هزینه‌های مرتبط با هر روش سرمایه‌گذاری (کارمزد، هزینه نگهداری، مالیات) را در نظر بگیرید.</li>
        <li><strong>نقدشوندگی:</strong> به سهولت تبدیل سرمایه‌گذاری خود به پول نقد در زمان نیاز توجه کنید.</li>
      </ul>

      <h2>جمع‌بندی</h2>
      <p>سرمایه‌گذاری در طلا می‌تواند بخش مهمی از استراتژی مالی شما باشد. با درک درست از روش‌های مختلف سرمایه‌گذاری و در نظر گرفتن اهداف و شرایط شخصی، می‌توانید تصمیم بگیرید کدام روش برای شما مناسب‌تر است. پلتفرم‌های آنلاین مانند ملی‌گلد با ارائه روش‌های ساده و کم‌هزینه، سرمایه‌گذاری در طلا را برای همه افراد امکان‌پذیر کرده‌اند.</p>
    `,
    coverImage: 'https://via.placeholder.com/1200x600',
    category: 'basics',
    categoryName: 'مبانی سرمایه‌گذاری در طلا',
    author: {
      name: 'دکتر علی محمدی',
      avatar: 'https://via.placeholder.com/100x100',
      role: 'کارشناس بازار طلا',
    },
    tags: ['سرمایه‌گذاری', 'طلا', 'مبتدی', 'راهنما'],
    readTime: 10,
    publishedAt: '2025-04-15',
    relatedArticles: [
      {
        id: 'article-2',
        title: 'استراتژی‌های خرید و فروش طلا برای سود بیشتر',
        slug: 'gold-trading-strategies',
        coverImage: 'https://via.placeholder.com/400x225',
        category: 'strategies',
      },
      {
        id: 'article-5',
        title: 'بررسی تأثیر عوامل اقتصادی جهانی بر قیمت طلا',
        slug: 'global-economic-factors-gold-price',
        coverImage: 'https://via.placeholder.com/400x225',
        category: 'market-analysis',
      },
      {
        id: 'article-8',
        title: 'چگونه پورتفوی متنوعی از طلا و سایر فلزات گرانبها داشته باشیم؟',
        slug: 'diverse-portfolio-precious-metals',
        coverImage: 'https://via.placeholder.com/400x225',
        category: 'strategies',
      },
    ],
  }
};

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

  // Fetch article data (mock for now)
  useEffect(() => {
    const fetchArticle = async () => {
      setIsLoading(true);
      try {
        // In a real app, this would be an API call
        // For now, we'll use our mock data
        const mockArticle = ARTICLE_DATA[params.slug];
        
        if (mockArticle) {
          // Simulate API delay
          await new Promise(resolve => setTimeout(resolve, 500));
          setArticle(mockArticle);
        } else {
          // Article not found, redirect
          router.push('/academy');
        }
      } catch (error) {
        console.error('Error fetching article:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (params.slug) {
      fetchArticle();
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
        <div 
          className="prose prose-lg max-w-none"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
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