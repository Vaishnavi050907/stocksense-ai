const companies = {
  TATAMOTORS: {
    name: "Tata Motors", symbol: "TATAMOTORS", monogram: "T", price: 945.60, change: 1.24,
    metrics: [["P/E ratio", "12.8×"], ["Market cap", "₹3.5L Cr"], ["52W range", "607–1,179"], ["Dividend yield", "0.7%"]],
    score: 72, quality: 74, financial: 68, risk: 55,
    summaries: ["Established brand; watch margins", "Debt and cash flow need context", "Cyclical demand can move quickly"],
    seed: 8
  },
  RELIANCE: {
    name: "Reliance Industries", symbol: "RELIANCE", monogram: "R", price: 1_462.30, change: 0.62,
    metrics: [["P/E ratio", "24.1×"], ["Market cap", "₹19.8L Cr"], ["52W range", "1,201–1,608"], ["Dividend yield", "0.4%"]],
    score: 76, quality: 81, financial: 75, risk: 63,
    summaries: ["Diversified businesses; varied drivers", "Capital spending needs monitoring", "Multiple sectors bring mixed risks"],
    seed: 18
  },
  INFOSYS: {
    name: "Infosys", symbol: "INFY", monogram: "I", price: 1_548.75, change: -0.31,
    metrics: [["P/E ratio", "23.6×"], ["Market cap", "₹6.4L Cr"], ["52W range", "1,358–2,006"], ["Dividend yield", "2.5%"]],
    score: 79, quality: 83, financial: 86, risk: 61,
    summaries: ["Global client base; monitor demand", "Cash position supports resilience", "IT spending cycles affect growth"],
    seed: 27
  },
  HDFCBANK: {
    name: "HDFC Bank", symbol: "HDFCBANK", monogram: "H", price: 1_726.40, change: 0.48,
    metrics: [["P/E ratio", "19.4×"], ["Market cap", "₹13.2L Cr"], ["52W range", "1,363–1,880"], ["Dividend yield", "1.1%"]],
    score: 77, quality: 82, financial: 78, risk: 67,
    summaries: ["Large customer base; assess execution", "Track deposit growth and asset quality", "Rate changes can affect lending margins"],
    seed: 38
  }
};

