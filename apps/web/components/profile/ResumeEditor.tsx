"use client";

import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Save, Trash } from 'lucide-react';
import { useClientTranslation } from '@/i18n/config';
import { BaseApiService } from '@/lib/api/BaseApiService';

// Define a service for profile/resume operations
class ProfileService extends BaseApiService {
  async getResumeData() {
    return this.get('/profile/resume');
  }
  
  async updateResumeData(data: any) {
    return this.put('/profile/resume', data);
  }
  
  async addExperience(data: any) {
    return this.post('/profile/resume/experience', data);
  }
  
  async updateExperience(id: string, data: any) {
    return this.put(`/profile/resume/experience/${id}`, data);
  }
  
  async deleteExperience(id: string) {
    return this.delete(`/profile/resume/experience/${id}`);
  }
  
  async addEducation(data: any) {
    return this.post('/profile/resume/education', data);
  }
  
  async updateEducation(id: string, data: any) {
    return this.put(`/profile/resume/education/${id}`, data);
  }
  
  async deleteEducation(id: string) {
    return this.delete(`/profile/resume/education/${id}`);
  }
}

// Define Zod schemas for validation
const personalInfoSchema = z.object({
  fullName: z.string().min(2, { message: "Name must be at least 2 characters" }),
  title: z.string().optional(),
  email: z.string().email({ message: "Invalid email address" }),
  phone: z.string().optional(),
  location: z.string().optional(),
  bio: z.string().max(500, { message: "Bio must be less than 500 characters" }).optional(),
  website: z.string().url({ message: "Invalid URL" }).optional().or(z.literal('')),
});

const experienceSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(2, { message: "Title is required" }),
  company: z.string().min(2, { message: "Company is required" }),
  location: z.string().optional(),
  startDate: z.string(),
  endDate: z.string().optional().or(z.literal('')),
  current: z.boolean().default(false),
  description: z.string().optional(),
});

const educationSchema = z.object({
  id: z.string().optional(),
  institution: z.string().min(2, { message: "Institution is required" }),
  degree: z.string().min(2, { message: "Degree is required" }),
  field: z.string().optional(),
  startDate: z.string(),
  endDate: z.string().optional().or(z.literal('')),
  current: z.boolean().default(false),
  description: z.string().optional(),
});

const skillSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, { message: "Skill name is required" }),
  level: z.number().min(1).max(5).default(3),
});

type PersonalInfoFormValues = z.infer<typeof personalInfoSchema>;
type ExperienceFormValues = z.infer<typeof experienceSchema>;
type EducationFormValues = z.infer<typeof educationSchema>;

