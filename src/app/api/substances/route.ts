import { NextRequest, NextResponse } from 'next/server';
import { upsertSubstance } from '@/lib/neo4j/queries';
import { MedicalSubstance } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const substance: MedicalSubstance = {
      id: body.id,
      name: body.name,
      code: body.code,
      description: body.description,
      properties: body.properties || {},
    };

    await upsertSubstance(substance);

    return NextResponse.json({ success: true, message: 'Substance imported successfully' });
  } catch (error) {
    console.error('Error importing substance:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
