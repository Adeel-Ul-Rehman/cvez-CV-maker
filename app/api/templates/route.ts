import { NextRequest, NextResponse } from 'next/server';
import { getMergedTemplateCatalog } from '@/lib/cv/template-catalog';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const templates = await getMergedTemplateCatalog();
  return NextResponse.json({ ok: true, templates });
}
