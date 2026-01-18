import { NextRequest, NextResponse } from 'next/server';
import { upsertProduct } from '@/lib/neo4j-queries';
import { MedicalProduct } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const product: MedicalProduct = {
      id: body.id,
      name: body.name,
      code: body.code,
      description: body.description,
      substances: body.substances || [],
      properties: body.properties || {},
    };

    await upsertProduct(product);

    return NextResponse.json({ success: true, message: 'Product imported successfully' });
  } catch (error) {
    console.error('Error importing product:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