const translations = {
  en: {
    workspace: "YOUR WORKSPACE", overview: "Overview", research: "Stock research", portfolio: "Portfolio lab", news: "News & filings",
    watchlist: "YOUR WATCHLIST", safetyNote: "Research to learn. Not a recommendation to buy or sell.", beginner: "Beginner mode",
    demoMode: "DEMO MODE", dailyBrief: "YOUR MARKET BRIEF", goodMorning: "Good morning, investor",
    welcomeCopy: "A little context goes a long way. Here’s your research, minus the noise.", marketPulse: "MARKET PULSE",
    sampleData: "Illustrative sample · not live", stockSpotlight: "STOCK SPOTLIGHT", today: "today", demoQuote: "DEMO QUOTE · NOT LIVE",
    priceHistory: "Illustrative price history", demoDisclaimer: "Demo figures for interface preview only. Check NSE and company filings for current, verified information.",
    researchSnapshot: "RESEARCH SNAPSHOT", manyAngles: "More than one angle.", snapshotIntro: "A balanced starting point—not a buy or sell signal.",
    fundamentalHealth: "Fundamental health", needsAttention: "Needs attention", looksSteady: "Looks steady", businessQuality: "Business quality",
    financialStrength: "Financial strength", marketRisks: "Market & risks", scoresNote: "Scores are illustrative demo data, not predictions. No AI claim is verified in this preview.",
    portfolioLab: "PORTFOLIO LAB", whatIf: "What if markets wobble?", learningTool: "LEARNING TOOL",
    portfolioCopy: "Explore how a hypothetical portfolio might react to a market dip. No real money involved.",
    hypotheticalAmount: "Hypothetical portfolio", marketDrop: "Market dip scenario", hypotheticalImpact: "Illustrative portfolio impact",
    notPrediction: "A simple scenario, not a prediction",
    scenarioNote: "Assumes your portfolio moves exactly with the selected market dip. Real outcomes vary.",
    verifiedReading: "READ BEYOND THE HEADLINE", newsAndFilings: "News & filings", viewAll: "View all",
    officialSource: "OFFICIAL SOURCE", nseFiling: "Company announcements & filings", rbiUpdates: "Monetary policy & RBI updates",
    sourceCheck: "SOURCE CHECK", socialPosts: "Social posts and unverified claims", verifyBeforeTrust: "Verify against a primary source",
    newsDisclaimer: "Source directory preview · no articles or live feeds connected.", footerTag: "Research, not rumours.",
    footerDisclaimer: "For learning only · Not investment advice · Verify independently"
  },
  hi: {
    workspace: "आपका कार्यक्षेत्र", overview: "अवलोकन", research: "शेयर शोध", portfolio: "पोर्टफ़ोलियो लैब", news: "समाचार और फ़ाइलिंग",
    watchlist: "आपकी वॉचलिस्ट", safetyNote: "सीखने के लिए शोध। खरीदने या बेचने की सलाह नहीं।", beginner: "शुरुआती मोड",
    demoMode: "डेमो मोड", dailyBrief: "आपकी बाज़ार जानकारी", goodMorning: "सुप्रभात, निवेशक",
    welcomeCopy: "सही संदर्भ मदद करता है। बिना अफ़वाहों के, आपका शोध यहाँ है।", marketPulse: "बाज़ार की झलक",
    sampleData: "उदाहरण डेटा · लाइव नहीं", stockSpotlight: "शेयर पर एक नज़र", today: "आज", demoQuote: "डेमो भाव · लाइव नहीं",
    priceHistory: "उदाहरण मूल्य इतिहास", demoDisclaimer: "केवल इंटरफ़ेस डेमो के लिए। सही जानकारी हेतु NSE और कंपनी की फ़ाइलिंग देखें।",
    researchSnapshot: "शोध सारांश", manyAngles: "हर पहलू पर नज़र।", snapshotIntro: "संतुलित शुरुआत—खरीदने या बेचने का संकेत नहीं।",
    fundamentalHealth: "बुनियादी स्थिति", needsAttention: "ध्यान देने योग्य", looksSteady: "स्थिर दिखता है", businessQuality: "व्यवसाय की गुणवत्ता",
    financialStrength: "वित्तीय मजबूती", marketRisks: "बाज़ार और जोखिम", scoresNote: "स्कोर केवल उदाहरण हैं, भविष्यवाणी नहीं। इस डेमो में AI दावों की पुष्टि नहीं हुई है।",
    portfolioLab: "पोर्टफ़ोलियो लैब", whatIf: "बाज़ार गिरे तो क्या?", learningTool: "सीखने का साधन",
    portfolioCopy: "देखें कि काल्पनिक पोर्टफ़ोलियो बाज़ार की गिरावट पर कैसा बदल सकता है। असली पैसे शामिल नहीं हैं।",
    hypotheticalAmount: "काल्पनिक पोर्टफ़ोलियो", marketDrop: "बाज़ार गिरावट परिदृश्य", hypotheticalImpact: "पोर्टफ़ोलियो पर उदाहरण प्रभाव",
    notPrediction: "एक सरल परिदृश्य, भविष्यवाणी नहीं",
    scenarioNote: "मानता है कि आपका पोर्टफ़ोलियो बाज़ार जितना ही बदलेगा। वास्तविक नतीजे अलग हो सकते हैं।",
    verifiedReading: "हेडलाइन से आगे पढ़ें", newsAndFilings: "समाचार और फ़ाइलिंग", viewAll: "सभी देखें",
    officialSource: "आधिकारिक स्रोत", nseFiling: "कंपनी घोषणाएँ और फ़ाइलिंग", rbiUpdates: "मौद्रिक नीति और RBI अपडेट",
    sourceCheck: "स्रोत जाँचें", socialPosts: "सोशल पोस्ट और अपुष्ट दावे", verifyBeforeTrust: "प्राथमिक स्रोत से पुष्टि करें",
    newsDisclaimer: "स्रोत निर्देशिका का पूर्वावलोकन · कोई लेख या लाइव फ़ीड जुड़ी नहीं है।", footerTag: "शोध, अफ़वाहें नहीं।",
    footerDisclaimer: "केवल सीखने के लिए · निवेश सलाह नहीं · स्वयं जाँचें"
  }
};

const watchlistSymbols = ["TATAMOTORS", "RELIANCE", "INFOSYS"];
let selectedSymbol = "TATAMOTORS";
let activeRange = "1D";
let language = "en";

const formatINR = (number) => `₹${Math.round(number).toLocaleString("en-IN")}`;
const getCompany = () => companies[selectedSymbol];

