"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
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
  Linkedin,
  Github,
  Twitter,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { ProfileService, type UserProfile } from "@/lib/services/profile";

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
  const [userData, setUserData] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Fetch user profile data
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        setLoading(true);
        // Try to get the detailed resume data first
        const profile = await ProfileService.getUserResume();
        setUserData(profile);
      } catch (error) {
        console.error("Error fetching resume data:", error);
        
        // If resume data fails and we haven't retried yet, try getting basic profile
        if (retryCount === 0) {
          setRetryCount(prev => prev + 1);
          try {
            const basicProfile = await ProfileService.getUserProfile();
            setUserData(basicProfile);
          } catch (secondError) {
            console.error("Error fetching profile data after resume failure:", secondError);
            toast({
              title: "خطا در دریافت اطلاعات",
              description: "خطایی در هنگام دریافت اطلاعات پروفایل رخ داد. لطفا دوباره تلاش کنید.",
              variant: "destructive"
            });
          }
        } else {
          toast({
            title: "خطا در دریافت اطلاعات",
            description: "خطایی در هنگام دریافت اطلاعات پروفایل رخ داد. لطفا دوباره تلاش کنید.",
            variant: "destructive"
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [toast, retryCount]);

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
          title: userData ? `رزومه ${userData.name}` : "رزومه",
          text: userData ? `مشاهده رزومه ${userData.name} - ${userData.title}` : "مشاهده رزومه",
          url: window.location.href
        });
        
        toast({
          title: "اشتراک‌گذاری موفق",
          description: "لینک رزومه با موفقیت به اشتراک گذاشته شد.",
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
      toast({
        title: "خطا در اشتراک‌گذاری",
        description: "خطایی در هنگام اشتراک‌گذاری رزومه رخ داد.",
        variant: "destructive"
      });
    }
  };

  // Handle resume download
  const handleDownload = async () => {
    try {
      setDownloadingPdf(true);
      toast({
        title: "در حال آماده‌سازی فایل PDF",
        description: "فایل PDF رزومه شما در حال آماده‌سازی است و به زودی دانلود می‌شود.",
      });

      // Attempt to generate and download PDF using the service
      const pdfBlob = await ProfileService.generateResumePdf();
      
      // Create a download link and trigger it
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = userData ? `resume_${userData.name.replace(/\s+/g, '_')}.pdf` : 'resume.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "دانلود آغاز شد",
        description: "فایل PDF رزومه شما با موفقیت دانلود شد.",
      });
    } catch (error) {
      console.error("Error downloading resume:", error);
      toast({
        title: "خطا در دانلود",
        description: "خطایی در هنگام دانلود رزومه رخ داد. لطفا دوباره تلاش کنید.",
        variant: "destructive"
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Handle copy section
  const handleCopySection = (section: string) => {
    if (!userData) return;
    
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

  // Get social icon component
  const getSocialIcon = (platform: string) => {
    switch(platform.toLowerCase()) {
      case 'linkedin':
        return <Linkedin className="h-4 w-4" />;
      case 'twitter':
        return <Twitter className="h-4 w-4" />;
      case 'github':
        return <Github className="h-4 w-4" />;
      default:
        return <Globe className="h-4 w-4" />;
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="container max-w-6xl mx-auto py-8 px-4 md:px-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <Spinner size="lg" />
            <p className="mt-4 text-muted-foreground">در حال بارگیری اطلاعات رزومه...</p>
          </div>
        </div>
      </div>
    );
  }

  // If there's no data, display an error
  if (!userData) {
    return (
      <div className="container max-w-6xl mx-auto py-8 px-4 md:px-6">
        <Card className="mb-6">
          <CardContent className="pt-6 text-center">
            <p className="text-red-600 mb-4">خطا در بارگذاری اطلاعات پروفایل</p>
            <Button onClick={() => {
              setRetryCount(0);
              router.refresh();
            }}>تلاش مجدد</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Handle empty data sections by showing fallback content
  const hasExperience = userData.experience && userData.experience.length > 0;
  const hasEducation = userData.education && userData.education.length > 0;
  const hasSkills = userData.skills && userData.skills.length > 0;
  const hasCertifications = userData.certifications && userData.certifications.length > 0;
  const hasAccomplishments = userData.accomplishments && userData.accomplishments.length > 0;
  const hasSocialLinks = userData.socialLinks && userData.socialLinks.length > 0;
  const hasLanguages = userData.languages && userData.languages.length > 0;
  const hasPublications = userData.publications && userData.publications.length > 0;

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 md:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl md:text-3xl font-bold">رزومه من</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="mr-2 h-4 w-4" />
            اشتراک‌گذاری
          </Button>
          <Button variant="default" size="sm" onClick={handleDownload} disabled={downloadingPdf}>
            {downloadingPdf ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            دانلود PDF
          </Button>
          <Link href="/profile/edit">
            <Button variant="outline" size="sm">
              <Edit className="mr-2 h-4 w-4" />
              ویرایش
            </Button>
          </Link>
        </div>
      </div>

      {/* Profile Overview */}
      <Card className="mb-6">
        <CardContent className="p-0">
          <div className="relative h-48 bg-gradient-to-r from-primary/20 to-primary/30 rounded-t-lg">
            {userData.coverImage && (
              <Image 
                src={userData.coverImage} 
                alt="Cover" 
                fill 
                className="object-cover rounded-t-lg"
                priority
              />
            )}
          </div>
          
          <div className="px-6 pb-6">
            <div className="flex flex-col md:flex-row items-start md:items-end gap-4 -mt-12 relative">
              <Avatar className="h-24 w-24 border-4 border-white shadow-md">
                <AvatarImage src={userData.profileImage} alt={userData.name} />
                <AvatarFallback>{userData.name.charAt(0)}</AvatarFallback>
              </Avatar>
              
              <div className="flex-1 pt-2 md:pt-0 md:pb-2">
                <h2 className="text-2xl font-bold">{userData.name}</h2>
                <p className="text-muted-foreground">{userData.title}</p>
              </div>
              
              {hasSocialLinks && (
                <div className="flex gap-2 mt-4 md:mt-0">
                  {userData.socialLinks.map((social, index) => (
                    <a 
                      key={index}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-muted hover:bg-muted/80 p-2 rounded-full transition-colors"
                    >
                      {getSocialIcon(social.platform)}
                    </a>
                  ))}
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
              <div className="col-span-2">
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-semibold mb-2">درباره من</h3>
                  <Button variant="ghost" size="sm" onClick={() => handleCopySection("about")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-muted-foreground">{userData.summary || "اطلاعات بیوگرافی موجود نیست. برای افزودن اطلاعات، روی دکمه ویرایش کلیک کنید."}</p>
              </div>
              
              <div>
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-semibold mb-2">اطلاعات تماس</h3>
                  <Button variant="ghost" size="sm" onClick={() => handleCopySection("contact")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <ul className="space-y-2">
                  {userData.email && (
                    <li className="flex items-center text-sm">
                      <Mail className="h-4 w-4 mr-2 text-muted-foreground" />
                      <a href={`mailto:${userData.email}`} className="hover:underline">{userData.email}</a>
                    </li>
                  )}
                  {userData.phone && (
                    <li className="flex items-center text-sm">
                      <Phone className="h-4 w-4 mr-2 text-muted-foreground" />
                      <a href={`tel:${userData.phone}`} className="hover:underline">{userData.phone}</a>
                    </li>
                  )}
                  {userData.website && (
                    <li className="flex items-center text-sm">
                      <Globe className="h-4 w-4 mr-2 text-muted-foreground" />
                      <a href={userData.website} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {userData.website}
                      </a>
                    </li>
                  )}
                  {userData.location && (
                    <li className="flex items-center text-sm">
                      <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                      {userData.location}
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Experience Section */}
      {(hasExperience || !userData.experience) && (
        <Card className="mb-6">
          <CardHeader className="px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <Briefcase className="h-5 w-5 mr-2 text-primary" />
                <CardTitle className="text-xl">تجربیات کاری</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleSection("experience")}
              >
                {expandedSections.experience ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </Button>
            </div>
          </CardHeader>
          
          {expandedSections.experience && (
            <CardContent className="px-6 pb-4">
              {hasExperience ? (
                <div className="space-y-6">
                  {userData.experience.map((exp, index) => (
                    <div key={index} className="border-r-2 border-primary/20 pr-4 relative">
                      <div className="absolute top-0 right-[-9px] h-4 w-4 rounded-full bg-primary" />
                      <h3 className="text-lg font-semibold">{exp.title}</h3>
                      <div className="flex items-center text-sm text-muted-foreground mb-2">
                        <p className="font-medium">{exp.company}</p>
                        {exp.location && (
                          <>
                            <span className="mx-2">•</span>
                            <p>{exp.location}</p>
                          </>
                        )}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground mb-3">
                        <Calendar className="h-4 w-4 mr-1" />
                        <p>{exp.startDate} - {exp.endDate}</p>
                      </div>
                      <p className="text-sm">{exp.description}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <p>اطلاعات سابقه کاری موجود نیست. برای افزودن سابقه کاری، روی دکمه ویرایش کلیک کنید.</p>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      )}
      
      {/* Education Section */}
      {(hasEducation || !userData.education) && (
        <Card className="mb-6">
          <CardHeader className="px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <GraduationCap className="h-5 w-5 mr-2 text-primary" />
                <CardTitle className="text-xl">تحصیلات</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleSection("education")}
              >
                {expandedSections.education ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </Button>
            </div>
          </CardHeader>
          
          {expandedSections.education && (
            <CardContent className="px-6 pb-4">
              {hasEducation ? (
                <div className="space-y-6">
                  {userData.education.map((edu, index) => (
                    <div key={index} className="border-r-2 border-primary/20 pr-4 relative">
                      <div className="absolute top-0 right-[-9px] h-4 w-4 rounded-full bg-primary" />
                      <h3 className="text-lg font-semibold">{edu.degree}</h3>
                      <div className="flex items-center text-sm text-muted-foreground mb-2">
                        <p className="font-medium">{edu.institution}</p>
                        {edu.location && (
                          <>
                            <span className="mx-2">•</span>
                            <p>{edu.location}</p>
                          </>
                        )}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground mb-3">
                        <Calendar className="h-4 w-4 mr-1" />
                        <p>{edu.startDate} - {edu.endDate}</p>
                      </div>
                      <p className="text-sm">{edu.description}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <p>اطلاعات تحصیلی موجود نیست. برای افزودن اطلاعات تحصیلی، روی دکمه ویرایش کلیک کنید.</p>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      )}
      
      {/* Skills Section */}
      {(hasSkills || !userData.skills) && (
        <Card className="mb-6">
          <CardHeader className="px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <Star className="h-5 w-5 mr-2 text-primary" />
                <CardTitle className="text-xl">مهارت‌ها</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleSection("skills")}
              >
                {expandedSections.skills ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </Button>
            </div>
          </CardHeader>
          
          {expandedSections.skills && (
            <CardContent className="px-6 pb-4">
              {hasSkills ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {userData.skills.map((skill, index) => (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium">{skill.name}</p>
                        <p className="text-xs text-muted-foreground">{skill.level}%</p>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full" 
                          style={{ width: `${skill.level}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <p>اطلاعات مهارت‌ها موجود نیست. برای افزودن مهارت‌ها، روی دکمه ویرایش کلیک کنید.</p>
                </div>
              )}
              
              {/* Languages Section - nested under Skills */}
              {hasLanguages && (
                <div className="mt-6 pt-6 border-t">
                  <h3 className="text-lg font-semibold mb-4">زبان‌ها</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {userData.languages.map((language, index) => (
                      <div key={index} className="flex items-center space-x-2 rtl:space-x-reverse">
                        <Badge variant="outline" className="text-xs py-1 px-2">
                          {language.level}
                        </Badge>
                        <p className="text-sm font-medium">{language.name}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      )}
      
      {/* Certifications Section */}
      {hasCertifications && (
        <Card className="mb-6">
          <CardHeader className="px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <Award className="h-5 w-5 mr-2 text-primary" />
                <CardTitle className="text-xl">گواهینامه‌ها</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleSection("certifications")}
              >
                {expandedSections.certifications ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </Button>
            </div>
          </CardHeader>
          
          {expandedSections.certifications && (
            <CardContent className="px-6 pb-4">
              <div className="space-y-4">
                {userData.certifications.map((cert, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <h3 className="text-lg font-semibold">{cert.title}</h3>
                    <div className="flex items-center text-sm text-muted-foreground mb-2">
                      <p className="font-medium">{cert.issuer}</p>
                      <span className="mx-2">•</span>
                      <p>{cert.date}</p>
                    </div>
                    <p className="text-sm">{cert.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          )}
        </Card>
      )}
      
      {/* Accomplishments Section */}
      {hasAccomplishments && (
        <Card className="mb-6">
          <CardHeader className="px-6 py-4">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-2 text-primary" />
              <CardTitle className="text-xl">دستاوردها</CardTitle>
            </div>
          </CardHeader>
          
          <CardContent className="px-6 pb-4">
            <ul className="space-y-2">
              {userData.accomplishments.map((accomplishment, index) => (
                <li key={index} className="flex items-start">
                  <div className="mt-1 mr-2 h-2 w-2 rounded-full bg-primary" />
                  <p>{accomplishment}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      
      {/* Publications Section */}
      {hasPublications && (
        <Card className="mb-6">
          <CardHeader className="px-6 py-4">
            <div className="flex items-center">
              <FileText className="h-5 w-5 mr-2 text-primary" />
              <CardTitle className="text-xl">انتشارات</CardTitle>
            </div>
          </CardHeader>
          
          <CardContent className="px-6 pb-4">
            <div className="space-y-4">
              {userData.publications.map((pub, index) => (
                <div key={index} className="border-r-2 border-primary/20 pr-4 relative">
                  <div className="absolute top-0 right-[-9px] h-4 w-4 rounded-full bg-primary" />
                  <h3 className="text-lg font-semibold">{pub.title}</h3>
                  <div className="flex items-center text-sm text-muted-foreground mb-2">
                    <p className="font-medium">{pub.publisher}</p>
                    <span className="mx-2">•</span>
                    <p>{pub.date}</p>
                  </div>
                  {pub.url && (
                    <a 
                      href={pub.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-primary hover:underline text-sm mt-1"
                    >
                      مشاهده مقاله
                      <ExternalLink className="h-3 w-3 mr-1" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Trading Stats Section */}
      {userData.tradingStats?.totalTrades > 0 && (
        <Card className="mb-6">
          <CardHeader className="px-6 py-4">
            <div className="flex items-center">
              <FileText className="h-5 w-5 mr-2 text-primary" />
              <CardTitle className="text-xl">آمار معاملات</CardTitle>
            </div>
          </CardHeader>
          
          <CardContent className="px-6 pb-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">تعداد کل معاملات</p>
                <p className="text-2xl font-bold">{userData.tradingStats.totalTrades}</p>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">نرخ موفقیت</p>
                <p className="text-2xl font-bold">{userData.tradingStats.successRate}%</p>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">میانگین بازدهی</p>
                <p className="text-2xl font-bold">{userData.tradingStats.averageReturn}%</p>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">بهترین معامله</p>
                <p className="text-2xl font-bold text-green-600">+{userData.tradingStats.bestTrade}%</p>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">بدترین معامله</p>
                <p className="text-2xl font-bold text-red-600">{userData.tradingStats.worstTrade}%</p>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">میانگین مدت نگهداری</p>
                <p className="text-2xl font-bold">{userData.tradingStats.avgHoldingPeriod}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 