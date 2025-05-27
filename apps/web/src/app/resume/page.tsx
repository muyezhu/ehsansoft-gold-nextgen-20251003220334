"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Download, 
  Share2, 
  Mail, 
  Phone, 
  Globe, 
  MapPin, 
  Calendar, 
  User, 
  Briefcase, 
  GraduationCap, 
  Award, 
  Star, 
  FileText,
  Edit,
  Copy,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  LinkedinIcon,
  GithubIcon,
  TwitterIcon
} from "lucide-react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";

// Mock user data - would come from an API in a real application
const userData = {
  id: "user123",
  name: "محمد احمدی",
  title: "متخصص بازار سرمایه و تحلیلگر طلا و ارز",
  email: "mohammad@example.com",
  phone: "۰۹۱۲۳۴۵۶۷۸۹",
  website: "www.mohammadahmadi.com",
  location: "تهران، ایران",
  summary: "متخصص بازار سرمایه با بیش از ۱۰ سال تجربه در زمینه تحلیل بازارهای مالی، طلا و ارز. دارای تخصص در استراتژی‌های سرمایه‌گذاری بلندمدت و کوتاه‌مدت و مدیریت پرتفوی. تحلیلگر تکنیکال و بنیادی با سابقه موفق در پیش‌بینی روندهای بازار.",
  profileImage: "/images/avatar.jpg",
  coverImage: "/images/cover.jpg",
  socialLinks: [
    { platform: "linkedin", url: "https://linkedin.com/in/mohammadahmadi" },
    { platform: "twitter", url: "https://twitter.com/mohammadahmadi" },
    { platform: "github", url: "https://github.com/mohammadahmadi" }
  ],
  experience: [
    {
      title: "تحلیلگر ارشد بازار طلا",
      company: "شرکت سرمایه‌گذاری آینده",
      location: "تهران",
      startDate: "۱۳۹۸",
      endDate: "تاکنون",
      description: "تحلیل روزانه بازار طلا و ارائه گزارش‌های تخصصی به سرمایه‌گذاران. پیش‌بینی روندهای قیمتی و ارائه استراتژی‌های سرمایه‌گذاری. مدیریت پرتفوی سرمایه‌گذاری با حجم بیش از ۵۰ میلیارد تومان."
    },
    {
      title: "مشاور سرمایه‌گذاری",
      company: "کارگزاری مفید",
      location: "تهران",
      startDate: "۱۳۹۵",
      endDate: "۱۳۹۸",
      description: "ارائه مشاوره به مشتریان در زمینه سرمایه‌گذاری در بازارهای مختلف. تهیه و تدوین استراتژی‌های سرمایه‌گذاری متناسب با اهداف مالی مشتریان. برگزاری دوره‌های آموزشی تحلیل تکنیکال."
    },
    {
      title: "کارشناس بازار سرمایه",
      company: "بانک اقتصاد نوین",
      location: "تهران",
      startDate: "۱۳۹۲",
      endDate: "۱۳۹۵",
      description: "تحلیل بازارهای مالی و تهیه گزارش‌های روزانه و هفتگی. همکاری در توسعه محصولات سرمایه‌گذاری جدید. آنالیز عملکرد صندوق‌های سرمایه‌گذاری."
    }
  ],
  education: [
    {
      degree: "کارشناسی ارشد مدیریت مالی",
      institution: "دانشگاه تهران",
      location: "تهران",
      startDate: "۱۳۹۰",
      endDate: "۱۳۹۲",
      description: "پایان‌نامه: «تحلیل اثر نوسانات قیمت طلا بر بازار سرمایه ایران» با نمره عالی"
    },
    {
      degree: "کارشناسی اقتصاد",
      institution: "دانشگاه شهید بهشتی",
      location: "تهران",
      startDate: "۱۳۸۶",
      endDate: "۱۳۹۰",
      description: "عضو انجمن علمی دانشکده اقتصاد. معدل: ۱۷.۸"
    }
  ],
  certifications: [
    {
      title: "تحلیلگر خبره بازار سرمایه (CFA) - سطح ۲",
      issuer: "انجمن CFA",
      date: "۱۴۰۰",
      description: "دوره پیشرفته تحلیل بازارهای مالی و سرمایه‌گذاری"
    },
    {
      title: "معامله‌گر رسمی بورس اوراق بهادار",
      issuer: "سازمان بورس و اوراق بهادار",
      date: "۱۳۹۴",
      description: "مجوز رسمی معامله در بازار بورس"
    },
    {
      title: "تحلیلگر تکنیکال پیشرفته",
      issuer: "کانون تحلیلگران بازار سرمایه",
      date: "۱۳۹۳",
      description: "تخصص در استفاده از ابزارهای تحلیل تکنیکال"
    }
  ],
  skills: [
    { name: "تحلیل تکنیکال", level: 95 },
    { name: "تحلیل بنیادی", level: 90 },
    { name: "مدیریت پرتفوی", level: 85 },
    { name: "بازار طلا و ارز", level: 95 },
    { name: "هوش مصنوعی در معاملات", level: 75 },
    { name: "مدیریت ریسک", level: 90 },
    { name: "بازارهای آتی و قراردادهای اختیار", level: 80 },
    { name: "تحلیل اقتصاد کلان", level: 85 }
  ],
  languages: [
    { name: "فارسی", level: "مادری" },
    { name: "انگلیسی", level: "پیشرفته" },
    { name: "عربی", level: "متوسط" }
  ],
  accomplishments: [
    "نویسنده کتاب «راهنمای سرمایه‌گذاری در بازار طلا» با بیش از ۱۰,۰۰۰ نسخه فروش",
    "مقام اول مسابقات تحلیل تکنیکال ایران در سال ۱۳۹۷",
    "سخنران کلیدی در بیش از ۲۰ همایش و کنفرانس تخصصی بازار سرمایه",
    "میزبان پادکست «تحلیل هفتگی بازار» با بیش از ۵۰,۰۰۰ شنونده ماهانه",
    "بازدهی متوسط سالانه ۳۵٪ برای پرتفوی‌های تحت مدیریت در ۵ سال گذشته"
  ],
  tradingStats: {
    totalTrades: 1243,
    successRate: 68,
    averageReturn: 12.5,
    bestTrade: 152.3,
    worstTrade: -18.7,
    avgHoldingPeriod: "۱۴ روز"
  },
  publications: [
    {
      title: "تاثیر نوسانات دلار بر قیمت طلا در ایران",
      publisher: "فصلنامه اقتصاد و بازار سرمایه",
      date: "۱۳۹۹",
      url: "#"
    },
    {
      title: "استراتژی‌های سرمایه‌گذاری بلندمدت در بازار طلا",
      publisher: "ماهنامه بورس",
      date: "۱۳۹۸",
      url: "#"
    },
    {
      title: "تحلیل چرخه‌های قیمتی طلا در دهه اخیر",
      publisher: "پژوهشنامه اقتصادی",
      date: "۱۳۹۷",
      url: "#"
    }
  ]
};