function renderChart(company) {
  const width = 660;
  const height = 137;
  const values = Array.from({ length: 42 }, (_, index) => {
    const trend = Math.sin((index + company.seed) * 0.42) * 7
      + Math.cos((index + company.seed) * 0.2) * 5
      + (index - 20) * (company.change >= 0 ? 0.23 : -0.23);
    const rangeScale = { "1D": 1, "1W": 1.55, "1M": 2.1, "1Y": 2.8 }[activeRange];
    return 73 - trend * rangeScale - Math.sin(index * 0.83 + company.seed) * 2;
  });
  const points = values.map((value, index) => `${(index / (values.length - 1)) * width},${value.toFixed(2)}`).join(" ");
  const last = values[values.length - 1];
  const first = values[0];
  const stroke = last < first ? "#ca8874" : "#79a875";
  const fill = last < first ? "#ca8874" : "#79a875";
  const ticks = [31, 64, 97, 130].map((y) => `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="#eff1ed" stroke-dasharray="3 5"/>`).join("");
  document.getElementById("chart-wrap").innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Illustrative ${company.name} price history">
      <defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${fill}" stop-opacity=".16"/><stop offset="100%" stop-color="${fill}" stop-opacity="0"/></linearGradient></defs>
      ${ticks}
      <polygon points="0,${height} ${points} ${width},${height}" fill="url(#chart-fill)"/>
      <polyline points="${points}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${width}" cy="${last.toFixed(2)}" r="3.2" fill="${stroke}" stroke="#fff" stroke-width="2"/>
      <text x="0" y="136" fill="#a2aaa3" font-size="8">09:30</text><text x="310" y="136" fill="#a2aaa3" font-size="8" text-anchor="middle">${activeRange === "1D" ? "12:00" : activeRange === "1W" ? "WED" : activeRange === "1M" ? "15 JUN" : "JAN"}</text><text x="${width}" y="136" fill="#a2aaa3" font-size="8" text-anchor="end">${activeRange === "1D" ? "15:30" : activeRange === "1W" ? "TODAY" : activeRange === "1M" ? "TODAY" : "TODAY"}</text>
    </svg>`;
}

function renderCompany() {
  const company = getCompany();
  document.getElementById("company-name").textContent = company.name;
  document.getElementById("company-meta").textContent = `${company.symbol} · NSE`;
  document.getElementById("company-monogram").textContent = company.monogram;
  document.getElementById("stock-price").textContent = `₹ ${company.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const change = document.getElementById("price-change");
  change.className = `price-change ${company.change >= 0 ? "positive" : "negative"}`;
  change.innerHTML = `${company.change >= 0 ? "+" : "−"}${Math.abs(company.change).toFixed(2)}% <span data-i18n="today">${translations[language].today}</span>`;
  const saved = watchlistSymbols.includes(selectedSymbol);
  document.getElementById("stock-star").textContent = saved ? "★" : "☆";
  document.getElementById("stock-star").classList.toggle("saved", saved);
  document.getElementById("stock-star").setAttribute("aria-label", saved ? "Remove from watchlist" : "Add to watchlist");
  document.getElementById("fundamental-row").innerHTML = company.metrics.map(([label, value]) => `<div class="fundamental"><span>${label}</span><strong>${value}</strong></div>`).join("");
  document.getElementById("health-score").innerHTML = `${company.score}<span>/100</span>`;
  document.getElementById("health-meter").style.width = `${company.score}%`;
  document.getElementById("quality-score").textContent = company.quality;
  document.getElementById("financial-score").textContent = company.financial;
  document.getElementById("risk-score").textContent = company.risk;
  ["quality-summary", "financial-summary", "risk-summary"].forEach((id, index) => {
    document.getElementById(id).textContent = company.summaries[index];
  });
  renderChart(company);
  renderWatchlist();
}

function renderWatchlist() {
  const list = document.getElementById("watchlist");
  const addButton = document.querySelector(".add-watch");
  addButton.disabled = watchlistSymbols.includes(selectedSymbol);
  addButton.style.opacity = addButton.disabled ? ".45" : "1";
  if (!watchlistSymbols.length) {
    list.innerHTML = `<div class="watch-empty">${language === "hi" ? "कंपनियाँ जोड़ने के लिए + दबाएँ।" : "Use + to add companies to your list."}</div>`;
    return;
  }
  list.innerHTML = watchlistSymbols.map((symbol) => {
    const company = companies[symbol];
    return `<button class="watch-item ${selectedSymbol === symbol ? "selected" : ""}" data-symbol="${symbol}">
      <span class="watch-avatar">${company.monogram}</span><span class="watch-copy"><strong>${company.name}</strong><small>₹${company.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</small></span>
      <span class="watch-percent ${company.change >= 0 ? "positive" : "negative"}">${company.change >= 0 ? "+" : ""}${company.change}%</span>
    </button>`;
  }).join("");
  list.querySelectorAll(".watch-item").forEach((button) => button.addEventListener("click", () => selectCompany(button.dataset.symbol)));
}

function selectCompany(symbol) {
  selectedSymbol = symbol;
  document.getElementById("search-results").classList.remove("open");
  document.getElementById("stock-search").value = "";
  renderCompany();
}

function applyLanguage() {
  document.documentElement.lang = language;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    if (translations[language][key]) element.textContent = translations[language][key];
  });
  const button = document.getElementById("language-toggle");
  button.innerHTML = language === "en" ? "हि <span>/</span> EN" : "हि <span>/</span> EN";
  document.getElementById("breadcrumb-current").textContent = translations[language].overview;
  document.getElementById("stock-search").placeholder = language === "hi" ? "कंपनी खोजें..." : "Search a company...";
  renderCompany();
}

