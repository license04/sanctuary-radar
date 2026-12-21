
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

type Status =
  | "전투력 상승 확인"
  | "전투력 상승 없음"
  | "관찰 기록 부족";

type Tab = "전체" | Status;

function getActivityStatus(city: City, days: number): Status {
  if (city.activity_detected) return "전투력 상승 확인";

  if (!city.first_seen || !city.last_seen) {
    return "관찰 기록 부족";
  }

  const first = new Date(city.first_seen).getTime();
  const last = new Date(city.last_seen).getTime();

  if (!Number.isFinite(first) || !Number.isFinite(last)) {
    return "관찰 기록 부족";
  }

  const observedHours = (last - first) / (1000 * 60 * 60);

  return observedHours < days * 24
    ? "관찰 기록 부족"
    : "전투력 상승 없음";
}

export default function Home() {
  const [server, setServer] = useState("271");
  const [inactiveDays, setInactiveDays] = useState("7");
  const [originX, setOriginX] = useState("");
  const [originY, setOriginY] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [noAllianceOnly, setNoAllianceOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<Tab>("전체");
  const [showLevel, setShowLevel] = useState(false);
  const [showPower, setShowPower] = useState(false);
  const [copiedCoordinate, setCopiedCoordinate] = useState("");

  const days = Number(inactiveDays);

  async function copyCoordinate(
    axis: "X" | "Y",
    value: number,
    playerId: string
  ) {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedCoordinate(`${playerId}-${axis}`);
      window.setTimeout(() => setCopiedCoordinate(""), 1500);
    } catch {
      setMessage(
        "좌표 복사에 실패했습니다. 브라우저의 클립보드 권한을 확인해 주세요."
      );
    }
  }

  async function handleSearch() {
    if (!server.trim() || !/^\d{1,5}$/.test(server.trim())) {
      setMessage("올바른 서버 번호를 입력해 주세요.");
      return;
    }

    setLoading(true);
    setMessage("성당 기록을 불러오는 중입니다.");

    try {
      const response = await fetch(
        `/api/activity?server=${encodeURIComponent(server.trim())}&days=${days}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "기록을 가져오지 못했습니다.");
      }

      setCities(data.data || []);
      setPage(0);
      setActiveTab("전체");
      setMessage(
        `성당 기록 ${data.count.toLocaleString("ko-KR")}개를 불러왔습니다.`
      );
    } catch (error) {
      setCities([]);
      setPage(0);
      setActiveTab("전체");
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

  const increasedCount = filteredCities.filter(
    (city) => getActivityStatus(city, days) === "전투력 상승 확인"
  ).length;

  const noIncreaseCount = filteredCities.filter(
    (city) => getActivityStatus(city, days) === "전투력 상승 없음"
  ).length;

  const insufficientCount = filteredCities.filter(
    (city) => getActivityStatus(city, days) === "관찰 기록 부족"
  ).length;

  const tabCities = filteredCities.filter((city) => {
    return (
      activeTab === "전체" ||
      getActivityStatus(city, days) === activeTab
    );
  });

  const sortedCities = [...tabCities].sort((a, b) => {
    if (originX !== "" && originY !== "") {
      const x = Number(originX);
      const y = Number(originY);

      const da = Math.hypot(a.x - x, a.y - y);
      const db = Math.hypot(b.x - x, b.y - y);

      return da - db;
    }

    return (Number(b.power) || 0) - (Number(a.power) || 0);
  });

  const pageCount = Math.ceil(sortedCities.length / pageSize);

  const pageCities = sortedCities.slice(
    page * pageSize,
    (page + 1) * pageSize
  );

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "14px",
    padding: "16px",
    minWidth: 0,
  } as const;

  const inputStyle = {
    width: "100%",
    padding: "12px",
    borderRadius: "9px",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#1e293b",
    marginTop: "6px",
    boxSizing: "border-box" as const,
  };

  const buttonStyle = {
    padding: "12px 18px",
    border: "none",
    borderRadius: "9px",
    background: "#3978c6",
    color: "white",
    fontWeight: 700,
    cursor: "pointer",
  } as const;

  const thStyle = {
    padding: "12px 10px",
    textAlign: "left" as const,
    background: "#f1f5f9",
    color: "#334155",
    whiteSpace: "nowrap" as const,
    fontSize: "13px",
  };

  const tdStyle = {
    padding: "12px 10px",
    borderBottom: "1px solid #e2e8f0",
    whiteSpace: "nowrap" as const,
    fontSize: "13px",
  };

  const tabs: { label: Tab; count: number }[] = [
    { label: "전체", count: filteredCities.length },
    { label: "전투력 상승 확인", count: increasedCount },
    { label: "전투력 상승 없음", count: noIncreaseCount },
    { label: "관찰 기록 부족", count: insufficientCount },
  ];

  return (
    <main
      style={{
        maxWidth: "1100px",
        margin: "0 auto",
        padding: "20px 14px 40px",
        color: "#1e293b",
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          padding: "12px 0 24px",
        }}
      >
        <div style={{ fontSize: "36px" }}>🏰</div>
        <div>
          <h1 style={{ margin: 0, fontSize: "25px" }}>성당 레이더</h1>
          <p
            style={{
              margin: "4px 0 0",
              color: "#64748b",
              fontSize: "11px",
              letterSpacing: "2px",
            }}
          >
            SANCTUARY RADAR
          </p>
        </div>
      </header>

      <section style={{ marginBottom: "20px" }}>
        <h2 style={{ margin: "0 0 6px", fontSize: "21px" }}>
          성당 활동 탐색
        </h2>
        <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
          성당의 전투력 변화와 관찰 기록을 비교합니다.
        </p>
      </section>

      <section style={{ ...cardStyle, marginBottom: "18px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "17px" }}>
          검색 조건
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "14px",
          }}
        >
          <label style={{ fontSize: "13px", color: "#334155" }}>
            서버 번호
            <input
              style={inputStyle}
              value={server}
              onChange={(e) => setServer(e.target.value)}
              placeholder="예: 271"
              inputMode="numeric"
            />
          </label>

          <label style={{ fontSize: "13px", color: "#334155" }}>
            비교 기간
            <select
              style={inputStyle}
              value={inactiveDays}
              onChange={(e) => setInactiveDays(e.target.value)}
            >
              <option value="3">최근 3일</option>
              <option value="7">최근 7일</option>
              <option value="14">최근 14일</option>
              <option value="30">최근 30일</option>
            </select>
          </label>
        </div>

        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginTop: "16px",
            fontSize: "14px",
          }}
        >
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

        <div style={{ marginTop: "18px" }}>
          <h3 style={{ margin: "0 0 10px", fontSize: "14px" }}>
            기준 좌표 (선택)
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
            }}
          >
            <input
              style={{ ...inputStyle, marginTop: 0 }}
              value={originX}
              onChange={(e) => setOriginX(e.target.value)}
              placeholder="X 좌표"
              inputMode="numeric"
            />
            <input
              style={{ ...inputStyle, marginTop: 0 }}
              value={originY}
              onChange={(e) => setOriginY(e.target.value)}
              placeholder="Y 좌표"
              inputMode="numeric"
            />
          </div>

          <p
            style={{
              margin: "7px 0 0",
              color: "#64748b",
              fontSize: "12px",
            }}
          >
            좌표를 입력하면 가까운 성당부터 표시합니다.
          </p>
        </div>

        <button
          style={{ ...buttonStyle, width: "100%", marginTop: "18px" }}
          onClick={handleSearch}
          disabled={loading}
        >
          {loading ? "검색 중..." : "성당 기록 검색"}
        </button>

        {message && (
          <p
            style={{
              margin: "12px 0 0",
              color: "#2563eb",
              fontSize: "13px",
            }}
          >
            {message}
          </p>
        )}
      </section>

      <section style={{ ...cardStyle, marginBottom: "18px" }}>
        <h2 style={{ margin: "0 0 14px", fontSize: "17px" }}>
          검색 결과 요약
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "10px",
          }}
        >
          <div style={{ ...cardStyle, background: "#f1f5f9" }}>
            <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>
              전체 검색 결과
            </p>
            <strong style={{ display: "block", marginTop: "8px", fontSize: "25px" }}>
              {filteredCities.length.toLocaleString("ko-KR")}
            </strong>
          </div>

          <div style={{ ...cardStyle, borderColor: "#86efac" }}>
            <p style={{ margin: 0, color: "#15803d", fontSize: "12px" }}>
              전투력 상승 확인
            </p>
            <strong style={{ display: "block", marginTop: "8px", fontSize: "25px" }}>
              {increasedCount.toLocaleString("ko-KR")}
            </strong>
          </div>

          <div style={{ ...cardStyle, borderColor: "#fcd34d" }}>
            <p style={{ margin: 0, color: "#a16207", fontSize: "12px" }}>
              전투력 상승 없음
            </p>
            <strong style={{ display: "block", marginTop: "8px", fontSize: "25px" }}>
              {noIncreaseCount.toLocaleString("ko-KR")}
            </strong>
          </div>

          <div style={{ ...cardStyle, borderColor: "#cbd5e1" }}>
            <p style={{ margin: 0, color: "#475569", fontSize: "12px" }}>
              관찰 기록 부족
            </p>
            <strong style={{ display: "block", marginTop: "8px", fontSize: "25px" }}>
              {insufficientCount.toLocaleString("ko-KR")}
            </strong>
          </div>
        </div>

        <p
          style={{
            margin: "14px 0 0",
            padding: "11px",
            borderRadius: "8px",
            background: "#f8fafc",
            color: "#64748b",
            fontSize: "12px",
            lineHeight: 1.7,
          }}
        >
          전투력 상승은 활동 흔적을 보여주는 단서입니다.
          전투력 상승이 없더라도 미접속을 확정할 수는 없습니다.
          선택한 검색 기간만큼 관찰되지 않은 성당은 관찰 기록 부족으로 분류합니다.
        </p>
      </section>

      <section style={{ ...cardStyle, marginBottom: "18px" }}>
        <h2 style={{ margin: "0 0 14px", fontSize: "17px" }}>
          성당 목록
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "8px",
            marginBottom: "16px",
          }}
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.label;

            return (
              <button
                key={tab.label}
                onClick={() => {
                  setActiveTab(tab.label);
                  setPage(0);
                }}
                style={{
                  padding: "12px 8px",
                  borderRadius: "9px",
                  border: selected
                    ? "1px solid #3b82f6"
                    : "1px solid #cbd5e1",
                  background: selected ? "#dbeafe" : "#f8fafc",
                  color: selected ? "#1d4ed8" : "#475569",
                  fontSize: "12px",
                  fontWeight: selected ? 700 : 500,
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <span style={{ display: "block" }}>{tab.label}</span>
                <strong style={{ display: "block", marginTop: "5px", fontSize: "17px" }}>
                  {tab.count.toLocaleString("ko-KR")}
                </strong>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "14px",
            padding: "12px",
            borderRadius: "9px",
            background: "#f8fafc",
            marginBottom: "14px",
          }}
        >
          <span style={{ width: "100%", color: "#64748b", fontSize: "12px" }}>
            추가 표시 항목
          </span>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "7px",
              fontSize: "13px",
            }}
          >
            <input
              type="checkbox"
              checked={showLevel}
              onChange={(e) => setShowLevel(e.target.checked)}
            />
            레벨 표시
          </label>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "7px",
              fontSize: "13px",
            }}
          >
            <input
              type="checkbox"
              checked={showPower}
              onChange={(e) => setShowPower(e.target.checked)}
            />
            현재 전투력 표시
          </label>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "12px",
          }}
        >
          <p
            style={{
              margin: 0,
              color: "#64748b",
              fontSize: "12px",
            }}
          >
            {activeTab} · {sortedCities.length.toLocaleString("ko-KR")}개
          </p>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "#334155",
              fontSize: "13px",
            }}
          >
            페이지당 표시
            <select
              style={{
                padding: "8px 10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#1e293b",
              }}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
            >
              <option value={10}>10개</option>
              <option value={30}>30개</option>
              <option value={50}>50개</option>
              <option value={100}>100개</option>
            </select>
          </label>
        </div>

        {sortedCities.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: "14px" }}>
            해당 상태의 성당이 없습니다.
          </p>
        ) : (
          <>
            <p
              style={{
                margin: "0 0 12px",
                color: "#64748b",
                fontSize: "12px",
              }}
            >
              {page + 1} / {Math.max(pageCount, 1)} 페이지 · 페이지당 {pageSize}개
            </p>

            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  minWidth: "600px",
                }}
              >
                <thead>
                  <tr>
                    <th style={thStyle}>닉네임</th>
                    <th style={thStyle}>X 좌표</th>
                    <th style={thStyle}>Y 좌표</th>
                    {showLevel && <th style={thStyle}>레벨</th>}
                    {showPower && <th style={thStyle}>현재 전투력</th>}
                    <th style={thStyle}>전투력 변화</th>
                    <th style={thStyle}>연맹</th>
                    <th style={thStyle}>판정</th>
                  </tr>
                </thead>

                <tbody>
                  {pageCities.map((city) => {
                    const difference =
                      (Number(city.power) || 0) -
                      (Number(city.previous_power) || 0);

                    const status = getActivityStatus(city, days);

                    return (
                      <tr key={city.player_id}>
                        <td style={tdStyle}>
                          {city.name || "이름 없음"}
                        </td>

                        <td style={tdStyle}>
                          <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                            <span>{city.x}</span>
                            <button
                              type="button"
                              onClick={() =>
                                copyCoordinate("X", city.x, city.player_id)
                              }
                              style={{
                                padding: "4px 7px",
                                border: "1px solid #cbd5e1",
                                borderRadius: "6px",
                                background: "#f1f5f9",
                                color: "#334155",
                                fontSize: "11px",
                                cursor: "pointer",
                              }}
                            >
                              {copiedCoordinate === `${city.player_id}-X`
                                ? "복사됨"
                                : "복사"}
                            </button>
                          </div>
                        </td>

                        <td style={tdStyle}>
                          <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                            <span>{city.y}</span>
                            <button
                              type="button"
                              onClick={() =>
                                copyCoordinate("Y", city.y, city.player_id)
                              }
                              style={{
                                padding: "4px 7px",
                                border: "1px solid #cbd5e1",
                                borderRadius: "6px",
                                background: "#f1f5f9",
                                color: "#334155",
                                fontSize: "11px",
                                cursor: "pointer",
                              }}
                            >
                              {copiedCoordinate === `${city.player_id}-Y`
                                ? "복사됨"
                                : "복사"}
                            </button>
                          </div>
                        </td>

                        {showLevel && (
                          <td style={tdStyle}>
                            {city.level ?? "-"}
                          </td>
                        )}

                        {showPower && (
                          <td style={tdStyle}>
                            {(Number(city.power) || 0).toLocaleString("ko-KR")}
                          </td>
                        )}

                        <td
                          style={{
                            ...tdStyle,
                            color: difference > 0 ? "#15803d" : "#334155",
                          }}
                        >
                          {difference > 0 ? "+" : ""}
                          {difference.toLocaleString("ko-KR")}
                        </td>

                        <td style={tdStyle}>
                          {city.alliance_tag || "무연맹"}
                        </td>

                        <td
                          style={{
                            ...tdStyle,
                            color:
                              status === "전투력 상승 확인"
                                ? "#15803d"
                                : status === "전투력 상승 없음"
                                  ? "#a16207"
                                  : "#475569",
                            fontWeight: 700,
                          }}
                        >
                          {status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "14px",
                marginTop: "18px",
              }}
            >
              <button
                style={buttonStyle}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                이전
              </button>

              <span style={{ color: "#64748b", fontSize: "13px" }}>
                {page + 1} / {Math.max(pageCount, 1)}
              </span>

              <button
                style={buttonStyle}
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                disabled={page >= pageCount - 1}
              >
                다음
              </button>
            </div>
          </>
        )}
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: "0 0 14px", fontSize: "17px" }}>
          성당 내부 창고 자원
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "8px",
            textAlign: "center",
          }}
        >
          <div style={{ background: "#f1f5f9", padding: "12px 4px", borderRadius: "9px" }}>
            🪵 목재
            <strong style={{ display: "block", marginTop: "6px", fontSize: "12px" }}>
              확인 대기
            </strong>
          </div>

          <div style={{ background: "#f1f5f9", padding: "12px 4px", borderRadius: "9px" }}>
            🌿 약재
            <strong style={{ display: "block", marginTop: "6px", fontSize: "12px" }}>
              확인 대기
            </strong>
          </div>

          <div style={{ background: "#f1f5f9", padding: "12px 4px", borderRadius: "9px" }}>
            🍖 식량
            <strong style={{ display: "block", marginTop: "6px", fontSize: "12px" }}>
              확인 대기
            </strong>
          </div>
        </div>

        <p
          style={{
            margin: "12px 0 0",
            color: "#64748b",
            fontSize: "12px",
          }}
        >
          내부 창고 자원량은 API 제공 여부를 확인해야 합니다.
        </p>
      </section>

      <footer
        style={{
          padding: "24px 0 8px",
          textAlign: "center",
          color: "#94a3b8",
          fontSize: "11px",
        }}
      >
        SANCTUARY RADAR · Independent Project
      </footer>
    </main>
  );
}
