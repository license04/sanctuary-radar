
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const apiKey = process.env.LAST_ASYLUM_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "서버 API 키가 설정되지 않았습니다." },
      { status: 500 }
    );
  }

  const server = request.nextUrl.searchParams.get("server")?.trim();

  if (!server || !/^\d{1,5}$/.test(server)) {
    return NextResponse.json(
      { error: "올바른 서버 번호를 입력해 주세요." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `https://api.lastasylumtracker.com/v1/map/${encodeURIComponent(server)}?layers=cities`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "X-API-Key": apiKey,
          "User-Agent": "SanctuaryRadar/1.0",
        },
        cache: "no-store",
      }
    );

    const payload = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: payload?.message || payload?.error || `API 오류 ${response.status}` },
        { status: response.status }
      );
    }

    const cities =
      payload?.cities ??
      payload?.map?.cities ??
      payload?.data?.cities ??
      payload?.result?.cities;

    if (!Array.isArray(cities)) {
      return NextResponse.json(
        { error: "성당 목록을 응답에서 찾지 못했습니다." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      server,
      count: cities.length,
      scannedAt: payload?.scanned_at ?? null,
      cities,
    });
  } catch {
    return NextResponse.json(
      { error: "API 연결에 실패했습니다." },
      { status: 502 }
    );
  }
}
