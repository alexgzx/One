/**
 * GET    /api/agent/[agentId]  — 读取当前 Agent 配置
 * POST   /api/agent/[agentId]  — 把 Agent 配置指向 9Router 本地网关
 * DELETE /api/agent/[agentId]  — 从备份恢复 Agent 原始配置
 */
import { NextResponse } from 'next/server';
import { getAgent } from '@/shared/lib/agent-config';

export async function GET(request, { params }) {
  try {
    const agentId = (await params).agentId;
    const agent = getAgent(agentId);
    if (!agent) {
      return NextResponse.json({ ok: false, error: `Unknown agent: ${agentId}` }, { status: 404 });
    }
    if (!agent.detect()) {
      return NextResponse.json({ ok: false, error: 'Agent not installed' }, { status: 404 });
    }
    const config = agent.read();
    return NextResponse.json({ ok: true, agent: config });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const agentId = (await params).agentId;
    const agent = getAgent(agentId);
    if (!agent) {
      return NextResponse.json({ ok: false, error: `Unknown agent: ${agentId}` }, { status: 404 });
    }

    const body = await request.json();
    const { gatewayUrl, gatewayKey, modelId, modelName } = body;

    if (!gatewayUrl || !modelId) {
      return NextResponse.json({ ok: false, error: 'gatewayUrl and modelId are required' }, { status: 400 });
    }

    agent.write({ gatewayUrl, gatewayKey, modelId, modelName });
    return NextResponse.json({ ok: true, message: `${agent.name} configured → ${modelId}` });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const agentId = (await params).agentId;
    const agent = getAgent(agentId);
    if (!agent) {
      return NextResponse.json({ ok: false, error: `Unknown agent: ${agentId}` }, { status: 404 });
    }
    agent.restore();
    return NextResponse.json({ ok: true, message: `${agent.name} restored` });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
