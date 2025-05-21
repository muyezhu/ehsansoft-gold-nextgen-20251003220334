"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, X, CheckCircle, InfoIcon, ActivityIcon } from "lucide-react";
import { usePathname } from "next/navigation";

type HealthStatus = "healthy" | "degraded" | "unhealthy" | "loading";

interface HealthCheckResponse {
  status: HealthStatus;
  version: string;
  timestamp: number;
  environment: string;
  components: {
    database: { status: HealthStatus };
    redis: { status: HealthStatus };
    external_services: {
      status: HealthStatus;
      services: Record<string, { status: HealthStatus }>;
    };
  };
}

export default function HealthBanner() {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pathname = usePathname();

  // Only show on admin pages
  const shouldShow = pathname?.startsWith("/admin") && isVisible;

  useEffect(() => {
    // Reset state when navigating between pages
    setIsVisible(true);
    
    // Only fetch health status on admin pages
    if (!pathname?.startsWith("/admin")) return;

    const fetchHealthStatus = async () => {
      setIsLoading(true);
      try {
        const response = await fetch("/api/health");
        if (!response.ok) {
          throw new Error(`Health check failed: ${response.statusText}`);
        }
        const data = await response.json();
        setHealth(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch health status");
        // If we can't reach the health endpoint, mark system as unhealthy
        setHealth({
          status: "unhealthy",
          version: "unknown",
          timestamp: Date.now(),
          environment: "unknown",
          components: {
            database: { status: "unhealthy" },
            redis: { status: "unhealthy" },
            external_services: { 
              status: "unhealthy",
              services: {}
            }
          }
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchHealthStatus();
    
    // Refresh health status every 60 seconds
    const interval = setInterval(fetchHealthStatus, 60000);
    return () => clearInterval(interval);
  }, [pathname]);

  if (!shouldShow || (!health && !error && !isLoading)) return null;

  // Determine banner style based on health status
  const getBannerStyle = () => {
    if (isLoading) return "bg-blue-50 border-blue-200 text-blue-700";
    if (error || health?.status === "unhealthy") {
      return "bg-red-50 border-red-200 text-red-700";
    }
    if (health?.status === "degraded") {
      return "bg-yellow-50 border-yellow-200 text-yellow-700";
    }
    return "bg-green-50 border-green-200 text-green-700";
  };

  // Get the appropriate icon
  const getIcon = () => {
    if (isLoading) return <ActivityIcon className="animate-spin h-5 w-5" />;
    if (error || health?.status === "unhealthy") {
      return <AlertTriangle className="h-5 w-5" />;
    }
    if (health?.status === "degraded") {
      return <InfoIcon className="h-5 w-5" />;
    }
    return <CheckCircle className="h-5 w-5" />;
  };

  // Get message based on status
  const getMessage = () => {
    if (isLoading) return "Checking system health...";
    if (error) return `System health check failed: ${error}`;
    
    if (health?.status === "unhealthy") {
      const issues = [];
      if (health.components.database.status !== "healthy") {
        issues.push("Database");
      }
      if (health.components.redis.status !== "healthy") {
        issues.push("Redis");
      }
      if (health.components.external_services.status !== "healthy") {
        issues.push("External Services");
      }
      return `System is experiencing critical issues: ${issues.join(", ")}`;
    }
    
    if (health?.status === "degraded") {
      const issues = [];
      if (health.components.database.status !== "healthy") {
        issues.push("Database");
      }
      if (health.components.redis.status !== "healthy") {
        issues.push("Redis");
      }
      if (health.components.external_services.status !== "healthy") {
        issues.push("External Services");
      }
      return `System is running in degraded state: ${issues.join(", ")}`;
    }
    
    return "All systems operational";
  };

  return (
    <div className={`${getBannerStyle()} border-l-4 p-4 mb-4 flex items-center justify-between`}>
      <div className="flex items-center space-x-3">
        {getIcon()}
        <div>
          <p className="font-medium">{getMessage()}</p>
          {!isLoading && health && (
            <p className="text-sm opacity-75">
              Last updated: {new Date(health.timestamp * 1000).toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>
      <button 
        className="p-1 rounded-md focus:outline-none"
        onClick={() => setIsVisible(false)}
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
} 