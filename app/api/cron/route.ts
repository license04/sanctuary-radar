
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CityData = {
  player_id?: string | number;
  name?: string;
  x?: number;
  y?: number;
  level?: number;
  power?: number;
  kills?: number;
  alliance_id?: string | number;
  alliance_tag?: string;
};

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;

  if (
    !cronSecret ||
    request.headers.get("authorization") !== `Bearer ${cronSecret}`
  ) {
    return NextResponse.json(
      { error: "인증되지 않은 요청입니다." },
      { status: 401 }
    );
  }

  const apiKey = process.env.LAST_ASYLUM_API_KEY;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!apiKey || !supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { error: "서버 환경변수가 설정되지 않았습니다." },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      "https://api.lastasylumtracker.com/v1/map/271?layers=cities",
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "X-API-Key": apiKey,
          "User-Agent": "SanctuaryRadar/1.0",
        },
        cache: "no-store",
      }
    );

    const payload: unknown = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: `지도 API 오류 ${response.status}` },
        { status: response.status }
      );
    }

    const data = payload as {
      cities?: CityData[];
      map?: { cities?: CityData[] };
      data?: { cities?: CityData[] };
      result?: { cities?: CityData[] };
    };

    const cities =
      data.cities ??
      data.map?.cities ??
      data.data?.cities ??
      data.result?.cities;

    if (!Array.isArray(cities)) {
      return NextResponse.json(
        { error: "성당 목록을 찾지 못했습니다." },
        { status: 502 }
      );
    }

    const snapshots = cities
      .filter((city) => city.player_id != null)
      .map((city) => ({
        server: 271,
        player_id: String(city.player_id),
        name: city.name ?? null,
        x: city.x ?? null,
        y: city.y ?? null,
        level: city.level ?? null,
        power: city.power ?? null,
        kills: city.kills ?? null,
        alliance_id:
          city.alliance_id != null
            ? String(city.alliance_id)
            : null,
        alliance_tag: city.alliance_tag ?? null,
      }));

    for (let i = 0; i < snapshots.length; i += 500) {
      const batch = snapshots.slice(i, i + 500);

      const saveResponse = await fetch(
        `${supabaseUrl}/rest/v1/sanctuary_snapshots`,
        {
          method: "POST",
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify(batch),
        }
      );

      if (!saveResponse.ok) {
        return NextResponse.json(
          { error: "성당 데이터 저장에 실패했습니다." },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      server: 271,
      count: cities.length,
      saved: snapshots.length,
      collectedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "자동 수집 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
