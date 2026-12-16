export type SupportedLang = "en" | "hi" | "te" | "ta" | "kn" | "ml";

export const LANGUAGE_OPTIONS: Array<{ code: SupportedLang; label: string; native: string }> = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", label: "Malayalam", native: "മലയാളം" },
];

type TranslationKey =
  | "nav.overview"
  | "nav.investigate"
  | "nav.history"
  | "nav.agents"
  | "nav.intelligence"
  | "nav.cognitive"
  | "nav.settings"
  | "hero.title"
  | "hero.cta"
  | "investigate.title"
  | "investigate.subtitle"
  | "history.title"
  | "history.subtitle"
  | "agents.title"
  | "intelligence.title"
  | "cognitive.title"
  | "settings.title"
  | "risk.high"
  | "risk.medium"
  | "risk.low"
  | "risk.insufficient";

const DICTIONARY: Record<SupportedLang, Record<TranslationKey, string>> = {
  en: {
    "nav.overview": "Overview",
    "nav.investigate": "New Investigation",
    "nav.history": "Investigation History",
    "nav.agents": "How Six Agents Work",
    "nav.intelligence": "Threat Intelligence",
    "nav.cognitive": "Cognitive Protection",
    "nav.settings": "Settings",
    "hero.title": "Think Before You Trust.",
    "hero.cta": "New Investigation",
    "investigate.title": "New Investigation",
    "investigate.subtitle": "Investigate suspicious messages, screenshots, QR codes, emails, and documents.",
    "history.title": "Investigation History",
    "history.subtitle": "Review, filter, and export saved investigations.",
    "agents.title": "Inside KAVACH Intelligence",
    "intelligence.title": "Scam Patterns, Kill Chain & Technical Indicators",
    "cognitive.title": "Strengthen Your Cyber Instincts",
    "settings.title": "System Settings & Diagnostics",
    "risk.high": "HIGH RISK",
    "risk.medium": "MEDIUM RISK",
    "risk.low": "LOW RISK",
    "risk.insufficient": "INSUFFICIENT EVIDENCE",
  },
  hi: {
    "nav.overview": "अवलोकन",
    "nav.investigate": "नई जांच",
    "nav.history": "जांच इतिहास",
    "nav.agents": "छह एजेंट कैसे काम करते हैं",
    "nav.intelligence": "खतरा खुफिया",
    "nav.cognitive": "साइबर जागरूकता",
    "nav.settings": "सेटिंग्स",
    "hero.title": "भरोसा करने से पहले सोचें।",
    "hero.cta": "नई जांच शुरू करें",
    "investigate.title": "नई जांच",
    "investigate.subtitle": "संदिग्ध संदेश, स्क्रीनशॉट, QR कोड, ईमेल और दस्तावेज़ की जांच करें।",
    "history.title": "जांच इतिहास",
    "history.subtitle": "सहेजी गई जांचों को देखें, फ़िल्टर करें और निर्यात करें।",
    "agents.title": "कवच छह-एजेंट प्रणाली",
    "intelligence.title": "धोखाधड़ी पैटर्न और तकनीकी संकेतक",
    "cognitive.title": "अपनी साइबर सुरक्षा समझ मजबूत करें",
    "settings.title": "सिस्टम सेटिंग्स और निदान",
    "risk.high": "उच्च जोखिम (HIGH RISK)",
    "risk.medium": "मध्यम जोखिम (MEDIUM RISK)",
    "risk.low": "कम जोखिम (LOW RISK)",
    "risk.insufficient": "अपर्याप्त साक्ष्य (INSUFFICIENT EVIDENCE)",
  },
  te: {
    "nav.overview": "అవలోకనం",
    "nav.investigate": "కొత్త విచారణ",
    "nav.history": "విచారణ చరిత్ర",
    "nav.agents": "ఆరు ఏజెంట్లు ఎలా పనిచేస్తాయి",
    "nav.intelligence": "ముప్పు విశ్లేషణ",
    "nav.cognitive": "సైబర్ అవగాహన",
    "nav.settings": "సెట్టింగ్‌లు",
    "hero.title": "నమ్మే ముందు ఆలోచించండి.",
    "hero.cta": "కొత్త విచారణ ప్రారంభించండి",
    "investigate.title": "కొత్త విచారణ",
    "investigate.subtitle": "అనుమానాస్పద సందేశాలు, స్క్రీన్‌షాట్‌లు, QR కోడ్‌లు, ఇమెయిల్‌లను పరిశీలించండి.",
    "history.title": "విచారణ చరిత్ర",
    "history.subtitle": "సేవ్ చేసిన విచారణలను శోధించండి మరియు ఎగుమతి చేయండి.",
    "agents.title": "కవచ్ ఆరు-ఏజెంట్ల ఆర్కిటెక్చర్",
    "intelligence.title": "మోసం నమూనాలు & సాంకేతిక ఆధారాలు",
    "cognitive.title": "మీ సైబర్ అవగాహనను పెంచుకోండి",
    "settings.title": "సిస్టమ్ సెట్టింగ్‌లు",
    "risk.high": "అధిక ప్రమాదం (HIGH RISK)",
    "risk.medium": "మధ్యస్థ ప్రమాదం (MEDIUM RISK)",
    "risk.low": "తక్కువ ప్రమాదం (LOW RISK)",
    "risk.insufficient": "తగిన ఆధారాలు లేవు (INSUFFICIENT EVIDENCE)",
  },
  ta: {
    "nav.overview": "மேலோட்டம்",
    "nav.investigate": "புதிய விசாரணை",
    "nav.history": "விசாரணை வரலாறு",
    "nav.agents": "ஆறு முகவர்கள் செயல்பாடு",
    "nav.intelligence": "அச்சுறுத்தல் நுண்ணறிவு",
    "nav.cognitive": "சைபர் விழிப்புணர்வு",
    "nav.settings": "அமைப்புகள்",
    "hero.title": "நம்புவதற்கு முன் சிந்தியுங்கள்.",
    "hero.cta": "புதிய விசாரணை",
    "investigate.title": "புதிய விசாரணை",
    "investigate.subtitle": "சந்தேகத்திற்கிடமான செய்திகள், ஸ்கிரீன்ஷாட்கள், QR குறியீடுகளை ஆராயுங்கள்.",
    "history.title": "விசாரணை வரலாறு",
    "history.subtitle": "சேமித்த விசாரணைகளை வடிகட்டி ஏற்றுமதி செய்யுங்கள்.",
    "agents.title": "கவச் ஆறு-முகவர் அமைப்பு",
    "intelligence.title": "மோசடி வடிவங்கள் & தொழில்நுட்ப சான்றுகள்",
    "cognitive.title": "உங்கள் சைபர் விழிப்புணர்வை வலுப்படுத்துங்கள்",
    "settings.title": "அமைப்புகள் & கண்டறிதல்",
    "risk.high": "அதிக ஆபத்து (HIGH RISK)",
    "risk.medium": "நடுத்தர ஆபத்து (MEDIUM RISK)",
    "risk.low": "குறைந்த ஆபத்து (LOW RISK)",
    "risk.insufficient": "போதுமான ஆதாரம் இல்லை (INSUFFICIENT EVIDENCE)",
  },
  kn: {
    "nav.overview": "ಅವಲೋಕನ",
    "nav.investigate": "ಹೊಸ ತನಿಖೆ",
    "nav.history": "ತನಿಖೆ ಇತಿಹಾಸ",
    "nav.agents": "ಆರು ಏಜೆಂಟ್‌ಗಳ ಕಾರ್ಯ",
    "nav.intelligence": "ಬೆದರಿಕೆ ವಿಶ್ಲೇಷಣೆ",
    "nav.cognitive": "ಸೈಬರ್ ಅರಿವು",
    "nav.settings": "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    "hero.title": "ನಂಬುವ ಮೊದಲು ಯೋಚಿಸಿ.",
    "hero.cta": "ಹೊಸ ತನಿಖೆ",
    "investigate.title": "ಹೊಸ ತನಿಖೆ",
    "investigate.subtitle": "ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶಗಳು, ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು, QR ಕೋಡ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
    "history.title": "ತನಿಖೆ ಇತಿಹಾಸ",
    "history.subtitle": "ಉಳಿಸಿದ ತನಿಖೆಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ರಫ್ತು ಮಾಡಿ.",
    "agents.title": "ಕವಚ್ ಆರು-ಏಜೆಂಟ್ ವಿನ್ಯಾಸ",
    "intelligence.title": "ವಂಚನೆ ಮಾದರಿಗಳು ಮತ್ತು ತಾಂತ್ರಿಕ ಸೂಚಕಗಳು",
    "cognitive.title": "ನಿಮ್ಮ ಸೈಬರ್ ಅರಿವನ್ನು ಹೆಚ್ಚಿಸಿ",
    "settings.title": "ಸಿಸ್ಟಮ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    "risk.high": "ಹೆಚ್ಚಿನ ಅಪಾಯ (HIGH RISK)",
    "risk.medium": "ಮಧ್ಯಮ ಅಪಾಯ (MEDIUM RISK)",
    "risk.low": "ಕಡಿಮೆ ಅಪಾಯ (LOW RISK)",
    "risk.insufficient": "ಸಾಕಷ್ಟು ಪುರಾವೆ ಇಲ್ಲ (INSUFFICIENT EVIDENCE)",
  },
  ml: {
    "nav.overview": "അവലോകനം",
    "nav.investigate": "പുതിയ അന്വേഷണം",
    "nav.history": "അന്വേഷണ ചരിത്രം",
    "nav.agents": "ആറ് ഏജന്റുമാരുടെ പ്രവർത്തനം",
    "nav.intelligence": "ഭീഷണി വിശകലനം",
    "nav.cognitive": "സൈബർ ബോധവൽക്കരണം",
    "nav.settings": "ക്രമീകരണങ്ങൾ",
    "hero.title": "വിശ്വസിക്കുന്നതിന് മുമ്പ് ചിന്തിക്കുക.",
    "hero.cta": "പുതിയ അന്വേഷണം",
    "investigate.title": "പുതിയ അന്വേഷണം",
    "investigate.subtitle": "സംശയാസ്പദമായ സന്ദേശങ്ങൾ, സ്ക്രീൻഷോട്ടുകൾ, QR കോഡുകൾ എന്നിവ പരിശോധിക്കുക.",
    "history.title": "അന്വേഷണ ചരിത്രം",
    "history.subtitle": "സൂക്ഷിച്ച അന്വേഷണങ്ങൾ തിരയുകയും എക്സ്പോർട്ട് ചെയ്യുകയും ചെയ്യുക.",
    "agents.title": "കവച് ആറ്-ഏജന്റ് ഘടന",
    "intelligence.title": "തട്ടിപ്പ് പാറ്റേണുകളും സാങ്കേതിക തെളിവുകളും",
    "cognitive.title": "നിങ്ങളുടെ സൈബർ അവബോധം ശക്തിപ്പെടുത്തുക",
    "settings.title": "സിസ്റ്റം ക്രമീകരണങ്ങൾ",
    "risk.high": "ഉയർന്ന അപകടസാധ്യത (HIGH RISK)",
    "risk.medium": "ഇടത്തരം അപകടസാധ്യത (MEDIUM RISK)",
    "risk.low": "കുറഞ്ഞ അപകടസാധ്യത (LOW RISK)",
    "risk.insufficient": "മതിയായ തെളിവില്ല (INSUFFICIENT EVIDENCE)",
  },
};

export function t(lang: SupportedLang, key: TranslationKey): string {
  return DICTIONARY[lang]?.[key] ?? DICTIONARY.en[key];
}
