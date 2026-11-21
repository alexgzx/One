/**
 * GET /api/agent/detect
 * 扫描本机已安装的 AI Agent
 */
import { NextResponse } from 'next/server';
import { detectAll } from '@/shared/lib/agent-config';

export async function GET() {
  try {
    const results = detectAll();
    return NextResponse.json({ ok: true, agents: results });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
