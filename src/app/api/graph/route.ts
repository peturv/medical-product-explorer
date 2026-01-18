import { NextRequest, NextResponse } from 'next/server';
import { getGraphData } from '@/lib/neo4j-queries';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '100', 10);

    const data = await getGraphData(limit);

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching graph data:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
