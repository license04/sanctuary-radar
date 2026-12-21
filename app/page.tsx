
"use client";

import { useState } from "react";

type City = {
  player_id: string;
  name?: string;
  x: number;
  y: number;
  level?: number;
  power?: number;
  previous_power?: number;
  alliance_tag?: string;
  first_seen?: string;
  last_seen?: string;
  activity_detected: boolean;
};

function getActivityStatus(city: City, days: number) {
  if (city.activity_detected) {
    return "활동 흔적 확인";
  }

  if (!city.first_seen || !city.last_seen) {
    return "기록 부족";
  }

  const first = new Date(city.first_seen).getTime();
  const last = new Date(city.last_seen).getTime();
  const observedDays = (last - first) / (1000 * 60 * 60 * 24);

  // 48시간 미만의 관측 기록은 판정하기에 부족한 것으로 처리합니다.
if (observedDays < 2) {
  return "기록 부족";
}
  return "활동 흔적 미확인";
}

export default function Home() {
  const [server, setServer] = useState("271");
  const [inactiveDays, setInactiveDays] = useState("7");
  const [originX, setOriginX] = useState("");
  const [originY, setOriginY] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [noAllianceOnly, setNoAllianceOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const days = Number(inactiveDays);

  async function handleSearch() {
    if (!server.trim() || !/^\d{1,5}$/.test(server.trim())) {
      setMessage("올바른 서버 번호를 입력해 주세요.");
      return;
    }

    setLoading(true);
    setMessage("활동 기록을 불러오는 중입니다.");

    try {
      const response = await fetch(
        `/api/activity?server=${encodeURIComponent(server.trim())}&days=${days}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "활동 기록을 가져오지 못했습니다.");
      }

      setCities(data.data || []);
      setPage(0);
      setMessage(`활동 기록 ${data.count.toLocaleString("ko-KR")}개를 불러왔습니다.`);
    } catch (error) {
      setCities([]);
      setMessage(
        error instanceof Error ? error.message : "오류가 발생했습니다."
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredCities = cities.filter((city) => {
    if (noAllianceOnly && city.alliance_tag?.trim()) {
      return false;
    }
    return true;
  });

  const sortedCities = [...filteredCities].sort((a, b) => {
    if (originX !== "" && originY !== "") {
      const x = Number(originX);
      const y = Number(originY);
      const da = Math.hypot(a.x - x, a.y - y);
      const db = Math.hypot(b.x - x, b.y - y);
      return da - db;
    }

    return (Number(b.power) || 0) - (Number(a.power) || 0);
  });

  const pageSize = 100;
  const pageCount = Math.ceil(sortedCities.length / pageSize);
  const pageCities = sortedCities.slice(
    page * pageSize,
    (page + 1) * pageSize
  );

  const activeCount = filteredCities.filter(
    (city) => city.activity_detected
  ).length;

  const insufficientCount = filteredCities.filter(
    (city) => getActivityStatus(city, days) === "기록 부족"
  ).length;

  const noTraceCount = filteredCities.filter(
    (city) => getActivityStatus(city, days) === "활동 흔적 미확인"
  ).length;

  return (
    <main className="container">
      <header className="header">
        <div className="logo">🏰</div>
        <div>
          <h1>성당 레이더</h1>
          <p>SANCTUARY RADAR</p>
        </div>
      </header>

      <section className="intro">
        <h2>성당 활동 탐색</h2>
        <p>성당의 전투력 변화와 활동 흔적을 확인하세요.</p>
      </section>

      <section className="panel">
        <h2>검색 조건</h2>

        <label>서버 번호</label>
        <input
          value={server}
          onChange={(e) => setServer(e.target.value)}
          placeholder="예: 271"
          inputMode="numeric"
        />

        <label>활동 비교 기간</label>
        <select
          value={inactiveDays}
          onChange={(e) => setInactiveDays(e.target.value)}
        >
          <option value="3">최근 3일</option>
          <option value="7">최근 7일</option>
          <option value="14">최근 14일</option>
          <option value="30">최근 30일</option>
        </select>

        <label>
          <input
            type="checkbox"
            checked={noAllianceOnly}
            onChange={(e) => {
              setNoAllianceOnly(e.target.checked);
              setPage(0);
            }}
          />
          무연맹 성당만 보기
        </label>

        <h3>기준 좌표 (선택)</h3>
        <div className="coordinates">
          <input
            value={originX}
            onChange={(e) => setOriginX(e.target.value)}
            placeholder="X 좌표"
            inputMode="numeric"
          />
          <input
            value={originY}
            onChange={(e) => setOriginY(e.target.value)}
            placeholder="Y 좌표"
            inputMode="numeric"
          />
        </div>

        <button onClick={handleSearch} disabled={loading}>
          {loading ? "검색 중..." : "활동 기록 검색"}
        </button>

        {message && <p className="message">{message}</p>}
      </section>

      <section className="panel">
        <h2>활동 기록 요약</h2>
        <p>검색 결과: {filteredCities.length.toLocaleString("ko-KR")}개</p>
        <p>활동 흔적 확인: {activeCount.toLocaleString("ko-KR")}개</p>
        <p>활동 흔적 미확인: {noTraceCount.toLocaleString("ko-KR")}개</p>
        <p>기록 부족: {insufficientCount.toLocaleString("ko-KR")}개</p>
        <p className="hint">
          전투력 상승은 활동의 증거가 될 수 있습니다.
          상승이 없더라도 미접속을 확정할 수는 없습니다.
        </p>
      </section>

      <section className="panel">
        <h2>성당 목록 ({sortedCities.length.toLocaleString("ko-KR")}개)</h2>

        {sortedCities.length === 0 ? (
          <p className="empty">검색된 성당이 없습니다.</p>
        ) : (
          <>
            <p className="hint">
              {page + 1} / {Math.max(pageCount, 1)} 페이지 · 페이지당 100개
            </p>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th>닉네임</th>
                    <th>좌표</th>
                    <th>레벨</th>
                    <th>현재 전투력</th>
                    <th>전투력 변화</th>
                    <th>연맹</th>
                    <th>활동 판정</th>
                  </tr>
                </thead>
                <tbody>
                  {pageCities.map((city) => {
                    const difference =
                      (Number(city.power) || 0) -
                      (Number(city.previous_power) || 0);

                    return (
                      <tr key={city.player_id}>
                        <td>{city.name || "이름 없음"}</td>
                        <td>{city.x}, {city.y}</td>
                        <td>{city.level ?? "-"}</td>
                        <td>
                          {(Number(city.power) || 0).toLocaleString("ko-KR")}
                        </td>
                        <td>
                          {difference > 0 ? "+" : ""}
                          {difference.toLocaleString("ko-KR")}
                        </td>
                        <td>{city.alliance_tag || "무연맹"}</td>
                        <td>{getActivityStatus(city, days)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{
              display: "flex",
              justifyContent: "center",
              gap: "12px",
              marginTop: "16px"
            }}>
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                이전
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                disabled={page >= pageCount - 1}
              >
                다음
              </button>
            </div>
          </>
        )}
      </section>

      <section className="panel">
        <h2>성당 내부 창고 자원</h2>
        <div className="resources">
          <div>🪵 목재 <strong>확인 대기</strong></div>
          <div>🌿 약재 <strong>확인 대기</strong></div>
          <div>🍖 식량 <strong>확인 대기</strong></div>
        </div>
        <p className="hint">
          내부 창고 자원량은 API 제공 여부를 확인해야 합니다.
        </p>
      </section>

      <footer>SANCTUARY RADAR · Independent Project</footer>
    </main>
  );
}
