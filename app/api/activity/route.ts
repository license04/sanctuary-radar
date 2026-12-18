
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const server = Number(searchParams.get("server") ?? "271");
  const days = Number(searchParams.get("days") ?? "7");

  if (!Number.isInteger(server) || server <= 0) {
    return NextResponse.json(
      { error: "올바른 서버 번호가 아닙니다." },
      { status: 400 }
    );
  }

  if (![3, 7, 14, 30].includes(days)) {
    return NextResponse.json(
      { error: "기간은 3, 7, 14, 30일 중 선택해야 합니다." },
      { status: 400 }
    );
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { error: "Supabase 환경변수가 설정되지 않았습니다." },
      { status: 500 }
    );
  }

  try {
    const allData = [];
    const pageSize = 1000;
    let offset = 0;

    while (true) {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/rpc/get_sanctuary_activity_page`,
        {
          method: "POST",
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            p_server: server,
            p_days: days,
            p_offset: offset,
            p_limit: pageSize,
          }),
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        return NextResponse.json(
          { error: "활동 기록 조회에 실패했습니다.", details: result },
          { status: response.status }
        );
      }

      if (!Array.isArray(result) || result.length === 0) {
        break;
      }

      allData.push(...result);
      offset += result.length;

      if (result.length < pageSize) {
        break;
      }
    }

    return NextResponse.json({
      success: true,
      server,
      days,
      count: allData.length,
      data: allData,
    });
  } catch {
    return NextResponse.json(
      { error: "활동 기록을 조회하는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