export default function ResumeEditor() {
  const { t } = useClientTranslation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('personal');
  const [loading, setLoading] = useState(false);
  const [experiences, setExperiences] = useState<ExperienceFormValues[]>([]);
  const [educations, setEducations] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const profileService = new ProfileService();
  
  // Define forms for each section
  const personalInfoForm = useForm<PersonalInfoFormValues>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      fullName: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      bio: '',
      website: '',
    },
  });
  
  const experienceForm = useForm<ExperienceFormValues>({
    resolver: zodResolver(experienceSchema),
    defaultValues: {
      title: '',
      company: '',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    },
  });
  
  const educationForm = useForm<EducationFormValues>({
    resolver: zodResolver(educationSchema),
    defaultValues: {
      institution: '',
      degree: '',
      field: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    },
  });
  
  // Load resume data on component mount
  useEffect(() => {
    const loadResumeData = async () => {
      try {
        setLoading(true);
        const response = await profileService.getResumeData();
        const data = response.data;
        
        // Populate personal info form
        personalInfoForm.reset({
          fullName: data.fullName || '',
          title: data.title || '',
          email: data.email || '',
          phone: data.phone || '',
          location: data.location || '',
          bio: data.bio || '',
          website: data.website || '',
        });
        
        // Set experiences, educations, and skills
        if (data.experiences) setExperiences(data.experiences);
        if (data.educations) setEducations(data.educations);
        if (data.skills) setSkills(data.skills);
      } catch (error) {
        console.error('Failed to load resume data:', error);
        toast({
          title: t('common.error') as string,
          description: 'Failed to load resume data. Please try again later.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    
    loadResumeData();
  }, []);
  
  // Handle personal info form submission
  const onPersonalInfoSubmit = async (data: PersonalInfoFormValues) => {
    try {
      setLoading(true);
      await profileService.updateResumeData({
        ...data,
        type: 'personal'
      });
      
      toast({
        title: t('common.success') as string,
        description: 'Personal information updated successfully.',
      });
    } catch (error) {
      console.error('Failed to update personal info:', error);
      toast({
        title: t('common.error') as string,
        description: 'Failed to update personal information. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Handle experience form submission
  const onExperienceSubmit = async (data: ExperienceFormValues) => {
    try {
      setLoading(true);
      
      // If id exists, update existing experience
      if (data.id) {
        await profileService.updateExperience(data.id, data);
        setExperiences(prev => prev.map(exp => exp.id === data.id ? data : exp));
      } else {
        // Otherwise add new experience
        const response = await profileService.addExperience(data);
        const newExperience = { ...data, id: response.data.id };
        setExperiences(prev => [...prev, newExperience]);
      }
      
      // Reset the form
      experienceForm.reset({
        title: '',
        company: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        description: '',
      });
      
      toast({
        title: t('common.success') as string,
        description: 'Experience updated successfully.',
      });
    } catch (error) {
      console.error('Failed to update experience:', error);
      toast({
        title: t('common.error') as string,
        description: 'Failed to update experience. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Handle experience deletion
  const handleDeleteExperience = async (id: string) => {
    try {
      setLoading(true);
      await profileService.deleteExperience(id);
      setExperiences(prev => prev.filter(exp => exp.id !== id));
      
      toast({
        title: t('common.success') as string,
        description: 'Experience deleted successfully.',
      });
    } catch (error) {
      console.error('Failed to delete experience:', error);
      toast({
        title: t('common.error') as string,
        description: 'Failed to delete experience. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{t('profile.editResume')}</CardTitle>
        <CardDescription>{t('profile.editResumeDesc')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="personal">{t('profile.personalInfo')}</TabsTrigger>
            <TabsTrigger value="experience">{t('profile.experience')}</TabsTrigger>
            <TabsTrigger value="education">{t('profile.education')}</TabsTrigger>
            <TabsTrigger value="skills">{t('profile.skills')}</TabsTrigger>
          </TabsList>
          
          <TabsContent value="personal">
            <Form {...personalInfoForm}>
              <form onSubmit={personalInfoForm.handleSubmit(onPersonalInfoSubmit)} className="space-y-4">
                <FormField
                  control={personalInfoForm.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('profile.fullName')}</FormLabel>
                      <FormControl>
                        <Input placeholder={t('profile.fullNamePlaceholder') as string} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={personalInfoForm.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('profile.title')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('profile.titlePlaceholder') as string} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={personalInfoForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('profile.email')}</FormLabel>
                        <FormControl>
                          <Input placeholder="email@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={personalInfoForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('profile.phone')}</FormLabel>
                        <FormControl>
                          <Input placeholder="+1 234 567 8900" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={personalInfoForm.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('profile.location')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('profile.locationPlaceholder') as string} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={personalInfoForm.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('profile.website')}</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={personalInfoForm.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('profile.bio')}</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder={t('profile.bioPlaceholder') as string} 
                          className="min-h-32"
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        {t('profile.bioDescription')}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {t('common.save')}
                </Button>
              </form>
            </Form>
          </TabsContent>
          
          <TabsContent value="experience">
            <div className="mb-8">
              <h3 className="text-lg font-medium mb-4">{t('profile.addExperience')}</h3>
              <Form {...experienceForm}>
                <form onSubmit={experienceForm.handleSubmit(onExperienceSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={experienceForm.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('profile.jobTitle')}</FormLabel>
                          <FormControl>
                            <Input placeholder={t('profile.jobTitlePlaceholder') as string} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={experienceForm.control}
                      name="company"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('profile.company')}</FormLabel>
                          <FormControl>
                            <Input placeholder={t('profile.companyPlaceholder') as string} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  {/* More form fields for experience... */}
                  
                  <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {experienceForm.getValues('id') ? t('common.update') : t('common.add')}
                  </Button>
                </form>
              </Form>
            </div>
            
            <div>
              <h3 className="text-lg font-medium mb-4">{t('profile.experienceList')}</h3>
              {experiences.length === 0 ? (
                <p className="text-gray-500">{t('profile.noExperience')}</p>
              ) : (
                <div className="space-y-4">
                  {experiences.map((exp) => (
                    <Card key={exp.id} className="p-4">
                      <div className="flex justify-between">
                        <div>
                          <h4 className="font-medium">{exp.title}</h4>
                          <p className="text-sm text-gray-500">{exp.company}</p>
                          <p className="text-sm text-gray-500">
                            {exp.startDate} - {exp.current ? t('profile.present') : exp.endDate}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              experienceForm.reset(exp);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                          >
                            {t('common.edit')}
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => exp.id && handleDeleteExperience(exp.id)}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="education">
            {/* Similar structure to experience tab */}
            <p>Education form will go here</p>
          </TabsContent>
          
          <TabsContent value="skills">
            {/* Skills form */}
            <p>Skills form will go here</p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
} 