import { NextRequest, NextResponse } from 'next/server';
import { getFormattedMetrics, metrics } from '@/lib/monitoring/metrics';
import { withMonitoring } from '@/middleware/monitoring';

/**
 * API route that exposes application metrics in Prometheus format
 * This endpoint is meant to be scraped by Prometheus for monitoring.
 */
async function handler(req: NextRequest) {
  // In production, you may want to add authentication here
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isProduction) {
    const authHeader = req.headers.get('authorization');
    
    if (!authHeader) {
      return new NextResponse('Unauthorized', {
        status: 401,
        headers: {
          'WWW-Authenticate': 'Basic realm="Metrics Access"'
        }
      });
    }
    
    try {
      // Basic auth check for production
      const encoded = authHeader.split(' ')[1];
      const decoded = Buffer.from(encoded, 'base64').toString();
      const [username, password] = decoded.split(':');
      
      const validUsername = process.env.METRICS_USERNAME;
      const validPassword = process.env.METRICS_PASSWORD;
      
      if (username !== validUsername || password !== validPassword) {
        return new NextResponse('Unauthorized', { 
          status: 401,
          headers: {
            'WWW-Authenticate': 'Basic realm="Metrics Access"'
          }
        });
      }
    } catch (e) {
      return new NextResponse('Unauthorized', { 
        status: 401,
        headers: {
          'WWW-Authenticate': 'Basic realm="Metrics Access"'
        }
      });
    }
  }
  
  // Track this metrics request
  metrics.recordApiRequest('/api/metrics', 'GET', 200);
  
  // Get the metrics in Prometheus format
  const metricsOutput = getFormattedMetrics();
  
  // Add build info
  const buildInfo = `
# HELP nextjs_build_info Information about the Next.js application build
# TYPE nextjs_build_info gauge
nextjs_build_info{version="${process.env.NEXT_PUBLIC_APP_VERSION || 'unknown'}", node_env="${process.env.NODE_ENV}", git_commit="${process.env.NEXT_PUBLIC_GIT_COMMIT || 'unknown'}"} 1
`;

  // Add runtime info
  const uptimeSeconds = Math.floor(process.uptime());
  const memoryUsage = process.memoryUsage();
  const runtimeInfo = `
# HELP nodejs_uptime_seconds The uptime of the Node.js process in seconds
# TYPE nodejs_uptime_seconds gauge
nodejs_uptime_seconds ${uptimeSeconds}

# HELP nodejs_heap_size_used_bytes The heap memory used by the Node.js process in bytes
# TYPE nodejs_heap_size_used_bytes gauge
nodejs_heap_size_used_bytes ${memoryUsage.heapUsed}

# HELP nodejs_heap_size_total_bytes The total heap memory available to the Node.js process in bytes
# TYPE nodejs_heap_size_total_bytes gauge
nodejs_heap_size_total_bytes ${memoryUsage.heapTotal}

# HELP nodejs_external_memory_bytes The memory used by C++ objects bound to JavaScript objects managed by V8
# TYPE nodejs_external_memory_bytes gauge
nodejs_external_memory_bytes ${memoryUsage.external}

# HELP nodejs_rss_bytes The resident set size memory used by the Node.js process in bytes
# TYPE nodejs_rss_bytes gauge
nodejs_rss_bytes ${memoryUsage.rss}
`;

  // Return the metrics with the correct content type for Prometheus
  return new NextResponse(buildInfo + runtimeInfo + metricsOutput, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}

// Export the handler with monitoring middleware
export const GET = withMonitoring(handler);

// Only allow GET requests to this endpoint
export const dynamic = 'force-dynamic';