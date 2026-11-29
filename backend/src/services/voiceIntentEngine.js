import { ALLOWED_INTENTS, generateStructuredIntent } from '../config/gemini.js'
import { listItems, getItem, createItem, updateItem, getStorageMode } from './dataStore.js'

export const SUPPORTED_LANGUAGES = [
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechCode: 'hi-IN' },
  { code: 'en', name: 'English', nativeName: 'English', speechCode: 'en-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', speechCode: 'kn-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechCode: 'ta-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', speechCode: 'mr-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechCode: 'te-IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechCode: 'bn-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', speechCode: 'gu-IN' },
]

const DEFAULT_MONTHLY_BUDGET = 20000
const PREV_MONTH_LABEL = 'Oct'
const PREV_MONTH_TOTAL = 13200
const DEMO_REF_DATE = '2026-11-29'
const FILLER_WORDS = new Set(['uh', 'um', 'hmm', 'hm', 'ah', 'eh', 'er', 'erm', 'ok', 'okay'])

const BILL_ALIASES = [
  {
    keywords: [
      'electricity', 'bijli', 'power', 'tata power', 'electric',
      'बिजली', 'ವಿದ್ಯುತ್', 'ಕರೆಂಟ್', 'மின்சாரம்', 'மின்', 'విద్యుత్', 'కరెంట్', 'वीज', 'বিদ্যুৎ', 'વીજળી',
    ],
    matchers: ['electricity', 'tata power'],
  },
  {
    keywords: [
      'water', 'pani', 'bmc', 'neeru', 'tanni',
      'पानी', 'जल', 'ನೀರು', 'தண்ணீர்', 'நீர்', 'నీరు', 'పానీ', 'पाणी', 'জল', 'પાણી',
    ],
    matchers: ['water', 'bmc'],
  },
  {
    keywords: [
      'mobile', 'recharge', 'airtel', 'phone',
      'मोबाइल', 'रिचार्ज', 'ಮೊಬೈಲ್', 'மொபைல்', 'రీఛార్జ్', 'मोबाईल', 'মোবাইল', 'મોબાઇલ',
    ],
    matchers: ['mobile', 'airtel'],
  },
  {
    keywords: [
      'internet', 'wifi', 'broadband', 'jio', 'fiber',
      'इंटरनेट', 'वाईफाई', 'ಇಂಟರ್ನೆಟ್', 'இணையம்', 'ఇంటర్నెట్', 'इंटरनेट', 'ইন্টারনেট', 'ઇન્ટરનેટ',
    ],
    matchers: ['internet', 'jio'],
  },
  {
    keywords: [
      'gas', 'cooking gas', 'cylinder', 'indane', 'lpg',
      'गैस', 'सिलेंडर', 'ಗ್ಯಾಸ್', 'எரிவாயு', 'கேஸ்', 'గ్యాస్', 'गॅस', 'গ্যাস', 'ગેસ',
    ],
    matchers: ['gas', 'indane'],
  },
  {
    keywords: [
      'dth', 'tv', 'tata play', 'cable',
      'डीटीएच', 'टीवी', 'ಡಿಟಿಎಚ್', 'டிடிஎச்', 'డీటీహెచ్', 'ডিটিএইচ', 'ડીટીએચ',
    ],
    matchers: ['dth', 'tata play'],
  },
]

const MATCH_STOP_WORDS = new Set([
  'bill', 'bills', 'reminder', 'reminders', 'due', 'pay', 'for', 'the', 'my',
  'and', 'subscription', 'recharge', 'done', 'mark', 'complete',
])

const EXPENSE_CATEGORIES = ['groceries', 'fuel', 'food', 'health', 'transport', 'utilities', 'other']

const MULTILINGUAL_KEYWORDS = {
  cancel: [
    'cancel', 'nahi', 'mat karo', 'abort', 'stop', "don't pay", 'dont pay',
    'रद्द', 'नहीं', 'ಬೇಡ', 'ರದ್ದು', 'வேண்டாம்', 'రద్దు', 'वద్దు', 'नको', 'বাতিল', 'રદ',
  ],
  whyIncrease: [
    'why', 'increase', 'higher', 'high', 'so high', 'kyu', 'kyun', 'badh', 'jyada', 'zyada',
    'क्यों', 'ज्यादा', 'बढ़', 'ಯಾಕೆ', 'ಹೆಚ್ಚು', 'ಏಕೆ', 'ஏன்', 'அதிகம்', 'எப்படி', 'ఎందుకు', 'పెరిగింది', 'का वाढले', 'वाढले', 'কেন', 'বেড়েছে', 'કેમ', 'વધ્યું',
  ],
  compare: [
    'compare', 'last month', 'previous month', 'pichle mahine', 'how much more', 'spending increase',
    'पिछले महीने', 'तुलना', 'ಕಳೆದ ತಿಂಗಳು', 'கடந்த மாதம்', 'గత నెల', 'मागील महिना', 'গত মাস', 'ગયા મહિને',
  ],
  priority: [
    'which bill first', 'most urgent', 'pay first', 'priority', 'pehle kaunsa', 'kaunsa pehle',
    'पहले कौन', 'जरूरी', 'ಮೊದಲು ಯಾವ', 'முதலில் எந்த', 'ముందు ఏ', 'आधी कोणते', 'আগে কোন', 'પહેલાં કયું',
  ],
  remind: [
    'remind', 'reminder', 'yaad', 'yaad dilana', 'lagao', 'nenapu', 'gurtu', 'aathavan',
    'याद', 'रिमाइंडर', 'ನೆನಪು', 'ಜ್ಞಾಪನೆ', 'நினைவூட்டல்', 'గుర్తు', 'आठवण', 'মনে করিয়ে', 'রিমাইন্ডার', 'યાદ',
  ],
  reminderList: [
    'show reminder', 'show reminders', 'list reminder', 'upcoming reminder', 'mere reminder',
    'रिमाइंडर दिखाओ', 'ನೆನಪುಗಳನ್ನು ತೋರಿಸು', 'நினைவூட்டல்கள்', 'గుర్తుచేయడం', 'आठवणी दाखवा', 'রিমাইন্ডার দেখাও', 'યાદ અપાવનાર',
  ],
  reminderDone: [
    'complete', 'done', 'mark', 'ho gaya', 'finish',
    'पूरा', 'हो गया', 'ಮುಗಿದಿದೆ', 'முடிந்தது', 'పూర్తయింది', 'पूर्ण', 'সম্পন্ন', 'પૂર્ણ',
  ],
  pay: [
    'pay', 'bharna', 'bhugtan', 'pay karo', 'settle', 'bhar do', 'katto', 'cheyyi',
    'भुगतान', 'भरो', 'भरना', 'पेमेंट', 'ಪಾವತಿ', 'ಪಾವತಿಸಿ', 'செலுத்து', 'கட்டு', 'చెల్లించు', 'भरा', 'পরিশোধ', 'ચૂકવો',
  ],
  expense: [
    'expense', 'expenses', 'spending', 'spend', 'kharch', 'kharcha', 'kitna kharch',
    'खर्च', 'खर्चा', 'ಖರ್ಚು', 'ವೆಚ್ಚ', 'செலவு', 'ఖర్చు', 'खर्च', 'খরচ', 'ખર્ચ',
  ],
  highest: [
    'highest', 'most', 'sabse zyada', 'sabse jyada', 'top category',
    'सबसे ज्यादा', 'ಅತಿ ಹೆಚ್ಚು', 'அதிகபட்சம்', 'అత్యధికం', 'सर्वाधिक', 'সর্বোচ্চ', 'સૌથી વધુ',
  ],
  paidBills: [
    'paid', 'cleared', 'bhar diya', 'ho gaya',
    'चुकाया', 'भरा हुआ', 'ಪಾವತಿಸಿದ', 'செலுத்திய', 'చెల్లించిన', 'भरलेले', 'পরিশোধিত', 'ચૂકવેલ',
  ],
  upcomingOwe: [
    'how much do i owe', 'total due', 'kitna dena hai', 'dena hai', 'amount due',
    'pending', 'unpaid', 'due', 'upcoming', 'overdue', 'baki', 'baaki', 'kab hai',
    'eshtu', 'irukku', 'entha', 'kiti', 'koto', 'ketlu',
    'बकाया', 'बाकी', 'देना है', 'ಬಾಕಿ', 'ಎಷ್ಟು', 'நிலுவை', 'எவ்வளவு', 'బాకీ', 'ఎంత', 'थकबाकी', 'किती', 'বকেয়া', 'কত', 'બાકી', 'કેટલું',
  ],
  billWord: [
    'bill', 'bills', 'बिल', 'ಬಿಲ್', 'பில்', 'బిల్లు', 'বিল', 'બિલ',
  ],
}

