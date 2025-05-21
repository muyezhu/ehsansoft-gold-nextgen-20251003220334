import { NextRequest, NextResponse } from 'next/server';
import { getAllDocs, docsToSearchable } from '../../../lib/docs';
import { searchDocuments, initializeSearch } from '../../../lib/search';

// Initialize search index in memory - will be called once on cold start
let searchInitialized = false;
const initSearch = async () => {
  if (searchInitialized) return;
  
  try {
    const docs = await getAllDocs();
    const searchableDocs = docsToSearchable(docs);
    await initializeSearch(searchableDocs);
    searchInitialized = true;
    console.log('Search index initialized with', searchableDocs.length, 'documents');
  } catch (error) {
    console.error('Failed to initialize search index:', error);
  }
};

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q') || '';
  
  // Initialize search index if not already done
  if (!searchInitialized) {
    await initSearch();
  }
  
  try {
    const results = await searchDocuments(query);
    
    return NextResponse.json({ 
      results,
      query,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({ 
      error: 'Search failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

// Preload search index on server start (optional but recommended)
initSearch().catch(console.error); 