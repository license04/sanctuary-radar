
"use client";

import { useState } from "react";

type City = {
  player_id?: string | number;
  name?: string;
  x: number;
  y: number;
  level?: number;
  power?: number;
  alliance_tag?: string;
};

export default function Home() {
  const [server, setServer] = useState("");
  const [inactiveDays, setInactiveDays] = useState("7");
  const [originX, setOriginX] = useState("");
  const [originY, setOriginY] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [scannedAt, setScannedAt] = useState<number | null>(null);

  async function handleSearch() {
    if (!server.trim() || !/^\d{1,5}$/.test(server.trim())) {
      setMessage("올바른 서버 번호를 입력해 주세요.");
      return;
    }

    setLoading(true);
    setMessage("성당 데이터를 불러오는 중입니다.");

    try {
      const response = await fetch(
        `/api/sanctuaries?server=${encodeURIComponent(server.trim())}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "데이터를 가져오지 못했습니다.");
      }

      setCities(data.cities || []);
      setScannedAt(data.scannedAt || null);
      setMessage(`성당 ${data.count ?? data.cities?.length ?? 0}개를 불러왔습니다.`);
    } catch (error) {
      setCities([]);
      setMessage(
        error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다."
      );
    } finally {
      setLoading(false);
    }
  }

  const sortedCities = [...cities].sort((a, b) => {
    if (originX !== "" && originY !== "") {
      const x = Number(originX);
      const y = Number(originY);
      const da = Math.hypot(a.x - x, a.y - y);
      const db = Math.hypot(b.x - x, b.y - y);
      return da - db;
    }
    return (b.power || 0) - (a.power || 0);
  });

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
        <h2>성당 탐색</h2>
        <p>서버별 성당 위치와 정보를 확인하세요.</p>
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

        <label>미접속 기간</label>
        <select
          value={inactiveDays}
          onChange={(e) => setInactiveDays(e.target.value)}
        >
          <option value="3">3일 이상</option>
          <option value="7">7일 이상</option>
          <option value="14">14일 이상</option>
          <option value="30">30일 이상</option>
        </select>

        <p className="hint">
          미접속 기간 필터는 연맹 접속 기록 연결 후 적용됩니다.
        </p>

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
          {loading ? "검색 중..." : "성당 검색"}
        </button>

        {message && <p className="message">{message}</p>}
      </section>

      <section className="panel">
        <h2>검색 결과 ({sortedCities.length}개)</h2>

        {scannedAt && (
          <p className="hint">
            지도 스캔: {new Date(scannedAt * 1000).toLocaleString("ko-KR")}
          </p>
        )}

        {sortedCities.length === 0 ? (
          <p className="empty">검색된 성당이 없습니다.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th>닉네임</th>
                  <th>좌표</th>
                  <th>레벨</th>
                  <th>전투력</th>
                  <th>연맹</th>
                </tr>
              </thead>
              <tbody>
                {sortedCities.map((city, index) => (
                  <tr key={city.player_id ?? `${city.name}-${index}`}>
                    <td>{city.name || "이름 없음"}</td>
                    <td>{city.x}, {city.y}</td>
                    <td>{city.level ?? "-"}</td>
                    <td>{(city.power ?? 0).toLocaleString("ko-KR")}</td>
                    <td>{city.alliance_tag || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