function hasAnyKeyword(text, list) {
  const lower = text.toLowerCase()
  return list.some(kw => lower.includes(kw))
}

function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`
}

function getLangMeta(code) {
  return SUPPORTED_LANGUAGES.find(l => l.code === code) || null
}

function cleanTranscript(raw) {
  if (typeof raw !== 'string') return ''
  return raw
    .trim()
    .replace(/[.,!?;:"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function isEmptyOrNoise(raw) {
  const cleaned = cleanTranscript(raw)
  if (!cleaned || cleaned.length < 2) return true
  const words = cleaned.toLowerCase().split(' ').filter(Boolean)
  if (words.length === 0) return true
  if (words.every(w => FILLER_WORDS.has(w))) return true
  return false
}

function extractAmounts(text) {
  const stripped = text
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
    .replace(/\b\d{1,2}:\d{2}\s*(?:am|pm)?\b/gi, ' ')
    .replace(/\b\d{1,2}\s*(?:am|pm)\b/gi, ' ')
  const matches = stripped.matchAll(/(?:₹|rs\.?|inr)?\s*(\d{2,7}(?:\.\d{1,2})?)/gi)
  const values = []
  for (const m of matches) {
    const num = Number(m[1])
    if (Number.isFinite(num) && num > 0 && !values.includes(num)) {
      values.push(num)
    }
  }
  return values
}

function hasExplicitDateOrTime(text) {
  const lower = text.toLowerCase()
  if (/\b\d{4}-\d{2}-\d{2}\b/.test(lower)) return true
  if (/\b(today|aaj|tomorrow|kal|आज|कल|ಇಂದು|ನಾಳೆ|இன்று|நாளை|ఈరోజు|రేపు|आज|उद्या|আজ|আগামীকাল|આજે|આવતીકાલે)\b/i.test(lower)) return true
  if (/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(lower)) return true
  return false
}

function extractDueDate(text) {
  const lower = text.toLowerCase()
  const isoMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/)
  if (isoMatch) return isoMatch[1]

  const ref = new Date(`${DEMO_REF_DATE}T00:00:00.000Z`)
  if (/\b(today|aaj)\b|आज|ಇಂದು|இன்று|ఈరోజు|আজ|આજે/i.test(lower)) {
    return ref.toISOString().slice(0, 10)
  }
  const tomorrow = new Date(ref.getTime() + 24 * 60 * 60 * 1000)
  return tomorrow.toISOString().slice(0, 10)
}

function extractDueTime(text) {
  const match = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i)
  if (!match) return '09:00'
  let hour = Number(match[1])
  const minute = match[2] ? Number(match[2]) : 0
  const meridiem = match[3]?.toLowerCase()
  if (meridiem === 'pm' && hour < 12) hour += 12
  if (meridiem === 'am' && hour === 12) hour = 0
  if (hour > 23 || minute > 59) return '09:00'
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function findMatchingBills(text, bills, entityBiller = null) {
  const lower = `${text} ${entityBiller || ''}`.toLowerCase()
  const matchedSet = new Map()

  for (const alias of BILL_ALIASES) {
    if (alias.keywords.some(kw => lower.includes(kw))) {
      for (const bill of bills) {
        const hay = `${bill.name} ${bill.provider} ${bill.category}`.toLowerCase()
        if (alias.matchers.some(m => hay.includes(m))) {
          matchedSet.set(bill.id, bill)
        }
      }
    }
  }

  if (matchedSet.size === 0) {
    for (const bill of bills) {
      const nameWords = `${bill.name} ${bill.provider}`
        .toLowerCase()
        .split(/\s+/)
        .filter(w => w.length > 2 && !MATCH_STOP_WORDS.has(w))
      if (nameWords.some(w => lower.includes(w))) {
        matchedSet.set(bill.id, bill)
      }
    }
  }

  return Array.from(matchedSet.values())
}

function extractLastSubject(conversationHistory, bills) {
  if (!Array.isArray(conversationHistory) || conversationHistory.length === 0) {
    return { bill: null, category: null }
  }
  for (let i = conversationHistory.length - 1; i >= 0; i -= 1) {
    const turn = conversationHistory[i]
    const text = String(turn?.text || '')
    const matchedBills = findMatchingBills(text, bills)
    if (matchedBills.length === 1) {
      return { bill: matchedBills[0], category: matchedBills[0].category }
    }
    const lower = text.toLowerCase()
    const cat = EXPENSE_CATEGORIES.find(c => lower.includes(c))
    if (cat) {
      return { bill: null, category: cat }
    }
  }
  return { bill: null, category: null }
}

function computeExpenseStats(expenses, bills) {
  const expensesTotal = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
  const paidBillsTotal = bills
    .filter(b => b.status === 'paid')
    .reduce((sum, b) => sum + (Number(b.amount) || 0), 0)
  const totalMonthlyExpenses = expensesTotal + paidBillsTotal

  const categoryMap = new Map()
  for (const exp of expenses) {
    const cat = exp.category || 'other'
    const entry = categoryMap.get(cat) || { category: cat, amount: 0, count: 0 }
    entry.amount += Number(exp.amount) || 0
    entry.count += 1
    categoryMap.set(cat, entry)
  }
  const byCategory = Array.from(categoryMap.values()).sort((a, b) => b.amount - a.amount)

  return { expensesTotal, paidBillsTotal, totalMonthlyExpenses, byCategory }
}

function detectLocalIntent(text, bills, lastSubject) {
  const lower = text.toLowerCase()
  const hasPronounFollowUp = /\b(it|that|this bill|that bill)\b/i.test(lower)

  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.cancel)) {
    return 'payment_cancel'
  }

  if (
    (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.whyIncrease) &&
      (hasAnyKeyword(text, ['increase', 'badh', 'jyada', 'zyada', 'high', 'higher', 'बढ़', 'ज्यादा', 'ಹೆಚ್ಚು', 'அதிகம்', 'పెరిగింది', 'वाढले', 'বেড়েছে', 'વધ્યું']) ||
        hasPronounFollowUp ||
        findMatchingBills(text, bills).length > 0))
  ) {
    return 'explain_bill_increase'
  }

  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.compare)) {
    return lower.includes('how much more') || lower.includes('spending increase')
      ? 'explain_spending_change'
      : 'expense_compare'
  }

  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.priority)) {
    return 'explain_priority_bill'
  }

  if (/\b(when should i pay|when is it due|due date)\b/i.test(lower) && (hasPronounFollowUp || findMatchingBills(text, bills).length > 0)) {
    return 'bill_query'
  }

  if (/\b(i paid|already paid|can you check)\b/i.test(lower) && findMatchingBills(text, bills).length > 0) {
    return 'bill_query'
  }

  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.reminderDone) && hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.remind)) {
    return 'reminder_complete'
  }
  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.reminderList)) {
    return 'reminder_list'
  }
  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.remind)) {
    return 'reminder_create'
  }

  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.pay)) {
    if (/\b(all|all my)\b/i.test(lower) && /\b(pending|unpaid|bills)\b/i.test(lower)) {
      return 'bills_upcoming'
    }
    if (hasPronounFollowUp && lastSubject?.bill) {
      return 'payment_initiate'
    }
    return 'payment_initiate'
  }

  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.highest)) {
    return 'expense_highest'
  }
  if (EXPENSE_CATEGORIES.some(cat => lower.includes(cat)) || /\b(category|categories|breakdown)\b/i.test(lower)) {
    return 'expense_category'
  }
  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.expense)) {
    return 'expense_total'
  }

  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.paidBills) && hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.billWord)) {
    return 'bills_paid'
  }
  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.upcomingOwe)) {
    const specific = findMatchingBills(text, bills)
    return specific.length > 0 ? 'bill_query' : 'bills_upcoming'
  }
  if (findMatchingBills(text, bills).length > 0) {
    return 'bill_query'
  }
  if (hasAnyKeyword(text, MULTILINGUAL_KEYWORDS.billWord)) {
    return 'bills_upcoming'
  }

  return 'unknown'
}

function buildReminderTitle(text, matchedBills) {
  if (matchedBills.length === 1) {
    return `Pay ${matchedBills[0].name}`
  }
  const cleaned = text
    .replace(/\b(remind me to|remind me|set a reminder|set reminder|reminder|yaad dilana|lagao|kal|tomorrow|today|aaj|please)\b/gi, '')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, '')
    .replace(/\b(?:at\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned.length >= 3 ? cleaned : ''
}

function localizeMessage(lang, key, p = {}) {
  const templates = {
    empty: {
      en: 'I could not hear anything clearly. Please tap the mic and speak again, or type your request below.',
      hi: 'मुझे स्पष्ट सुनाई नहीं दिया। कृपया माइक दबाकर फिर बोलें या नीचे लिखें।',
      kn: 'ನನಗೆ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ ಒತ್ತಿ ಮತ್ತೆ ಮಾತನಾಡಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
      ta: 'எனக்கு தெளிவாகக் கேட்கவில்லை. தயவுசெய்து மைக்கைத் தட்டி மீண்டும் பேசவும் அல்லது கீழே தட்டச்சு செய்யவும்.',
      te: 'నాకు స్పష్టంగా వినిపించలేదు. దయచేసి మైక్ నొక్కి మళ్లీ మాట్లాడండి లేదా క్రింద టైప్ చేయండి.',
      mr: 'मला स्पष्ट ऐकू आले नाही. कृपया माइक दाबून पुन्हा बोला किंवा खाली टाइप करा.',
      bn: 'আমি স্পষ্ট শুনতে পাইনি। অনুগ্রহ করে মাইকে ট্যাপ করে আবার বলুন বা নিচে লিখুন।',
      gu: 'મને સ્પષ્ટ સંભળાયું નહીં. કૃપા કરીને માઇક દબાવીને ફરી બોલો અથવા નીચે ટાઇપ કરો.',
    },
    bill_query: {
      en: `Your ${p.name} (${p.provider}) is ${p.amount}, currently ${p.status}, due on ${p.dueDate}.`,
      hi: `आपका ${p.name} (${p.provider}) ${p.amount} है, स्थिति: ${p.status}, देय तिथि: ${p.dueDate}।`,
      kn: `ನಿಮ್ಮ ${p.name} (${p.provider}) ${p.amount} ಆಗಿದೆ, ಸ್ಥಿತಿ: ${p.status}, ಕೊನೆಯ ದಿನಾಂಕ: ${p.dueDate}.`,
      ta: `உங்கள் ${p.name} (${p.provider}) ${p.amount}, நிலை: ${p.status}, கடைசி தேதி: ${p.dueDate}.`,
      te: `మీ ${p.name} (${p.provider}) ${p.amount}, స్థితి: ${p.status}, చివరి తేదీ: ${p.dueDate}.`,
      mr: `तुमचे ${p.name} (${p.provider}) ${p.amount} आहे, स्थिती: ${p.status}, देय तारीख: ${p.dueDate}.`,
      bn: `আপনার ${p.name} (${p.provider}) ${p.amount}, অবস্থা: ${p.status}, শেষ তারিখ: ${p.dueDate}।`,
      gu: `તમારું ${p.name} (${p.provider}) ${p.amount} છે, સ્થિતિ: ${p.status}, છેલ્લી તારીખ: ${p.dueDate}.`,
    },
    bills_upcoming: {
      en: `You owe ${p.total} across ${p.count} unpaid bills${p.breakdown}: ${p.summary}.`,
      hi: `आपके ${p.count} बकाया बिलों की कुल राशि ${p.total} है${p.breakdown}: ${p.summary}।`,
      kn: `ನಿಮ್ಮ ${p.count} ಬಾಕಿ ಬಿಲ್‌ಗಳ ಒಟ್ಟು ಮೊತ್ತ ${p.total}${p.breakdown}: ${p.summary}.`,
      ta: `உங்கள் ${p.count} நிலுவை பில்களின் மொத்த தொகை ${p.total}${p.breakdown}: ${p.summary}.`,
      te: `మీ ${p.count} బకాయి బిల్లుల మొత్తం ${p.total}${p.breakdown}: ${p.summary}.`,
      mr: `तुमच्या ${p.count} थकीत बिलांची एकूण रक्कम ${p.total} आहे${p.breakdown}: ${p.summary}.`,
      bn: `আপনার ${p.count}টি বকেয়া বিলের মোট পরিমাণ ${p.total}${p.breakdown}: ${p.summary}।`,
      gu: `તમારા ${p.count} બાકી બિલોની કુલ રકમ ${p.total} છે${p.breakdown}: ${p.summary}.`,
    },
    expense_total: {
      en: `Your total monthly spending is ${p.total} out of your ${p.budget} budget. Remaining: ${p.remaining}.`,
      hi: `इस महीने आपका कुल खर्च ${p.budget} बजट में से ${p.total} है। शेष: ${p.remaining}।`,
      kn: `ಈ ತಿಂಗಳು ನಿಮ್ಮ ಒಟ್ಟು ವೆಚ್ಚ ${p.budget} ಬಜೆಟ್‌ನಲ್ಲಿ ${p.total} ಆಗಿದೆ. ಉಳಿದಿರುವುದು: ${p.remaining}.`,
      ta: `இந்த மாதம் உங்கள் மொத்த செலவு ${p.budget} பட்ஜெட்டில் ${p.total}. மீதம்: ${p.remaining}.`,
      te: `ఈ నెలలో మీ మొత్తం ఖర్చు ${p.budget} బడ్జెట్‌లో ${p.total}. మిగిలినది: ${p.remaining}.`,
      mr: `या महिन्यात तुमचा एकूण खर्च ${p.budget} बजेटपैकी ${p.total} आहे. शिल्लक: ${p.remaining}.`,
      bn: `এই মাসে আপনার মোট খরচ ${p.budget} বাজেটের মধ্যে ${p.total}। বাকি: ${p.remaining}।`,
      gu: `આ મહિને તમારો કુલ ખર્ચ ${p.budget} બજેટમાંથી ${p.total} છે. બાકી: ${p.remaining}.`,
    },
    explain_bill_increase: {
      en: `Your current ${p.name} (${p.provider}) is ${p.current}, which is ${p.diff} (${p.pct}%) ${p.dir} than your previous payment of ${p.prev} on ${p.prevDate}.`,
      hi: `आपका वर्तमान ${p.name} (${p.provider}) ${p.current} है, जो ${p.prevDate} के पिछले भुगतान ${p.prev} से ${p.diff} (${p.pct}%) अधिक है।`,
      kn: `ನಿಮ್ಮ ಪ್ರಸ್ತುತ ${p.name} (${p.provider}) ${p.current} ಆಗಿದ್ದು, ${p.prevDate} ರ ಹಿಂದಿನ ಪಾವತಿ ${p.prev} ಗಿಂತ ${p.diff} (${p.pct}%) ಹೆಚ್ಚಾಗಿದೆ.`,
      ta: `உங்கள் தற்போதைய ${p.name} (${p.provider}) ${p.current}, இது ${p.prevDate} அன்று செலுத்திய ${p.prev}-ஐ விட ${p.diff} (${p.pct}%) அதிகம்.`,
      te: `మీ ప్రస్తుత ${p.name} (${p.provider}) ${p.current}, ఇది ${p.prevDate} నాటి మునుపటి చెల్లింపు ${p.prev} కంటే ${p.diff} (${p.pct}%) ఎక్కువ.`,
      mr: `तुमचे सध्याचे ${p.name} (${p.provider}) ${p.current} आहे, जे ${p.prevDate} च्या मागील पेमेंट ${p.prev} पेक्षा ${p.diff} (${p.pct}%) जास्त आहे.`,
      bn: `আপনার বর্তমান ${p.name} (${p.provider}) ${p.current}, যা ${p.prevDate}-এর আগের পেমেন্ট ${p.prev}-এর চেয়ে ${p.diff} (${p.pct}%) বেশি।`,
      gu: `તમારું વર્તમાન ${p.name} (${p.provider}) ${p.current} છે, જે ${p.prevDate} ના અગાઉના ચુકવણા ${p.prev} કરતાં ${p.diff} (${p.pct}%) વધુ છે.`,
    },
    reminder_create: {
      en: `Done! I set a reminder for "${p.title}" on ${p.dueDate} at ${p.dueTime}.`,
      hi: `हो गया! मैंने "${p.title}" के लिए ${p.dueDate} को ${p.dueTime} बजे का रिमाइंडर सेट कर दिया है।`,
      kn: `ಸರಿ! "${p.title}" ಗಾಗಿ ${p.dueDate} ರಂದು ${p.dueTime} ಕ್ಕೆ ಜ್ಞಾಪನೆ ಸೆಟ್ ಮಾಡಲಾಗಿದೆ.`,
      ta: `முடிந்தது! "${p.title}" க்கான நினைவூட்டல் ${p.dueDate} அன்று ${p.dueTime} மணிக்கு அமைக்கப்பட்டது.`,
      te: `పూర్తయింది! "${p.title}" కోసం ${p.dueDate} న ${p.dueTime} కు రిమైండర్ సెట్ చేయబడింది.`,
      mr: `पूर्ण झाले! "${p.title}" साठी ${p.dueDate} रोजी ${p.dueTime} वाजता रिमाइंडर सेट केले आहे.`,
      bn: `সম্পন্ন! "${p.title}"-এর জন্য ${p.dueDate} তারিখে ${p.dueTime}-এ রিমাইন্ডার সেট করা হয়েছে।`,
      gu: `થઈ ગયું! "${p.title}" માટે ${p.dueDate} ના રોજ ${p.dueTime} વાગ્યે રિમાઇન્ડર સેટ કર્યું છે.`,
    },
    reminder_list: {
      en: `You have ${p.count} active reminder(s): ${p.list}.`,
      hi: `आपके ${p.count} सक्रिय रिमाइंडर हैं: ${p.list}।`,
      kn: `ನಿಮ್ಮಲ್ಲಿ ${p.count} ಸಕ್ರಿಯ ಜ್ಞಾಪನೆಗಳಿವೆ: ${p.list}.`,
      ta: `உங்களிடம் ${p.count} செயலில் உள்ள நினைவூட்டல்கள் உள்ளன: ${p.list}.`,
      te: `మీకు ${p.count} యాక్టివ్ రిమైండర్(లు) ఉన్నాయి: ${p.list}.`,
      mr: `तुमचे ${p.count} सक्रिय रिमाइंडर आहेत: ${p.list}.`,
      bn: `আপনার ${p.count}টি সক্রিয় রিমাইন্ডার রয়েছে: ${p.list}।`,
      gu: `તમારા ${p.count} સક્રિય રિમાઇન્ડર છે: ${p.list}.`,
    },
    payment_initiate: {
      en: `I found your ${p.name} from ${p.biller} for ${p.amount} due on ${p.dueDate}. Please confirm the simulated payment in the modal.`,
      hi: `मुझे ${p.biller} का आपका ${p.name} (${p.amount}, देय तिथि ${p.dueDate}) मिला है। कृपया मॉडल में सिम्युलेटेड भुगतान की पुष्टि करें।`,
      kn: `${p.biller} ನಿಂದ ನಿಮ್ಮ ${p.name} (${p.amount}, ಕೊನೆಯ ದಿನಾಂಕ ${p.dueDate}) ಕಂಡುಬಂದಿದೆ. ದಯವಿಟ್ಟು ಸಿಮ್ಯುಲೇಟೆಡ್ ಪಾವತಿಯನ್ನು ದೃಢೀಕರಿಸಿ.`,
      ta: `${p.biller} வழங்கும் உங்கள் ${p.name} (${p.amount}, கடைசி தேதி ${p.dueDate}) கிடைத்தது. தயவுசெய்து மாதிரி கட்டணத்தை உறுதிப்படுத்தவும்.`,
      te: `${p.biller} నుండి మీ ${p.name} (${p.amount}, చివరి తేదీ ${p.dueDate}) కనుగొనబడింది. దయచేసి సిమ్యులేటెడ్ చెల్లింపును నిర్ధారించండి.`,
      mr: `${p.biller} चे तुमचे ${p.name} (${p.amount}, देय तारीख ${p.dueDate}) सापडले आहे. कृपया सिम्युलेटेड पेमेंटची पुष्टी करा.`,
      bn: `${p.biller}-এর আপনার ${p.name} (${p.amount}, শেষ তারিখ ${p.dueDate}) পাওয়া গেছে। অনুগ্রহ করে সিমুলেটেড পেমেন্ট নিশ্চিত করুন।`,
      gu: `${p.biller} નું તમારું ${p.name} (${p.amount}, છેલ્લી તારીખ ${p.dueDate}) મળ્યું છે. કૃપા કરીને સિમ્યુલેટેડ ચુકવણીની પુષ્ટિ કરો.`,
    },
    payment_cancel: {
      en: 'Payment cancelled. No changes were made to your bills.',
      hi: 'भुगतान रद्द कर दिया गया। आपके बिलों में कोई बदलाव नहीं हुआ है।',
      kn: 'ಪಾವತಿ ರದ್ದುಗೊಂಡಿದೆ. ನಿಮ್ಮ ಬಿಲ್‌ಗಳಲ್ಲಿ ಯಾವುದೇ ಬದಲಾವಣೆ ಮಾಡಲಾಗಿಲ್ಲ.',
      ta: 'கட்டணம் ரத்து செய்யப்பட்டது. உங்கள் பில்களில் எந்த மாற்றமும் இல்லை.',
      te: 'చెల్లింపు రద్దు చేయబడింది. మీ బిల్లులలో ఎటువంటి మార్పులు చేయబడలేదు.',
      mr: 'पेमेंट रद्द केले आहे. तुमच्या बिलांमध्ये कोणताही बदल केलेला नाही.',
      bn: 'পেমেন্ট বাতিল করা হয়েছে। আপনার বিলে কোনো পরিবর্তন করা হয়নি।',
      gu: 'ચુકવણી રદ કરવામાં આવી છે. તમારા બિલોમાં કોઈ ફેરફાર થયો નથી.',
    },
    unknown: {
      en: 'I can help you check pending bills, track monthly expenses, set reminders, or initiate a simulated bill payment. What would you like to do?',
      hi: 'मैं आपके बकाया बिल, मासिक खर्च, रिमाइंडर सेट करने और सिम्युलेटेड बिल भुगतान में मदद कर सकता हूँ। आप क्या करना चाहेंगे?',
      kn: 'ಬಾಕಿ ಬಿಲ್‌ಗಳು, ಮಾಸಿಕ ವೆಚ್ಚಗಳು, ಜ್ಞಾಪನೆಗಳು ಮತ್ತು ಸಿಮ್ಯುಲೇಟೆಡ್ ಬಿಲ್ ಪಾವತಿಯಲ್ಲಿ ನಾನು ನಿಮಗೆ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ನೀವು ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?',
      ta: 'நிலுவை பில்கள், மாதாந்திர செலவுகள், நினைவூட்டல்கள் மற்றும் மாதிரி பில் கட்டணத்தில் நான் உதவ முடியும். என்ன செய்ய விரும்புகிறீர்கள்?',
      te: 'బకాయి బిల్లులు, నెలవారీ ఖర్చులు, రిమైండర్‌లు మరియు సిమ్యులేటెడ్ బిల్లు చెల్లింపులో నేను సహాయం చేయగలను. మీరు ఏమి చేయాలనుకుంటున్నారు?',
      mr: 'मी थकीत बिले, मासिक खर्च, रिमाइंडर आणि सिम्युलेटेड बिल पेमेंटमध्ये मदत करू शकतो. तुम्हाला काय करायचे आहे?',
      bn: 'আমি বকেয়া বিল, মাসিক খরচ, রিমাইন্ডার এবং সিমুলেটেড বিল পেমেন্টে সাহায্য করতে পারি। আপনি কী করতে চান?',
      gu: 'હું બાકી બિલો, માસિક ખર્ચ, રિમાઇન્ડર અને સિમ્યુલેટેડ બિલ ચુકવણીમાં મદદ કરી શકું છું. તમે શું કરવા માંગો છો?',
    },
  }
  const bucket = templates[key]
  if (!bucket) return ''
  return bucket[lang] || bucket.en
}

export async function processVoiceCommand({ transcript, language = 'en', conversationHistory = [] }) {
  const requestedLangMeta = getLangMeta(language)
  const unsupportedLanguage = !requestedLangMeta
  const effectiveLang = requestedLangMeta ? requestedLangMeta.code : 'en'
  const speechCode = requestedLangMeta ? requestedLangMeta.speechCode : 'en-IN'
  const storageMode = getStorageMode()

  if (isEmptyOrNoise(transcript)) {
    return {
      transcript: typeof transcript === 'string' ? transcript : '',
      language: effectiveLang,
      speechCode,
      intent: 'empty',
      entities: {},
      response: localizeMessage(effectiveLang, 'empty'),
      proposedAction: null,
      needsClarification: true,
      followUpSuggestions: [
        'What are my pending bills?',
        'How much did I spend this month?',
        'Pay my electricity bill',
      ],
      data: null,
      aiMode: 'local-parser',
      aiModel: null,
      fallbackReason: null,
      storageMode,
    }
  }

  const [bills, expenses, reminders, payments, prefs] = await Promise.all([
    listItems('bills'),
    listItems('expenses'),
    listItems('reminders'),
    listItems('payments'),
    getItem('preferences', 'default'),
  ])

  const monthlyBudget = Number(prefs?.monthlyBudget) > 0 ? Number(prefs.monthlyBudget) : DEFAULT_MONTHLY_BUDGET
  const lastSubject = extractLastSubject(conversationHistory, bills)
  const stats = computeExpenseStats(expenses, bills)
  const contextSummary = {
    referenceDate: DEMO_REF_DATE,
    bills: bills.map(b => ({
      id: b.id,
      name: b.name,
      provider: b.provider,
      category: b.category,
      amount: b.amount,
      dueDate: b.dueDate,
      status: b.status,
    })),
    expenseSummary: {
      expensesOnlyTotal: stats.expensesTotal,
      totalMonthlyExpenses: stats.totalMonthlyExpenses,
      monthlyBudget,
      previousMonth: { month: PREV_MONTH_LABEL, amount: PREV_MONTH_TOTAL },
      byCategory: stats.byCategory,
    },
    reminders: reminders.map(r => ({
      id: r.id,
      title: r.title,
      dueDate: r.dueDate,
      dueTime: r.dueTime,
      done: r.done,
      priority: r.priority,
    })),
    recentPayments: payments.slice(0, 5).map(p => ({
      biller: p.biller,
      name: p.name,
      amount: p.amount,
      paymentDate: p.paymentDate,
    })),
    lastSubject: lastSubject.bill ? lastSubject.bill.name : lastSubject.category,
  }

  const geminiOutcome = await generateStructuredIntent({
    transcript,
    language: effectiveLang,
    contextSummary,
    conversationHistory,
  })
  const geminiResult = geminiOutcome.result
  const validGeminiIntent = geminiResult && ALLOWED_INTENTS.includes(geminiResult.intent) ? geminiResult.intent : null

  const localIntent = detectLocalIntent(transcript, bills, lastSubject)
  const intent = localIntent !== 'unknown' ? localIntent : (validGeminiIntent || 'unknown')
  const aiMode = geminiResult ? 'gemini' : 'local-parser'
  const aiModel = geminiResult ? geminiOutcome.model : null
  const fallbackReason = geminiResult ? null : geminiOutcome.errorReason
  const entities = geminiResult?.entities || {}

  const effectiveEntityBiller =
    entities.biller ||
    entities.followUpSubject ||
    (/\b(it|that|this bill|that bill)\b/i.test(transcript) && lastSubject.bill ? lastSubject.bill.name : null)

  const spokenAmounts = extractAmounts(transcript)
  let response = ''
  let proposedAction = null
  let needsClarification = false
  let followUpSuggestions = []
  let data = null

  switch (intent) {
    case 'bill_query': {
      const matched = findMatchingBills(transcript, bills, effectiveEntityBiller)
      if (matched.length === 1) {
        const b = matched[0]
        if (/\b(i paid|already paid|can you check)\b/i.test(transcript.toLowerCase())) {
          response = b.status === 'paid'
            ? `Yes, your ${b.name} (${formatINR(b.amount)}) is marked as paid.`
            : `I checked your records: your ${b.name} (${b.provider || b.category}) of ${formatINR(b.amount)} is still ${b.status} (due ${b.dueDate}), not marked paid yet.`
        } else {
          response = localizeMessage(effectiveLang, 'bill_query', {
            name: b.name,
            provider: b.provider || b.category,
            amount: formatINR(b.amount),
            status: b.status,
            dueDate: b.dueDate,
          })
        }
        data = b
        followUpSuggestions = b.status !== 'paid'
          ? [`Pay ${b.name}`, `Remind me about ${b.name}`, 'Show all pending bills']
          : ['Show all pending bills', 'Show payment history']
      } else if (matched.length > 1) {
        const list = matched.map(b => `${b.name} (${formatINR(b.amount)}, ${b.status})`).join('; ')
        response = `I found multiple matching bills: ${list}. Which one would you like details for?`
        needsClarification = true
        data = matched
        followUpSuggestions = matched.slice(0, 3).map(b => `Check ${b.name}`)
      } else {
        response = 'I could not find that specific bill. You can ask for Electricity, Jio Fiber, Mobile Recharge, Gas, DTH, or Water bill.'
        needsClarification = true
        followUpSuggestions = ['Show pending bills', 'Check electricity bill']
      }
      break
    }

    case 'bills_upcoming': {
      const unpaid = bills.filter(b => b.status !== 'paid').sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
      if (unpaid.length === 0) {
        response = 'Great news! You have no pending or upcoming bills right now.'
        followUpSuggestions = ['Show paid bills', 'How much did I spend this month?']
      } else {
        const total = unpaid.reduce((s, b) => s + Number(b.amount || 0), 0)
        const overdueCount = unpaid.filter(b => b.status === 'overdue').length
        const pendingCount = unpaid.filter(b => b.status === 'pending').length
        const upcomingCount = unpaid.filter(b => b.status === 'upcoming').length
        const breakdownParts = [
          overdueCount ? `${overdueCount} overdue` : null,
          pendingCount ? `${pendingCount} pending` : null,
          upcomingCount ? `${upcomingCount} upcoming` : null,
        ].filter(Boolean)
        const breakdownText = breakdownParts.length ? ` (${breakdownParts.join(', ')})` : ''
        const summary = unpaid.map(b => `${b.name} ${formatINR(b.amount)} (${b.status}, due ${b.dueDate})`).join('; ')
        if (/\b(pay|all)\b/i.test(transcript.toLowerCase()) && /\b(all|tomorrow)\b/i.test(transcript.toLowerCase())) {
          response = `You owe ${formatINR(total)} across ${unpaid.length} unpaid bills${breakdownText}: ${summary}. Payments are confirmed one bill at a time — would you like to start with ${unpaid[0].name} or set a reminder for tomorrow?`
        } else {
          response = localizeMessage(effectiveLang, 'bills_upcoming', {
            total: formatINR(total),
            count: unpaid.length,
            breakdown: breakdownText,
            summary,
          })
        }
        data = unpaid
        followUpSuggestions = ['Which bill should I pay first?', `Pay ${unpaid[0].name}`]
      }
      break
    }

    case 'bills_paid': {
      const paid = bills.filter(b => b.status === 'paid')
      if (paid.length === 0) {
        response = 'No bills are marked as paid yet this cycle.'
        followUpSuggestions = ['Show pending bills']
      } else {
        const summary = paid.map(b => `${b.name} (${formatINR(b.amount)})`).join(', ')
        response = `You have ${paid.length} paid bill(s): ${summary}.`
        data = paid
        followUpSuggestions = ['Show pending bills', 'How much did I spend this month?']
      }
      break
    }

    case 'expense_total': {
      const remaining = Math.max(0, monthlyBudget - stats.totalMonthlyExpenses)
      response = localizeMessage(effectiveLang, 'expense_total', {
        total: formatINR(stats.totalMonthlyExpenses),
        budget: formatINR(monthlyBudget),
        remaining: formatINR(remaining),
      })
      data = stats
      followUpSuggestions = ['Which category is highest?', 'Compare with last month']
      break
    }

    case 'expense_category': {
      const lower = transcript.toLowerCase()
      const matchedCat = EXPENSE_CATEGORIES.find(c => lower.includes(c)) || entities.category
      if (matchedCat) {
        const found = stats.byCategory.find(c => c.category.toLowerCase() === matchedCat.toLowerCase())
        if (found) {
          response = `You spent ${formatINR(found.amount)} on ${found.category} across ${found.count} transaction(s) this month.`
          data = found
        } else {
          response = `You have no recorded expenses in the ${matchedCat} category this month.`
        }
      } else {
        const breakdown = stats.byCategory.map(c => `${c.category}: ${formatINR(c.amount)}`).join(', ')
        response = `Here is your expense breakdown by category: ${breakdown || 'No expenses recorded yet'}.`
        data = stats.byCategory
      }
      followUpSuggestions = ['Which category is highest?', 'What is my total expense?']
      break
    }

    case 'expense_compare':
    case 'explain_spending_change': {
      const diff = stats.totalMonthlyExpenses - PREV_MONTH_TOTAL
      const pct = PREV_MONTH_TOTAL > 0 ? Math.abs((diff / PREV_MONTH_TOTAL) * 100).toFixed(1) : '0.0'
      if (diff > 0) {
        response = `You spent ${formatINR(stats.totalMonthlyExpenses)} this month compared to ${formatINR(PREV_MONTH_TOTAL)} in ${PREV_MONTH_LABEL} — that is ${formatINR(diff)} (${pct}%) more.`
      } else if (diff < 0) {
        response = `You spent ${formatINR(stats.totalMonthlyExpenses)} this month compared to ${formatINR(PREV_MONTH_TOTAL)} in ${PREV_MONTH_LABEL} — you saved ${formatINR(Math.abs(diff))} (${pct}%) compared to last month.`
      } else {
        response = `Your spending this month (${formatINR(stats.totalMonthlyExpenses)}) is the same as ${PREV_MONTH_LABEL}.`
      }
      data = { current: stats.totalMonthlyExpenses, previous: PREV_MONTH_TOTAL, diff }
      followUpSuggestions = ['Which category is highest?', 'Show pending bills']
      break
    }

    case 'expense_highest': {
      if (stats.byCategory.length === 0) {
        response = 'You do not have any recorded expenses yet.'
      } else {
        const top = stats.byCategory[0]
        response = `Your highest spending category is ${top.category} at ${formatINR(top.amount)} (${top.count} transaction(s)).`
        data = top
      }
      followUpSuggestions = ['Compare with last month', 'What is my total expense?']
      break
    }

    case 'reminder_create': {
      if (spokenAmounts.length > 1) {
        response = `You mentioned multiple amounts (${spokenAmounts.map(formatINR).join(' and ')}). Please confirm the exact amount for the reminder.`
        needsClarification = true
        break
      }
      const matchedBills = findMatchingBills(transcript, bills, effectiveEntityBiller)
      const title = entities.reminderTitle || buildReminderTitle(transcript, matchedBills)
      if (!title) {
        response = 'What should I remind you about and for which date?'
        needsClarification = true
        followUpSuggestions = ['Remind me to pay electricity bill tomorrow', 'Show my reminders']
        break
      }
      if (!hasExplicitDateOrTime(transcript) && !entities.dueDate) {
        response = `When should I set the reminder for "${title}"? Please specify a date or say today or tomorrow.`
        needsClarification = true
        followUpSuggestions = [`Remind me to ${title} tomorrow`, `Remind me to ${title} today`]
        break
      }
      const dueDate = entities.dueDate || extractDueDate(transcript)
      const dueTime = entities.dueTime || extractDueTime(transcript)
      const created = await createItem('reminders', {
        title,
        billId: matchedBills[0]?.id || null,
        billName: matchedBills[0]?.name || '',
        dueDate,
        dueTime,
        priority: matchedBills[0]?.status === 'overdue' ? 'high' : 'medium',
        done: false,
      })
      response = localizeMessage(effectiveLang, 'reminder_create', {
        title: created.title,
        dueDate: created.dueDate,
        dueTime: created.dueTime,
      })
      data = created
      followUpSuggestions = ['Show my reminders', 'Show pending bills']
      break
    }

    case 'reminder_list': {
      const active = reminders.filter(r => !r.done).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
      if (active.length === 0) {
        response = 'You have no pending reminders.'
        followUpSuggestions = ['Remind me to pay electricity bill tomorrow']
      } else {
        const list = active.map(r => `${r.title} (${r.dueDate} at ${r.dueTime || '09:00'})`).join('; ')
        response = localizeMessage(effectiveLang, 'reminder_list', {
          count: active.length,
          list,
        })
        data = active
        followUpSuggestions = [`Mark ${active[0].title} reminder done`, 'Show pending bills']
      }
      break
    }

    case 'reminder_complete': {
      const active = reminders.filter(r => !r.done)
      const lower = transcript.toLowerCase()
      const matched = active.filter(r => {
        const hay = `${r.title} ${r.billName || ''}`.toLowerCase()
        const words = hay
          .split(/\s+/)
          .filter(w => w.length > 2 && !MATCH_STOP_WORDS.has(w))
        return words.some(w => lower.includes(w))
      })

      if (matched.length === 1) {
        const updated = await updateItem('reminders', matched[0].id, { done: true })
        response = `Marked reminder "${updated.title}" as completed.`
        data = updated
        followUpSuggestions = ['Show my reminders', 'Show pending bills']
      } else {
        const options = active.slice(0, 3).map(r => r.title).join(', ')
        response = active.length > 0
          ? `Which reminder should I mark done? Your active reminders are: ${options}.`
          : 'You have no active reminders to complete.'
        needsClarification = active.length > 0
        followUpSuggestions = active.slice(0, 3).map(r => `Complete ${r.title} reminder`)
      }
      break
    }

    case 'payment_initiate': {
      const matched = findMatchingBills(transcript, bills, effectiveEntityBiller)
      const unpaidMatched = matched.filter(b => b.status !== 'paid')

      if (matched.length === 1 && matched[0].status === 'paid') {
        response = `${matched[0].name} (${formatINR(matched[0].amount)}) is already paid.`
        data = matched[0]
        followUpSuggestions = ['Show pending bills', 'Show payment history']
        break
      }

      if (unpaidMatched.length !== 1) {
        const allUnpaid = bills.filter(b => b.status !== 'paid')
        const options = (unpaidMatched.length > 1 ? unpaidMatched : allUnpaid)
          .map(b => `${b.name} (${formatINR(b.amount)})`)
          .join(', ')
        response = options
          ? `Which bill would you like to pay? You have: ${options}.`
          : 'All your bills are already paid!'
        needsClarification = Boolean(options)
        followUpSuggestions = (unpaidMatched.length > 1 ? unpaidMatched : allUnpaid)
          .slice(0, 3)
          .map(b => `Pay ${b.name}`)
        break
      }

      const targetBill = unpaidMatched[0]
      if (spokenAmounts.length > 1) {
        response = `You mentioned multiple amounts (${spokenAmounts.map(formatINR).join(' and ')}). Your ${targetBill.name} (${targetBill.provider || targetBill.category}) is ${formatINR(targetBill.amount)}. Please confirm if you want to pay ${formatINR(targetBill.amount)}.`
        needsClarification = true
        data = targetBill
        followUpSuggestions = [`Pay ${targetBill.name}`, 'Cancel payment']
        break
      }
      if (spokenAmounts.length === 1 && Math.abs(spokenAmounts[0] - Number(targetBill.amount)) > 0.01) {
        response = `Your ${targetBill.name} (${targetBill.provider || targetBill.category}) is actually ${formatINR(targetBill.amount)}, not ${formatINR(spokenAmounts[0])}. Would you like to pay ${formatINR(targetBill.amount)} instead?`
        needsClarification = true
        data = targetBill
        followUpSuggestions = [`Pay ${targetBill.name}`, 'Cancel payment']
        break
      }

      response = localizeMessage(effectiveLang, 'payment_initiate', {
        name: targetBill.name,
        biller: targetBill.provider || targetBill.category,
        amount: formatINR(targetBill.amount),
        dueDate: targetBill.dueDate,
      })
      proposedAction = {
        type: 'confirm_payment',
        billId: targetBill.id,
        billName: targetBill.name,
        biller: targetBill.provider || targetBill.name,
        amount: Number(targetBill.amount),
        dueDate: targetBill.dueDate,
        requiresConfirmation: true,
      }
      data = targetBill
      followUpSuggestions = ['Cancel payment']
      break
    }

    case 'payment_cancel': {
      response = localizeMessage(effectiveLang, 'payment_cancel')
      proposedAction = null
      followUpSuggestions = ['Show pending bills', 'Which bill should I pay first?']
      break
    }

    case 'explain_bill_increase': {
      const targetBill = lastSubject.bill || bills.find(b => b.name.toLowerCase().includes('electricity'))
      const prevPayment = targetBill
        ? payments.find(p =>
            `${p.name} ${p.biller}`.toLowerCase().includes(targetBill.name.split(' ')[0].toLowerCase()) ||
            (p.category || '').toLowerCase() === (targetBill.category || '').toLowerCase()
          )
        : null
      if (targetBill && prevPayment) {
        const diff = Number(targetBill.amount) - Number(prevPayment.amount)
        const pct = prevPayment.amount > 0 ? ((diff / prevPayment.amount) * 100).toFixed(1) : '0.0'
        response = localizeMessage(effectiveLang, 'explain_bill_increase', {
          name: targetBill.name,
          provider: targetBill.provider || targetBill.category,
          current: formatINR(targetBill.amount),
          diff: formatINR(Math.abs(diff)),
          pct: Math.abs(Number(pct)),
          dir: diff >= 0 ? 'higher' : 'lower',
          prev: formatINR(prevPayment.amount),
          prevDate: prevPayment.paymentDate,
        })
        data = { current: targetBill, previous: prevPayment, diff }
      } else if (targetBill) {
        response = `Your current ${targetBill.name} is ${formatINR(targetBill.amount)}, and there is no earlier payment on record to compare against.`
      } else {
        response = 'I could not find that bill in your records.'
      }
      followUpSuggestions = targetBill ? [`Pay ${targetBill.name}`, 'Show pending bills'] : ['Show pending bills']
      break
    }

    case 'explain_priority_bill': {
      const unpaid = bills.filter(b => b.status !== 'paid')
      if (unpaid.length === 0) {
        response = 'All your bills are paid! Nothing requires immediate attention.'
      } else {
        const ranked = [...unpaid].sort((a, b) => {
          const aOverdue = a.status === 'overdue' ? 0 : 1
          const bOverdue = b.status === 'overdue' ? 0 : 1
          if (aOverdue !== bOverdue) return aOverdue - bOverdue
          return String(a.dueDate).localeCompare(String(b.dueDate))
        })
        const first = ranked[0]
        response = `You should pay ${first.name} (${formatINR(first.amount)}) first — it is ${first.status === 'overdue' ? 'overdue' : 'due soonest'} (due ${first.dueDate}).`
        data = ranked
        followUpSuggestions = [`Pay ${first.name}`, 'Show all pending bills']
      }
      break
    }

    default: {
      if (geminiResult?.responseText) {
        response = geminiResult.responseText
        needsClarification = geminiResult.needsClarification
      } else {
        response = localizeMessage(effectiveLang, 'unknown')
        needsClarification = true
      }
      followUpSuggestions = [
        'What are my pending bills?',
        'How much did I spend this month?',
        'Which bill should I pay first?',
      ]
      break
    }
  }

  if (
    geminiResult?.responseText &&
    !needsClarification &&
    !['payment_initiate', 'payment_cancel', 'reminder_create', 'reminder_complete'].includes(intent)
  ) {
    response = geminiResult.responseText
  }

  if (geminiResult?.followUpSuggestions?.length && followUpSuggestions.length === 0) {
    followUpSuggestions = geminiResult.followUpSuggestions
  }

  if (unsupportedLanguage) {
    response = `Language "${language}" is not supported yet, so I am replying in English. ${response}`
  }

  return {
    transcript,
    language: effectiveLang,
    speechCode,
    intent,
    entities,
    response,
    proposedAction,
    needsClarification,
    followUpSuggestions,
    data,
    aiMode,
    aiModel,
    fallbackReason,
    storageMode,
  }
}
