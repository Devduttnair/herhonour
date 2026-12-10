// HerHonour UI strings in English, Hindi and Malayalam.
//
// Only the hero, how-it-works steps, Report a Leak, Help danger
// section and the Dashboard emergency section are translated so far.
// Every other page stays in English for now.
//
// Hindi and Malayalam strings are written in Devanagari and Malayalam
// script, not transliteration. English values match the existing
// English copy on the site.

export type Lang = "en" | "hi" | "ml";

export const STRINGS: Record<Lang, Record<string, string>> = {
  en: {
    heroTitle: "Every woman is a mother, a life giver. We protect her dignity.",
    heroSub:
      "If a deepfake, morphed or leaked video of you appears anywhere, HerHonour helps you preserve evidence, get it removed fast, and pursue the uploader through the legal route.",
    startFree: "Start free protection",
    reportNow: "Report a leak now",
    howTitle: "How HerHonour protects you",
    step1Title: "Verify your face — one photo, one video",
    step2Title: "We watch for misuse",
    step3Title: "You confirm: Yes or No",
    step4Title: "Removal and legal action",
    reportTitle: "Report a leak",
    reportSub:
      "Paste the link. We preserve the evidence record first — URL, date and time — then open your takedown case with ready-to-send IT Act, DMCA, Google and cybercrime drafts.",
    urlLabel: "Link where the content appears",
    platformLabel: "Platform",
    whatLabel: "What is this content?",
    emergencyLabel: "Emergency takedown — ₹1,999 for this link",
    emergencyTitle: "A link is spreading right now?",
    emergencySub:
      "Open an emergency takedown case (₹1,999 per link). Evidence is preserved first, then the removal drafts are ready in your case.",
    emergencyTap: "Emergency: 1 tap",
    helpTitle: "Help & legal support",
    dangerTitle: "In immediate danger?",
    dangerText:
      "If someone is threatening you or demanding money over a video, do not pay and do not delete the messages. Preserve evidence here, then call 1930 (cybercrime) or 112 (emergency) in India, and file at cybercrime.gov.in.",
    call1930: "Call 1930: cybercrime helpline",
    call112: "Call 112: emergency",
    verifyTitle: "Get verified — one face is enough",
    scanTitle: "Monitoring alerts",
  },
  hi: {
    heroTitle: "हर महिला एक माँ है, जीवन देने वाली। हम उसकी गरिमा की रक्षा करते हैं।",
    heroSub:
      "अगर आपका कोई डीपफेक, मॉर्फ्ड या लीक वीडियो कहीं भी सामने आता है, तो HerHonour आपको सबूत सुरक्षित रखने, उसे तेज़ी से हटवाने और अपलोडर के खिलाफ कानूनी रास्ता अपनाने में मदद करती है।",
    startFree: "मुफ़्त सुरक्षा शुरू करें",
    reportNow: "अभी लीक की रिपोर्ट करें",
    howTitle: "HerHonour आपकी रक्षा कैसे करती है",
    step1Title: "अपना चेहरा सत्यापित करें: एक फ़ोटो, एक वीडियो",
    step2Title: "हम दुरुपयोग पर नज़र रखते हैं",
    step3Title: "आप पुष्टि करती हैं: हाँ या नहीं",
    step4Title: "हटाना और कानूनी कार्रवाई",
    reportTitle: "लीक की रिपोर्ट करें",
    reportSub:
      "लिंक पेस्ट करें। हम पहले सबूत का रिकॉर्ड सुरक्षित करते हैं, URL, तारीख और समय, फिर आपका टेकडाउन केस IT Act, DMCA, Google और साइबरक्राइम ड्राफ्ट के साथ खोलते हैं।",
    urlLabel: "वह लिंक जहाँ सामग्री दिख रही है",
    platformLabel: "प्लेटफ़ॉर्म",
    whatLabel: "यह सामग्री क्या है?",
    emergencyLabel: "आपातकालीन टेकडाउन, इस लिंक के लिए ₹1,999",
    emergencyTitle: "क्या कोई लिंक अभी फैल रहा है?",
    emergencySub:
      "आपातकालीन टेकडाउन केस खोलें (₹1,999 प्रति लिंक)। पहले सबूत सुरक्षित किया जाता है, फिर आपके केस में हटाने के ड्राफ्ट तैयार रहते हैं।",
    emergencyTap: "आपातकालीन: 1 टैप",
    helpTitle: "मदद और कानूनी सहायता",
    dangerTitle: "क्या आप तत्काल खतरे में हैं?",
    dangerText:
      "अगर कोई आपको वीडियो के नाम पर धमका रहा है या पैसे माँग रहा है, तो पैसे न दें और संदेश न हटाएँ। यहाँ सबूत सुरक्षित करें, फिर भारत में 1930 (साइबरक्राइम) या 112 (आपातकालीन) पर कॉल करें और cybercrime.gov.in पर शिकायत दर्ज करें।",
    call1930: "1930 पर कॉल करें: साइबरक्राइम हेल्पलाइन",
    call112: "112 पर कॉल करें: आपातकालीन",
    verifyTitle: "सत्यापित हों: एक चेहरा ही काफी है",
    scanTitle: "निगरानी अलर्ट",
  },
  ml: {
    heroTitle: "ഓരോ സ്ത്രീയും ഒരു അമ്മയാണ്, ജീവൻ നൽകുന്നവൾ. അവരുടെ അന്തസ്സ് ഞങ്ങൾ സംരക്ഷിക്കുന്നു.",
    heroSub:
      "നിങ്ങളുടെ ഡീപ്ഫേക്ക്, മോർഫ് ചെയ്ത അല്ലെങ്കിൽ ചോർന്ന വീഡിയോ എവിടെയെങ്കിലും പ്രത്യക്ഷപ്പെട്ടാൽ, തെളിവുകൾ സൂക്ഷിക്കാനും അത് വേഗത്തിൽ നീക്കം ചെയ്യാനും അപ്‌ലോഡർക്കെതിരെ നിയമപരമായ വഴി സ്വീകരിക്കാനും HerHonour നിങ്ങളെ സഹായിക്കുന്നു.",
    startFree: "സൗജന്യ സംരക്ഷണം ആരംഭിക്കുക",
    reportNow: "ഇപ്പോൾ ചോർച്ച റിപ്പോർട്ട് ചെയ്യുക",
    howTitle: "HerHonour നിങ്ങളെ എങ്ങനെ സംരക്ഷിക്കുന്നു",
    step1Title: "നിങ്ങളുടെ മുഖം പരിശോധിക്കുക: ഒരു ഫോട്ടോ, ഒരു വീഡിയോ",
    step2Title: "ദുരുപയോഗത്തിനായി ഞങ്ങൾ നിരീക്ഷിക്കുന്നു",
    step3Title: "നിങ്ങൾ സ്ഥിരീകരിക്കുന്നു: അതെ അല്ലെങ്കിൽ അല്ല",
    step4Title: "നീക്കം ചെയ്യലും നിയമനടപടിയും",
    reportTitle: "ചോർച്ച റിപ്പോർട്ട് ചെയ്യുക",
    reportSub:
      "ലിങ്ക് പേസ്റ്റ് ചെയ്യുക. ഞങ്ങൾ ആദ്യം തെളിവിന്റെ രേഖ സൂക്ഷിക്കുന്നു, URL, തീയതി, സമയം, തുടർന്ന് IT Act, DMCA, Google, സൈബർക്രൈം ഡ്രാഫ്റ്റുകളോടെ നിങ്ങളുടെ ടേക്ക്ഡൗൺ കേസ് തുറക്കുന്നു.",
    urlLabel: "ഉള്ളടക്കം കാണുന്ന ലിങ്ക്",
    platformLabel: "പ്ലാറ്റ്ഫോം",
    whatLabel: "ഈ ഉള്ളടക്കം എന്താണ്?",
    emergencyLabel: "അടിയന്തര ടേക്ക്ഡൗൺ, ഈ ലിങ്കിന് ₹1,999",
    emergencyTitle: "ഒരു ലിങ്ക് ഇപ്പോൾ പ്രചരിക്കുന്നുണ്ടോ?",
    emergencySub:
      "അടിയന്തര ടേക്ക്ഡൗൺ കേസ് തുറക്കുക (ഒരു ലിങ്കിന് ₹1,999). ആദ്യം തെളിവ് സൂക്ഷിക്കുന്നു, തുടർന്ന് നിങ്ങളുടെ കേസിൽ നീക്കം ചെയ്യൽ ഡ്രാഫ്റ്റുകൾ തയ്യാറാകുന്നു.",
    emergencyTap: "അടിയന്തരം: 1 ടാപ്പ്",
    helpTitle: "സഹായവും നിയമപിന്തുണയും",
    dangerTitle: "നിങ്ങൾ ഇപ്പോൾ അപകടത്തിലാണോ?",
    dangerText:
      "ഒരു വീഡിയോയുടെ പേരിൽ ആരെങ്കിലും നിങ്ങളെ ഭീഷണിപ്പെടുത്തുകയോ പണം ആവശ്യപ്പെടുകയോ ചെയ്യുന്നുണ്ടെങ്കിൽ, പണം നൽകരുത്, സന്ദേശങ്ങൾ മായ്ക്കരുത്. ഇവിടെ തെളിവ് സൂക്ഷിക്കുക, തുടർന്ന് ഇന്ത്യയിൽ 1930 (സൈബർക്രൈം) അല്ലെങ്കിൽ 112 (അടിയന്തരം) എന്ന നമ്പറിൽ വിളിക്കുകയും cybercrime.gov.in ൽ പരാതി നൽകുകയും ചെയ്യുക.",
    call1930: "1930 ൽ വിളിക്കുക: സൈബർക്രൈം ഹെൽപ്‌ലൈൻ",
    call112: "112 ൽ വിളിക്കുക: അടിയന്തരം",
    verifyTitle: "പരിശോധന പൂർത്തിയാക്കുക: ഒരു മുഖം മതി",
    scanTitle: "നിരീക്ഷണ അലേർട്ടുകൾ",
  },
};

export function t(lang: Lang, key: string): string {
  return STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
}
