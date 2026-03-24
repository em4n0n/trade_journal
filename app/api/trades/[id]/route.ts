import { NextResponse } from "next/server";
import { prisma } from "@/lib/prismadb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function PATCH(request: Request, { params }: { params: { id: string } | Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resolvedParams = await params;
  const { id } = resolvedParams;
  const body = await request.json();

  const trade = await prisma.trade.findUnique({ where: { id } });
  if (!trade) {
    return NextResponse.json({ error: "Trade not found" }, { status: 404 });
  }

  if (trade.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.trade.update({
    where: { id },
    data: {
      symbol: body.symbol ?? trade.symbol,
      direction: body.direction ?? trade.direction,
      entry: typeof body.entry === "number" ? body.entry : trade.entry,
      exit: typeof body.exit === "number" ? body.exit : trade.exit,
      risk: typeof body.risk === "number" ? body.risk : trade.risk,
      profitLoss: typeof body.profitLoss === "number" ? body.profitLoss : trade.profitLoss,
      strategy: body.strategy ?? trade.strategy,
      notes: body.notes ?? trade.notes,
    },
  });

  return NextResponse.json({ trade: updated });
}

export async function DELETE(request: Request, { params }: { params: { id: string } | Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resolvedParams = await params;
  const { id } = resolvedParams;

  const trade = await prisma.trade.findUnique({ where: { id } });
  if (!trade) {
    return NextResponse.json({ error: "Trade not found" }, { status: 404 });
  }

  if (trade.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.trade.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
