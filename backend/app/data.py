from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Company:
    symbol: str
    name: str
    sector: str
    demo_series: tuple[float, ...]


# Company names, symbols, and sectors below are a sample reference directory.
# The normalized series are synthetic and are not exchange prices.
COMPANIES: tuple[Company, ...] = (
    Company("RELIANCE", "Reliance Industries Limited", "Energy", (100, 102, 99, 104, 106, 103, 108, 107, 111, 109, 113, 116)),
    Company("TCS", "Tata Consultancy Services Limited", "Information Technology", (100, 99, 101, 103, 102, 105, 104, 107, 106, 108, 110, 109)),
    Company("INFY", "Infosys Limited", "Information Technology", (100, 98, 101, 99, 103, 105, 102, 106, 104, 108, 107, 111)),
    Company("HDFCBANK", "HDFC Bank Limited", "Banking", (100, 101, 100, 99, 102, 103, 101, 104, 103, 105, 106, 108)),
    Company("TATAMOTORS", "Tata Motors Limited", "Automobile", (100, 104, 101, 106, 103, 109, 107, 105, 111, 114, 110, 116)),
    Company("ICICIBANK", "ICICI Bank Limited", "Banking", (100, 101, 103, 102, 104, 103, 106, 108, 107, 109, 111, 110)),
    Company("SBIN", "State Bank of India", "Banking", (100, 99, 102, 104, 101, 103, 106, 105, 108, 110, 109, 112)),
    Company("ITC", "ITC Limited", "FMCG", (100, 101, 100, 102, 103, 101, 104, 105, 104, 107, 106, 108)),
    Company("WIPRO", "Wipro Limited", "Information Technology", (100, 98, 99, 101, 100, 102, 103, 101, 104, 103, 106, 107)),
    Company("HCLTECH", "HCL Technologies Limited", "Information Technology", (100, 102, 101, 104, 103, 106, 108, 107, 109, 111, 110, 113)),
    Company("LT", "Larsen & Toubro Limited", "Industrials", (100, 101, 103, 102, 105, 106, 104, 107, 109, 108, 111, 114)),
    Company("BHARTIARTL", "Bharti Airtel Limited", "Telecommunications", (100, 102, 104, 103, 106, 108, 107, 109, 112, 111, 114, 116)),
    Company("ASIANPAINT", "Asian Paints Limited", "Consumer Goods", (100, 99, 101, 100, 102, 104, 103, 105, 104, 107, 108, 106)),
    Company("MARUTI", "Maruti Suzuki India Limited", "Automobile", (100, 102, 101, 105, 107, 106, 109, 111, 110, 113, 115, 114)),
    Company("ADANIENT", "Adani Enterprises Limited", "Conglomerate", (100, 104, 101, 106, 102, 108, 105, 110, 107, 112, 109, 115)),
    Company("AXISBANK", "Axis Bank Limited", "Banking", (100, 101, 99, 102, 104, 103, 105, 107, 106, 109, 108, 111)),
    Company("KOTAKBANK", "Kotak Mahindra Bank Limited", "Banking", (100, 102, 101, 103, 105, 104, 106, 108, 107, 110, 109, 112)),
    Company("SUNPHARMA", "Sun Pharmaceutical Industries Limited", "Pharmaceuticals", (100, 101, 103, 102, 105, 104, 107, 109, 108, 110, 112, 111)),
    Company("HINDUNILVR", "Hindustan Unilever Limited", "FMCG", (100, 101, 100, 102, 104, 103, 105, 104, 107, 108, 106, 109)),
    Company("BAJFINANCE", "Bajaj Finance Limited", "Financial Services", (100, 103, 101, 105, 107, 104, 109, 108, 112, 115, 113, 117)),
    Company("NTPC", "NTPC Limited", "Energy", (100, 102, 101, 104, 103, 106, 108, 107, 109, 111, 110, 113)),
    Company("ONGC", "Oil & Natural Gas Corporation Limited", "Energy", (100, 99, 102, 101, 103, 105, 104, 107, 106, 108, 110, 109)),
    Company("ULTRACEMCO", "UltraTech Cement Limited", "Cement", (100, 102, 104, 103, 106, 108, 107, 109, 111, 110, 114, 115)),
    Company("TITAN", "Titan Company Limited", "Consumer Goods", (100, 101, 103, 102, 105, 107, 106, 109, 111, 110, 113, 115)),
)

COMPANY_BY_SYMBOL = {company.symbol: company for company in COMPANIES}