document.getElementById("current-date").textContent = new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
  weekday: "short", day: "numeric", month: "short", year: "numeric"
}).format(new Date());

document.querySelectorAll(".range-button").forEach((button) => {
  button.addEventListener("click", () => {
    activeRange = button.dataset.range;
    document.querySelectorAll(".range-button").forEach((item) => item.classList.toggle("active", item === button));
    renderChart(getCompany());
  });
});

document.getElementById("stock-search").addEventListener("input", (event) => {
  const query = event.target.value.trim().toLowerCase();
  const results = document.getElementById("search-results");
  if (!query) {
    results.classList.remove("open");
    results.innerHTML = "";
    return;
  }
  const matches = Object.entries(companies).filter(([, company]) =>
    company.name.toLowerCase().includes(query) || company.symbol.toLowerCase().includes(query)
  );
  results.innerHTML = matches.map(([symbol, company]) =>
    `<button class="search-result" data-symbol="${symbol}">${company.name}<small>${company.symbol} · NSE</small></button>`
  ).join("") || `<div class="search-result">${language === "hi" ? "कोई परिणाम नहीं" : "No matching companies"}</div>`;
  results.classList.add("open");
  results.querySelectorAll("[data-symbol]").forEach((button) => button.addEventListener("click", () => selectCompany(button.dataset.symbol)));
});

document.getElementById("stock-star").addEventListener("click", () => {
  if (watchlistSymbols.includes(selectedSymbol)) {
    watchlistSymbols.splice(watchlistSymbols.indexOf(selectedSymbol), 1);
  } else {
    watchlistSymbols.push(selectedSymbol);
  }
  renderCompany();
});
document.querySelector(".add-watch").addEventListener("click", () => {
  if (!watchlistSymbols.includes(selectedSymbol)) watchlistSymbols.push(selectedSymbol);
  renderCompany();
});
document.getElementById("language-toggle").addEventListener("click", () => {
  language = language === "en" ? "hi" : "en";
  applyLanguage();
  document.getElementById("current-date").textContent = new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric"
  }).format(new Date());
});

document.querySelectorAll(".nav-link").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.toggle("active", item === button));
    const view = button.dataset.view;
    const target = { overview: ".welcome-row", research: "#stock-research", portfolio: "#portfolio-lab", news: "#news-filings" }[view];
    document.querySelector(target).scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("breadcrumb-current").textContent = button.querySelector("[data-i18n]").textContent;
  });
});

function updateScenario() {
  const amountInput = document.getElementById("portfolio-amount");
  const slider = document.getElementById("market-drop");
  const amount = Math.max(0, Number(amountInput.value) || 0);
  const drop = Number(slider.value);
  document.getElementById("drop-value").textContent = `−${drop}%`;
  document.getElementById("impact-value").textContent = `−${formatINR(amount * drop / 100)}`;
}
document.getElementById("market-drop").addEventListener("input", updateScenario);
document.getElementById("portfolio-amount").addEventListener("input", updateScenario);
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    document.getElementById("stock-search").focus();
  }
  if (event.key === "Escape") document.getElementById("search-results").classList.remove("open");
});

renderCompany();
updateScenario();

const authPassword = document.getElementById("auth-password");
document.getElementById("password-toggle").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const showPassword = authPassword.type === "password";
  authPassword.type = showPassword ? "text" : "password";
  button.textContent = showPassword ? "Hide" : "Show";
  button.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
});
document.getElementById("demo-preview").addEventListener("click", () => {
  document.getElementById("auth-screen").hidden = true;
  document.getElementById("app-shell").hidden = false;
  window.scrollTo(0, 0);
});
