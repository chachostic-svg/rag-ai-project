import { NextRequest, NextResponse } from 'next/server';
import { syncAndLoadKnowledgeBase } from '@/lib/googleRagEngine';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { report } = await syncAndLoadKnowledgeBase(false);
    return NextResponse.json({
      ok: true,
      ...report,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка проверки синхронизации Google Drive.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    let force = false;
    try {
      const body = await req.json();
      force = Boolean(body?.force);
    } catch {
      force = false;
    }

    const { report } = await syncAndLoadKnowledgeBase(force);
    return NextResponse.json({
      ok: true,
      ...report,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка пересборки RAG-данных из Google Drive.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
