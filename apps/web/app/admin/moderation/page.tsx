import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { 
  ContentModerationDashboard,
  ContentFilteringRulesEngine,
  AutomatedContentScanning,
  UserReputationSystem,
  ModerationActionTemplates,
  AppealManagementSystem,
  ModeratorPerformanceMetrics
} from '@/components/admin/moderation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  AlertTriangle, Shield, Users, MessageSquare, 
  FileText, BarChart, Settings
} from 'lucide-react';

export const metadata = {
  title: 'Content Moderation | MelliGold Admin',
  description: 'Comprehensive content moderation tools for the MelliGold platform',
};

export default async function ModerationPage() {
  // Get authenticated user session
  const session = await getSession();
  
  // Check if user is authenticated and is an admin
  if (!session || session.user.role !== 'admin') {
    redirect('/login?callbackUrl=/admin/moderation');
  }

  return (
    <div className="container mx-auto py-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Content Moderation</h1>
        <p className="text-gray-500">
          Comprehensive tools to manage user-generated content and enforce community guidelines
        </p>
      </div>

      <Tabs defaultValue="dashboard" className="w-full">
        <TabsList className="grid grid-cols-2 md:grid-cols-7 mb-8">
          <TabsTrigger value="dashboard" className="flex items-center">
            <AlertTriangle className="mr-2 h-4 w-4" />
            <span className="hidden md:inline">Dashboard</span>
          </TabsTrigger>
          <TabsTrigger value="rules" className="flex items-center">
            <Shield className="mr-2 h-4 w-4" />
            <span className="hidden md:inline">Rules</span>
          </TabsTrigger>
          <TabsTrigger value="scanning" className="flex items-center">
            <Settings className="mr-2 h-4 w-4" />
            <span className="hidden md:inline">Scanning</span>
          </TabsTrigger>
          <TabsTrigger value="reputation" className="flex items-center">
            <Users className="mr-2 h-4 w-4" />
            <span className="hidden md:inline">Reputation</span>
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center">
            <MessageSquare className="mr-2 h-4 w-4" />
            <span className="hidden md:inline">Templates</span>
          </TabsTrigger>
          <TabsTrigger value="appeals" className="flex items-center">
            <FileText className="mr-2 h-4 w-4" />
            <span className="hidden md:inline">Appeals</span>
          </TabsTrigger>
          <TabsTrigger value="metrics" className="flex items-center">
            <BarChart className="mr-2 h-4 w-4" />
            <span className="hidden md:inline">Metrics</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <ContentModerationDashboard />
        </TabsContent>

        <TabsContent value="rules">
          <ContentFilteringRulesEngine />
        </TabsContent>

        <TabsContent value="scanning">
          <AutomatedContentScanning />
        </TabsContent>

        <TabsContent value="reputation">
          <UserReputationSystem />
        </TabsContent>

        <TabsContent value="templates">
          <ModerationActionTemplates />
        </TabsContent>

        <TabsContent value="appeals">
          <AppealManagementSystem />
        </TabsContent>

        <TabsContent value="metrics">
          <ModeratorPerformanceMetrics />
        </TabsContent>
      </Tabs>
    </div>
  );
} 