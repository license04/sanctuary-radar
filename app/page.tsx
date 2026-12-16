
"use client";

import { useState } from "react";

export default function Home() {
  const [server, setServer] = useState("");
  const [inactiveDays, setInactiveDays] = useState("7");
  const [originX, setOriginX] = useState("");
  const [originY, setOriginY] = useState("");
  const [message, setMessage] = useState("");

  function handleSearch() {
    if (!server.trim()) {
      setMessage("서버 번호를 입력해 주세요.");
      return;
    }

    setMessage(
      "검색 조건이 저장되었습니다. 공식 API 연결 후 성당 데이터를 불러올 수 있습니다."
    );
  }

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
        <h2>미접속 성당 탐색</h2>
        <p>
          서버별 성당 정보를 확인하고 원하는 조건으로 탐색하세요.
        </p>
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

        <button onClick={handleSearch}>성당 검색</button>

        {message && <p className="message">{message}</p>}
      </section>

      <section className="panel">
        <h2>검색 결과</h2>
        <p className="empty">
          아직 불러온 성당 데이터가 없습니다.
        </p>
        <p className="hint">
          공식 API 연결 후 닉네임, 좌표, 연맹, 레벨,
          전투력 및 마지막 접속 정보를 표시합니다.
        </p>
      </section>

      <section className="panel">
        <h2>성당 내부 창고 자원</h2>
        <div className="resources">
          <div>🪵 목재 <strong>확인 대기</strong></div>
          <div>🌿 약재 <strong>확인 대기</strong></div>
          <div>🍖 식량 <strong>확인 대기</strong></div>
        </div>
        <p className="hint">
          실제 창고 자원량 제공 여부는 API 확인이 필요합니다.
        </p>
      </section>

      <footer>
        SANCTUARY RADAR · Independent Project
      </footer>
    </main>
  );
}
