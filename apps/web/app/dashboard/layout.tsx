import { Breadcrumb } from "../../components/dashboard/Breadcrumb";
import { Sidebar } from "../../components/dashboard/Sidebar";
import { Navbar } from "../../components/dashboard/Navbar";
import { DashboardHeader } from "../../components/dashboard/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <Navbar />
      
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Sidebar Navigation */}
        <aside className="w-64 flex-shrink-0 border-l border-gray-200 bg-white">
          <Sidebar />
        </aside>

        {/* Main Content Area */}
        <main
          id="dashboard-main-content"
          role="main"
          tabIndex={-1}
          className="flex-1 overflow-auto"
        >
          <div className="container mx-auto px-6 py-8">
            {/* Header with user info and notifications */}
            <DashboardHeader />
            
            {/* Breadcrumb Navigation */}
            <div className="mt-4 mb-6">
              <Breadcrumb />
            </div>

            {/* Page Content */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
} 