export default function ResumePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState("overview");
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    experience: true,
    education: true,
    certifications: true,
    skills: true
  });

  // Toggle section expansion
  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Handle resume share
  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `رزومه ${userData.name}`,
          text: `مشاهده رزومه ${userData.name} - ${userData.title}`,
          url: window.location.href
        });
      } else {
        // Fallback - copy link to clipboard
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "لینک رزومه کپی شد",
          description: "لینک رزومه در کلیپ‌بورد کپی شد و آماده اشتراک‌گذاری است.",
        });
      }
    } catch (error) {
      console.error("Error sharing resume:", error);
    }
  };

  // Handle resume download
  const handleDownload = () => {
    toast({
      title: "در حال آماده‌سازی فایل PDF",
      description: "فایل PDF رزومه شما در حال آماده‌سازی است و به زودی دانلود می‌شود.",
    });

    // In a real implementation, this would generate and download a PDF file
    setTimeout(() => {
      toast({
        title: "دانلود آغاز شد",
        description: "فایل PDF رزومه شما با موفقیت دانلود شد.",
      });
    }, 2000);
  };

  // Handle copy section
  const handleCopySection = (section: string) => {
    let textToCopy = "";
    
    switch(section) {
      case "contact":
        textToCopy = `${userData.name}\n${userData.email}\n${userData.phone}\n${userData.location}`;
        break;
      case "experience":
        textToCopy = userData.experience.map(exp => 
          `${exp.title} در ${exp.company}\n${exp.startDate} - ${exp.endDate}\n${exp.description}`
        ).join("\n\n");
        break;
      default:
        textToCopy = userData.summary;
    }
    
    navigator.clipboard.writeText(textToCopy);
    toast({
      title: "کپی شد",
      description: "اطلاعات مورد نظر با موفقیت کپی شد.",
    });
  };

  // Get social icon based on platform
  const getSocialIcon = (platform: string) => {
    switch (platform) {
      case "linkedin":
        return <LinkedinIcon className="w-4 h-4" />;
      case "twitter":
        return <TwitterIcon className="w-4 h-4" />;
      case "github":
        return <GithubIcon className="w-4 h-4" />;
      default:
        return <Globe className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            {/* Header Section */}
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">رزومه حرفه‌ای</h1>
              <div className="flex items-center space-x-2 space-x-reverse">
                <Button variant="outline" size="sm" onClick={handleShare}>
                  <Share2 className="w-4 h-4 ml-2" />
                  اشتراک‌گذاری
                </Button>
                <Button variant="default" size="sm" onClick={handleDownload}>
                  <Download className="w-4 h-4 ml-2" />
                  دانلود PDF
                </Button>
              </div>
            </div>
            
            {/* Profile Header */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-6">
              <div className="relative h-40 bg-gradient-to-r from-primary/20 to-primary/5">
                {userData.coverImage && (
                  <img 
                    src={userData.coverImage} 
                    alt="Cover" 
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              
              <div className="px-6 pb-6 pt-0 relative">
                <div className="flex flex-col md:flex-row items-start md:items-end -mt-16 mb-4">
                  <div className="rounded-full border-4 border-white shadow-sm overflow-hidden">
                    <Avatar className="w-32 h-32">
                      <AvatarImage src={userData.profileImage} alt={userData.name} />
                      <AvatarFallback className="text-4xl bg-primary/20 text-primary">
                        {userData.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  
                  <div className="mt-4 md:mt-0 md:mr-6 flex-1">
                    <div className="flex flex-col md:flex-row md:items-center justify-between">
                      <div>
                        <h2 className="text-2xl font-bold text-dark-500">{userData.name}</h2>
                        <p className="text-dark-400">{userData.title}</p>
                      </div>
                      <div className="mt-4 md:mt-0 flex space-x-2 space-x-reverse">
                        <Button size="sm" variant="outline">
                          <Edit className="w-4 h-4 ml-2" />
                          ویرایش رزومه
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2 mt-4">
                  {userData.socialLinks.map((link, index) => (
                    <a 
                      key={index} 
                      href={link.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center bg-gray-100 hover:bg-gray-200 rounded-full px-3 py-1 text-sm text-gray-600"
                    >
                      {getSocialIcon(link.platform)}
                      <span className="mr-1">{link.platform}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Contact & Skills */}
              <div className="lg:col-span-1 space-y-6">
                {/* Contact Information */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">اطلاعات تماس</CardTitle>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleCopySection("contact")}
                        className="h-8 w-8"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center">
                      <Mail className="w-4 h-4 text-primary ml-3" />
                      <span className="text-sm">{userData.email}</span>
                    </div>
                    <div className="flex items-center">
                      <Phone className="w-4 h-4 text-primary ml-3" />
                      <span className="text-sm">{userData.phone}</span>
                    </div>
                    <div className="flex items-center">
                      <Globe className="w-4 h-4 text-primary ml-3" />
                      <span className="text-sm">{userData.website}</span>
                    </div>
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 text-primary ml-3" />
                      <span className="text-sm">{userData.location}</span>
                    </div>
                  </CardContent>
                </Card>
                
                {/* Skills Section */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">مهارت‌ها</CardTitle>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => toggleSection("skills")}
                        className="h-8 w-8"
                      >
                        {expandedSections.skills ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </CardHeader>
                  
                  {expandedSections.skills && (
                    <CardContent className="space-y-4">
                      {userData.skills.map((skill, index) => (
                        <div key={index}>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-medium">{skill.name}</span>
                            <span className="text-xs text-gray-500">{skill.level}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-primary h-2 rounded-full" 
                              style={{ width: `${skill.level}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  )}
                </Card>
                
                {/* Languages */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">زبان‌ها</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {userData.languages.map((language, index) => (
                        <div key={index} className="flex justify-between items-center">
                          <span className="text-sm font-medium">{language.name}</span>
                          <Badge variant="outline">{language.level}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
                
                {/* Trading Statistics */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">آمار معاملات</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-gray-500">تعداد معاملات</p>
                        <p className="font-semibold">{userData.tradingStats.totalTrades}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">نرخ موفقیت</p>
                        <p className="font-semibold text-success">{userData.tradingStats.successRate}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">بازدهی متوسط</p>
                        <p className="font-semibold">+{userData.tradingStats.averageReturn}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">بهترین معامله</p>
                        <p className="font-semibold text-success">+{userData.tradingStats.bestTrade}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">بدترین معامله</p>
                        <p className="font-semibold text-destructive">{userData.tradingStats.worstTrade}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">مدت نگهداری</p>
                        <p className="font-semibold">{userData.tradingStats.avgHoldingPeriod}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Right Column - Experience, Education, Certifications */}
              <div className="lg:col-span-2 space-y-6">
                {/* Tabs Navigation */}
                <Tabs defaultValue="overview" onValueChange={setActiveSection} className="w-full">
                  <TabsList className="grid grid-cols-4 mb-6">
                    <TabsTrigger value="overview">خلاصه</TabsTrigger>
                    <TabsTrigger value="experience">تجربیات</TabsTrigger>
                    <TabsTrigger value="education">تحصیلات</TabsTrigger>
                    <TabsTrigger value="accomplishments">دستاوردها</TabsTrigger>
                  </TabsList>
                  
                  {/* Overview Tab */}
                  <TabsContent value="overview" className="space-y-6">
                    {/* Summary */}
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">خلاصه حرفه‌ای</CardTitle>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleCopySection("summary")}
                            className="h-8 w-8"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-dark-500 leading-relaxed">{userData.summary}</p>
                      </CardContent>
                    </Card>
                    
                    {/* Experience Preview */}
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">تجربیات حرفه‌ای</CardTitle>
                          <Button 
                            variant="link" 
                            size="sm" 
                            onClick={() => setActiveSection("experience")}
                          >
                            مشاهده همه
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {userData.experience.slice(0, 2).map((exp, index) => (
                            <div key={index} className="border-r-2 border-primary/30 pr-4">
                              <h3 className="font-semibold text-dark-500">{exp.title}</h3>
                              <p className="text-dark-400 text-sm">{exp.company} • {exp.location}</p>
                              <p className="text-gray-500 text-xs">{exp.startDate} - {exp.endDate}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                    
                    {/* Skills Preview */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">مهارت‌های کلیدی</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {userData.skills.map((skill, index) => (
                            <Badge key={index} variant="secondary">
                              {skill.name}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                    
                    {/* Accomplishments Preview */}
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">دستاوردهای برجسته</CardTitle>
                          <Button 
                            variant="link" 
                            size="sm" 
                            onClick={() => setActiveSection("accomplishments")}
                          >
                            مشاهده همه
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <ul className="list-disc list-inside space-y-2">
                          {userData.accomplishments.slice(0, 3).map((item, index) => (
                            <li key={index} className="text-dark-500">{item}</li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  
                  {/* Experience Tab */}
                  <TabsContent value="experience" className="space-y-6">
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">تجربیات حرفه‌ای</CardTitle>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleCopySection("experience")}
                            className="h-8 w-8"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-6">
                          {userData.experience.map((exp, index) => (
                            <div key={index} className="relative">
                              <div className="flex items-start">
                                <div className="absolute right-0 mt-1">
                                  <div className="w-4 h-4 rounded-full bg-primary"></div>
                                </div>
                                <div className="border-r-2 border-gray-200 pr-8 pb-6">
                                  <h3 className="font-semibold text-dark-500 text-lg">{exp.title}</h3>
                                  <p className="text-dark-400">{exp.company} • {exp.location}</p>
                                  <div className="flex items-center text-gray-500 text-sm my-1">
                                    <Calendar className="w-4 h-4 ml-1" />
                                    {exp.startDate} - {exp.endDate}
                                  </div>
                                  <p className="mt-2 text-dark-500 leading-relaxed">{exp.description}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                    
                    {/* Publications */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">انتشارات علمی</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {userData.publications.map((pub, index) => (
                            <div key={index} className="border-r-2 border-primary/20 pr-4">
                              <div className="flex items-start justify-between">
                                <div>
                                  <h3 className="font-semibold text-dark-500">{pub.title}</h3>
                                  <p className="text-dark-400 text-sm">{pub.publisher} • {pub.date}</p>
                                </div>
                                <a 
                                  href={pub.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline text-sm flex items-center"
                                >
                                  <ExternalLink className="w-3 h-3 ml-1" />
                                  مشاهده
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  
                  {/* Education Tab */}
                  <TabsContent value="education" className="space-y-6">
                    {/* Education */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">تحصیلات</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-6">
                          {userData.education.map((edu, index) => (
                            <div key={index} className="relative">
                              <div className="flex items-start">
                                <div className="absolute right-0 mt-1">
                                  <div className="w-4 h-4 rounded-full bg-primary"></div>
                                </div>
                                <div className="border-r-2 border-gray-200 pr-8 pb-6">
                                  <h3 className="font-semibold text-dark-500 text-lg">{edu.degree}</h3>
                                  <p className="text-dark-400">{edu.institution} • {edu.location}</p>
                                  <div className="flex items-center text-gray-500 text-sm my-1">
                                    <Calendar className="w-4 h-4 ml-1" />
                                    {edu.startDate} - {edu.endDate}
                                  </div>
                                  <p className="mt-2 text-dark-500 leading-relaxed">{edu.description}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                    
                    {/* Certifications */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">گواهینامه‌ها</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {userData.certifications.map((cert, index) => (
                            <div key={index} className="border-r-2 border-primary/20 pr-4">
                              <h3 className="font-semibold text-dark-500">{cert.title}</h3>
                              <p className="text-dark-400 text-sm">{cert.issuer} • {cert.date}</p>
                              <p className="text-gray-500 text-sm mt-1">{cert.description}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  
                  {/* Accomplishments Tab */}
                  <TabsContent value="accomplishments" className="space-y-6">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">دستاوردها و افتخارات</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-3">
                          {userData.accomplishments.map((item, index) => (
                            <li key={index} className="flex items-start">
                              <CheckCircle className="w-5 h-5 text-primary ml-2 mt-0.5 shrink-0" />
                              <span className="text-dark-500">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 