OFFICIAL_SOURCES = [
    {
        "name": "NSE corporate announcements",
        "organization": "National Stock Exchange of India",
        "kind": "Exchange filings",
        "url": "https://www.nseindia.com/companies-listing/corporate-filings-announcements",
        "supports_claims": False,
    },
    {
        "name": "BSE corporate announcements",
        "organization": "BSE India",
        "kind": "Exchange filings",
        "url": "https://www.bseindia.com/corporates/ann.html",
        "supports_claims": False,
    },
    {
        "name": "SEBI publications",
        "organization": "Securities and Exchange Board of India",
        "kind": "Regulatory",
        "url": "https://www.sebi.gov.in/",
        "supports_claims": False,
    },
    {
        "name": "RBI notifications",
        "organization": "Reserve Bank of India",
        "kind": "Economic releases",
        "url": "https://www.rbi.org.in/Scripts/NotificationUser.aspx",
        "supports_claims": False,
    },
]

LEARNING_TOPICS = [
    {
        "term": "Share",
        "en": "A unit of ownership in a company. Its market price can rise or fall, and returns are not guaranteed.",
        "hi": "किसी कंपनी में हिस्सेदारी की एक इकाई। इसका बाज़ार मूल्य बढ़ या घट सकता है; रिटर्न की गारंटी नहीं होती।",
    },
    {
        "term": "NSE and BSE",
        "en": "India's two major stock exchanges where listed securities are traded. Check exchange notices for official filings.",
        "hi": "भारत के दो प्रमुख स्टॉक एक्सचेंज, जहाँ सूचीबद्ध प्रतिभूतियों का कारोबार होता है। आधिकारिक फ़ाइलिंग के लिए एक्सचेंज नोटिस देखें।",
    },
    {
        "term": "IPO",
        "en": "An initial public offering is when a company offers shares to public investors for the first time. It can involve substantial risk.",
        "hi": "IPO में कंपनी पहली बार सार्वजनिक निवेशकों को शेयर पेश करती है। इसमें महत्वपूर्ण जोखिम हो सकता है।",
    },
    {
        "term": "Market capitalisation",
        "en": "A company's share price multiplied by its shares outstanding; it is not the same as the company's cash or value you can withdraw.",
        "hi": "कंपनी के शेयर मूल्य को उसके कुल शेयरों से गुणा करने पर बाज़ार पूँजीकरण मिलता है; यह कंपनी की नकदी नहीं है।",
    },
    {
        "term": "P/E ratio",
        "en": "Share price divided by earnings per share. Compare it carefully; accounting periods and business risks matter.",
        "hi": "शेयर मूल्य को प्रति शेयर आय से भाग देने पर P/E अनुपात मिलता है। तुलना करते समय अवधि और व्यावसायिक जोखिम देखें।",
    },
    {
        "term": "EPS",
        "en": "Earnings per share is a company's reported profit divided by its outstanding shares for a stated period. Check the reporting period and source.",
        "hi": "प्रति शेयर आय किसी अवधि के रिपोर्ट किए गए लाभ को कुल शेयरों से भाग देकर निकाली जाती है। अवधि और स्रोत जाँचें।",
    },
    {
        "term": "ROE",
        "en": "Return on equity compares profit with shareholder equity. Accounting choices, leverage and the reporting period affect comparisons.",
        "hi": "ROE लाभ की तुलना शेयरधारक इक्विटी से करता है। लेखांकन पद्धति, कर्ज और रिपोर्टिंग अवधि तुलना को प्रभावित करते हैं।",
    },
    {
        "term": "Debt-to-equity",
        "en": "A ratio comparing a company's debt with shareholder equity. Its meaning varies by sector and accounting definition.",
        "hi": "कंपनी के कर्ज की तुलना शेयरधारक इक्विटी से करने वाला अनुपात। इसका अर्थ क्षेत्र और लेखांकन परिभाषा के अनुसार बदलता है।",
    },
    {
        "term": "Mutual fund",
        "en": "A pooled investment vehicle managed under a stated mandate. Fees, holdings and risks vary; read the scheme documents.",
        "hi": "निर्धारित उद्देश्य के अनुसार प्रबंधित सामूहिक निवेश साधन। शुल्क, होल्डिंग और जोखिम अलग होते हैं; योजना दस्तावेज़ पढ़ें।",
    },
    {
        "term": "Diversification",
        "en": "Spreading exposure across different assets can reduce concentration risk, but it cannot remove all risk.",
        "hi": "अलग-अलग परिसंपत्तियों में निवेश बाँटने से एक जगह का जोखिम घट सकता है, पर सभी जोखिम समाप्त नहीं होते।",
    },
    {
        "term": "Volatility",
        "en": "A measure of how much prices have varied historically. Past volatility does not predict or guarantee future movements.",
        "hi": "ऐतिहासिक मूल्य बदलाव का माप। पिछली अस्थिरता भविष्य के उतार-चढ़ाव की भविष्यवाणी या गारंटी नहीं है।",
    },
]
