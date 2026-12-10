// HerHonour UI strings in English, Hindi and Malayalam.
//
// The hero, how-it-works steps, Report a Leak, Help danger section,
// Dashboard greeting and the Dashboard emergency section are
// translated. Every other page stays in English for now.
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
    dashboardGreeting: "Namaste, {name}. You are protected here.",
    reportVerifiedOnly: "Only Verified women can open a takedown case — get verified first from Your Verified Face, so no one can report in another woman's name.",
    reportArtistLabel: "For which artist?",
    reportArtistSelf: "Myself / agency",
    descLabel: "What happened? (optional)",
    descPlaceholder: "When you saw it, who sent it to you, anything that helps…",
    uploaderTitle: "Uploader — public details",
    uploaderText: "Recorded in your case immediately. Private IP, phone and email come only through a police legal request, which we prepare and track.",
    uploaderNameLabel: "Uploader username",
    uploaderLinkLabel: "Uploader profile link",
    screenshotLabel: "Screenshot evidence (optional, stays on your device)",
    screenshotFingerprinted: "{name} fingerprinted. Only its hash is stored.",
    emergencySubText: "Front of the queue, highest priority. Recorded in your billing. There is no online payment yet — the team confirms payment manually and will contact you.",
    emergencyPriorityText: "Emergency priority: evidence is preserved first, your case goes to the front of the queue for the HerHonour team, and the drafts are ready to send. The team files it and you also submit via the real link. The app does not file it to the platform by itself.",
    submitPreserving: "Preserving evidence…",
    submitOpenCase: "Preserve evidence and open case",
    errorPasteLink: "Please paste the link where the content appears.",
    ctDeepfake: "Deepfake video / image",
    ctLeaked: "Real leaked video / image",
    ctMorphed: "Morphed / edited image",
    ctImpersonation: "Fake account impersonating me",
    ctOther: "Other misuse",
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
    dashboardGreeting: "नमस्ते, {name}। आप यहाँ सुरक्षित हैं।",
    reportVerifiedOnly: "केवल सत्यापित महिलाएँ ही टेकडाउन केस खोल सकती हैं — पहले अपने सत्यापित चेहरे से सत्यापन करवाएँ, ताकि कोई दूसरे के नाम पर रिपोर्ट न कर सके।",
    reportArtistLabel: "किस कलाकार के लिए?",
    reportArtistSelf: "खुद के लिए / एजेंसी",
    descLabel: "क्या हुआ? (वैकल्पिक)",
    descPlaceholder: "आपने इसे कब देखा, किसने भेजा, जो भी मदद कर सके…",
    uploaderTitle: "अपलोडर — सार्वजनिक जानकारी",
    uploaderText: "आपके केस में तुरंत दर्ज किया जाता है। निजी IP, फ़ोन और ईमेल केवल पुलिस के कानूनी अनुरोध से मिलते हैं, जिसे हम तैयार करते और ट्रैक करते हैं।",
    uploaderNameLabel: "अपलोडर का यूज़रनेम",
    uploaderLinkLabel: "अपलोडर की प्रोफ़ाइल लिंक",
    screenshotLabel: "स्क्रीनशॉट सबूत (वैकल्पिक, आपके डिवाइस पर ही रहता है)",
    screenshotFingerprinted: "{name} का फिंगरप्रिंट लिया गया। केवल उसका हैश सहेजा जाता है।",
    emergencySubText: "कतार में सबसे पहले, सबसे ज़्यादा प्राथमिकता। आपके बिलिंग में दर्ज किया जाएगा। अभी कोई ऑनलाइन भुगतान नहीं है — टीम मैन्युअल रूप से भुगतान की पुष्टि करेगी और आपसे संपर्क करेगी।",
    emergencyPriorityText: "आपातकालीन प्राथमिकता: पहले सबूत सुरक्षित किया जाता है, आपका केस HerHonour टीम के लिए कतार में सबसे आगे जाता है, और ड्राफ्ट भेजने के लिए तैयार रहते हैं। टीम इसे दर्ज करती है और आप भी असली लिंक से सबमिट करती हैं। ऐप खुद प्लेटफ़ॉर्म पर इसे दर्ज नहीं करता।",
    submitPreserving: "सबूत सुरक्षित किया जा रहा है…",
    submitOpenCase: "सबूत सुरक्षित करें और केस खोलें",
    errorPasteLink: "कृपया वह लिंक पेस्ट करें जहाँ सामग्री दिख रही है।",
    ctDeepfake: "डीपफेक वीडियो / छवि",
    ctLeaked: "असली लीक वीडियो / छवि",
    ctMorphed: "मॉर्फ्ड / संपादित छवि",
    ctImpersonation: "मेरा रूप धारण करने वाला फ़र्ज़ी खाता",
    ctOther: "अन्य दुरुपयोग",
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
    dashboardGreeting: "നമസ്കാരം, {name}. നിങ്ങൾ ഇവിടെ സുരക്ഷിതയാണ്.",
    reportVerifiedOnly: "പരിശോധിച്ചുറപ്പിച്ച സ്ത്രീകൾക്ക് മാത്രമേ ടേക്ക്ഡൗൺ കേസ് തുറക്കാൻ കഴിയൂ — ആദ്യം നിങ്ങളുടെ പരിശോധിച്ച മുഖം കൊണ്ട് പരിശോധന പൂർത്തിയാക്കുക, അങ്ങനെ മറ്റൊരാളുടെ പേരിൽ ആർക്കും റിപ്പോർട്ട് ചെയ്യാൻ കഴിയില്ല.",
    reportArtistLabel: "ഏത് കലാകാരിക്ക് വേണ്ടിയാണ്?",
    reportArtistSelf: "എനിക്ക് വേണ്ടി / ഏജൻസി",
    descLabel: "എന്താണ് സംഭവിച്ചത്? (ഓപ്ഷണൽ)",
    descPlaceholder: "നിങ്ങൾ ഇത് എപ്പോൾ കണ്ടു, ആരാണ് അയച്ചത്, സഹായിക്കുന്ന എന്തും…",
    uploaderTitle: "അപ്‌ലോഡർ — പൊതുവിവരങ്ങൾ",
    uploaderText: "നിങ്ങളുടെ കേസിൽ ഉടൻ രേഖപ്പെടുത്തുന്നു. സ്വകാര്യ IP, ഫോൺ, ഇമെയിൽ എന്നിവ പോലീസിന്റെ നിയമപരമായ അഭ്യർത്ഥനയിലൂടെ മാത്രമേ ലഭിക്കൂ, അത് ഞങ്ങൾ തയ്യാറാക്കുകയും നിരീക്ഷിക്കുകയും ചെയ്യുന്നു.",
    uploaderNameLabel: "അപ്‌ലോഡറുടെ യൂസർനെയിം",
    uploaderLinkLabel: "അപ്‌ലോഡറുടെ പ്രൊഫൈൽ ലിങ്ക്",
    screenshotLabel: "സ്ക്രീൻഷോട്ട് തെളിവ് (ഓപ്ഷണൽ, നിങ്ങളുടെ ഉപകരണത്തിൽ തന്നെ തുടരും)",
    screenshotFingerprinted: "{name} ഫിംഗർപ്രിന്റ് ചെയ്തു. അതിന്റെ ഹാഷ് മാത്രമാണ് സൂക്ഷിക്കുന്നത്.",
    emergencySubText: "ക്യൂവിന്റെ മുൻനിരയിൽ, ഏറ്റവും ഉയർന്ന മുൻഗണന. നിങ്ങളുടെ ബില്ലിങ്ങിൽ രേഖപ്പെടുത്തും. ഇതുവരെ ഓൺലൈൻ പേയ്മെന്റ് ഇല്ല — ടീം സ്വമേധയാ പേയ്മെന്റ് സ്ഥിരീകരിച്ച് നിങ്ങളെ ബന്ധപ്പെടും.",
    emergencyPriorityText: "അടിയന്തര മുൻഗണന: ആദ്യം തെളിവ് സൂക്ഷിക്കുന്നു, നിങ്ങളുടെ കേസ് HerHonour ടീമിനായി ക്യൂവിന്റെ മുൻനിരയിലേക്ക് പോകുന്നു, ഡ്രാഫ്റ്റുകൾ അയയ്ക്കാൻ തയ്യാറാകുന്നു. ടീം അത് ഫയൽ ചെയ്യുകയും നിങ്ങളും യഥാർത്ഥ ലിങ്ക് വഴി സമർപ്പിക്കുകയും ചെയ്യുന്നു. ആപ്പ് സ്വന്തമായി പ്ലാറ്റ്‌ഫോമിൽ ഇത് ഫയൽ ചെയ്യുന്നില്ല.",
    submitPreserving: "തെളിവ് സൂക്ഷിക്കുന്നു…",
    submitOpenCase: "തെളിവ് സൂക്ഷിച്ച് കേസ് തുറക്കുക",
    errorPasteLink: "ഉള്ളടക്കം കാണുന്ന ലിങ്ക് പേസ്റ്റ് ചെയ്യുക.",
    ctDeepfake: "ഡീപ്ഫേക്ക് വീഡിയോ / ചിത്രം",
    ctLeaked: "യഥാർത്ഥ ചോർന്ന വീഡിയോ / ചിത്രം",
    ctMorphed: "മോർഫ് ചെയ്ത / എഡിറ്റ് ചെയ്ത ചിത്രം",
    ctImpersonation: "എന്നായി നടിക്കുന്ന വ്യാജ അക്കൗണ്ട്",
    ctOther: "മറ്റ് ദുരുപയോഗം",
  },
};

export function t(lang: Lang, key: string): string {
  return STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
}

// t() with {name} style placeholders, e.g. dashboardGreeting.
export function tf(lang: Lang, key: string, vars: Record<string, string>): string {
  let out = t(lang, key);
  for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(v);
  return out;
}
