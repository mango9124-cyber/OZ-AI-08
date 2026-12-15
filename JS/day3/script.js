const API_URL = "https://api4.binance.com/api/v3/ticker/24hr";
const STORAGE_KEY = "favorite_coins";
const REFRESH_INTERVAL_MS = 1000;

// 1. HTML(DOM) 요소 연결
const dom = {
  statusMessage: document.getElementById("status-message"),
  tabAll: document.getElementById("tab-all"),
  tabFavorites: document.getElementById("tab-favorites"),
  searchInput: document.getElementById("search-input"),
  coinTableBody: document.getElementById("coin-table-body"),
};

// 2. 애플리케이션 상태 관리
const state = {
  tickers: [], // API에서 받아온 USDT 항목 전체 목록
  activeTab: "all", // "all" | "favorites"
  searchKeyword: "", // 검색어
  favorites: loadFavorites(), // LocalStorage에 저장된 관심 종목 심볼 목록 (예: ["BTCUSDT"])
  isFetching: false, // 이전 요청이 끝나기 전 중복 요청 방지 플래그
  hasLoadedOnce: false, // 최초 데이터 수신 여부
};

function loadFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("관심항목 불러오기 실패:", error);
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.favorites));
  } catch (error) {
    console.error("관심항목 저장 실패:", error);
  }
}

function toggleFavorite(symbol) {
  const exists = state.favorites.includes(symbol);
  if (exists) {
    state.favorites = state.favorites.filter((item) => item !== symbol);
  } else {
    state.favorites.push(symbol);
  }
  saveFavorites();
  render();
}

// 3. Binance API에서 매초 데이터를 가져와 USDT 항목만 필터링
async function fetchTickers() {
  if (state.isFetching) return;
  state.isFetching = true;

  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`HTTP 오류: ${response.status}`);
    }

    const data = await response.json();

    // symbol이 "USDT"로 끝나는 항목만 남기고, 거래량(quoteVolume) 내림차순으로 정렬
    const usdtTickers = data
      .filter((item) => typeof item.symbol === "string" && item.symbol.endsWith("USDT"))
      .sort((a, b) => Number(b.quoteVolume) - Number(a.quoteVolume));

    state.tickers = usdtTickers;
    state.hasLoadedOnce = true;
    render();
  } catch (error) {
    console.error("시세 조회 실패:", error);
    if (!state.hasLoadedOnce) {
      dom.statusMessage.textContent = "데이터를 불러오지 못했습니다. 네트워크나 API 상태를 확인해 주세요.";
    } else {
      dom.statusMessage.textContent = "일부 갱신에 실패했습니다. 다음 주기에 다시 시도합니다...";
    }
  } finally {
    state.isFetching = false;
  }
}

// 4. 현재 탭 + 검색어 조건에 맞게 화면에 보여줄 목록 계산
function getVisibleTickers() {
  const keyword = state.searchKeyword.trim().toLowerCase();

  return state.tickers.filter((item) => {
    const matchesTab =
      state.activeTab === "all" || state.favorites.includes(item.symbol);
    if (!matchesTab) return false;

    if (!keyword) return true;

    // 예: "BTCUSDT"에서 "BTC"를 떼어낸 심볼명과 전체 심볼명 모두 검색 지원
    const baseAsset = item.symbol.replace(/USDT$/, "").toLowerCase();
    const fullSymbol = item.symbol.toLowerCase();
    return baseAsset.includes(keyword) || fullSymbol.includes(keyword);
  });
}

// 숫자 포맷 헬퍼
function formatPrice(priceStr) {
  const num = Number(priceStr);
  if (!Number.isFinite(num)) return priceStr;
  if (num >= 1) {
    return num.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });
  }
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 6,
  });
}

function formatChangePercent(pctStr) {
  const num = Number(pctStr);
  if (!Number.isFinite(num)) return pctStr;
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(2)}%`;
}

// 5. 상태에 따라 탭 모양, 안내 문구, 테이블 행(DOM) 렌더링
function renderTabs() {
  const isAll = state.activeTab === "all";
  dom.tabAll.classList.toggle("active", isAll);
  dom.tabFavorites.classList.toggle("active", !isAll);
}

function renderTable(visibleTickers) {
  dom.coinTableBody.innerHTML = "";

  if (visibleTickers.length === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 4;
    emptyCell.textContent =
      state.activeTab === "favorites"
        ? "즐겨찾기에 추가된 코인이 없습니다."
        : "검색 조건에 맞는 코인이 없습니다.";
    emptyRow.appendChild(emptyCell);
    dom.coinTableBody.appendChild(emptyRow);
    return;
  }

  const fragment = document.createDocumentFragment();

  visibleTickers.forEach((ticker) => {
    const tr = document.createElement("tr");

    // 1) 관심(즐겨찾기) 버튼 칸
    const favTd = document.createElement("td");
    const favBtn = document.createElement("button");
    const isFav = state.favorites.includes(ticker.symbol);
    favBtn.type = "button";
    favBtn.className = isFav ? "fav-btn active" : "fav-btn";
    favBtn.textContent = isFav ? "★" : "☆";
    favBtn.setAttribute("aria-label", `${ticker.symbol} 즐겨찾기`);
    favBtn.addEventListener("click", () => toggleFavorite(ticker.symbol));
    favTd.appendChild(favBtn);

    // 2) 코인명 칸 (예: BTC / USDT)
    const nameTd = document.createElement("td");
    const baseAsset = ticker.symbol.replace(/USDT$/, "");
    nameTd.textContent = `${baseAsset}/USDT`;

    // 3) 현재가 칸
    const priceTd = document.createElement("td");
    priceTd.textContent = formatPrice(ticker.lastPrice);

    // 4) 24시간 변동률 칸
    const changeTd = document.createElement("td");
    const changeNum = Number(ticker.priceChangePercent);
    changeTd.textContent = formatChangePercent(ticker.priceChangePercent);
    if (changeNum > 0) {
      changeTd.className = "up";
    } else if (changeNum < 0) {
      changeTd.className = "down";
    }

    tr.append(favTd, nameTd, priceTd, changeTd);
    fragment.appendChild(tr);
  });

  dom.coinTableBody.appendChild(fragment);
}

function render() {
  renderTabs();
  const visibleTickers = getVisibleTickers();
  renderTable(visibleTickers);

  if (state.hasLoadedOnce) {
    const tabLabel = state.activeTab === "all" ? "전체보기" : "즐겨찾기";
    dom.statusMessage.textContent = `[${tabLabel}] 표시 중: ${visibleTickers.length}개 항목 (1초마다 갱신)`;
  }
}

// 6. 이벤트 리스너 등록 및 1초 주기 실행 시작
function bindEvents() {
  dom.tabAll.addEventListener("click", () => {
    state.activeTab = "all";
    render();
  });

  dom.tabFavorites.addEventListener("click", () => {
    state.activeTab = "favorites";
    render();
  });

  dom.searchInput.addEventListener("input", (event) => {
    state.searchKeyword = event.target.value;
    render();
  });
}

function init() {
  bindEvents();
  fetchTickers(); // 페이지 열자마자 첫 데이터 즉시 조회
  setInterval(fetchTickers, REFRESH_INTERVAL_MS); // 이후 매초마다 조회
}

init();