import { NextResponse } from "next/server";
import { prisma } from "@/lib/prismadb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const trades = await prisma.trade.findMany({
    where: { user: { email: session.user.email } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ trades });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await request.json();
  const { symbol, direction, entry, exit, risk, profitLoss, strategy, notes } = data;

  if (!symbol || !direction || typeof entry !== "number" || typeof exit !== "number" || typeof risk !== "number" || typeof profitLoss !== "number") {
    return NextResponse.json({ error: "Missing required trade fields." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 401 });
  }

  const trade = await prisma.trade.create({
    data: {
      userId: user.id,
      symbol,
      direction,
      entry,
      exit,
      risk,
      profitLoss,
      strategy,
      notes,
    },
  });

  return NextResponse.json({ trade });
}
