import React, { useState, useEffect } from 'react'
import { Zap } from 'lucide-react'
import clsx from 'clsx'
import { useApp, SUPPORTED_LANGUAGES } from '../../context/AppContext'

const LOCALIZED_SUGGESTIONS = {
  en: [
    'Show my pending bills',
    'How much do I owe?',
    'When is my electricity bill due?',
    'Why is my electricity bill higher this month?',
    'What is my total expense this month?',
    'Remind me about gas bill tomorrow',
    'Pay my electricity bill',
  ],
  hi: [
    'मेरे बकाया बिल दिखाओ',
    'मुझे कुल कितना देना है?',
    'बिजली का बिल कब तक भरना है?',
    'मेरा बिजली का बिल क्यों बढ़ा?',
    'इस महीने कितना खर्च हुआ?',
    'कल गैस बिल का रिमाइंडर लगाओ',
    'बिजली का बिल भरो',
  ],
  kn: [
    'ನನ್ನ ಬಾಕಿ ಬಿಲ್‌ಗಳನ್ನು ತೋರಿಸಿ',
    'ನಾನು ಎಷ್ಟು ಹಣ ಕೊಡಬೇಕು?',
    'ವಿದ್ಯುತ್ ಬಿಲ್ ಕೊನೆಯ ದಿನಾಂಕ ಯಾವಾಗ?',
    'ವಿದ್ಯುತ್ ಬಿಲ್ ಏಕೆ ಹೆಚ್ಚಾಗಿದೆ?',
    'ಈ ತಿಂಗಳ ಒಟ್ಟು ಖರ್ಚು ಎಷ್ಟು?',
    'ನಾಳೆ ಗ್ಯಾಸ್ ಬಿಲ್ ನೆನಪಿಸಿ',
    'ವಿದ್ಯುತ್ ಬಿಲ್ ಪಾವತಿಸಿ',
  ],
  ta: [
    'என் நிலுவை பில்களைக் காட்டு',
    'நான் மொத்தம் எவ்வளவு செலுத்த வேண்டும்?',
    'மின்சார பில் கடைசி தேதி எப்போது?',
    'மின்சார பில் ஏன் அதிகமானது?',
    'இந்த மாத மொத்த செலவு எவ்வளவு?',
    'நாளை கேஸ் பில் நினைவூட்டு',
    'மின்சார பில் செலுத்து',
  ],
  te: [
    'నా పెండింగ్ బిల్లులు చూపించు',
    'నేను మొత్తం ఎంత చెల్లించాలి?',
    'కరెంట్ బిల్లు చివరి తేదీ ఎప్పుడు?',
    'కరెంట్ బిల్లు ఎందుకు పెరిగింది?',
    'ఈ నెల మొత్తం ఖర్చు ఎంత?',
    'రేపు గ్యాస్ బిల్లు గుర్తు చేయి',
    'కరెంట్ బిల్లు చెల్లించు',
  ],
  mr: [
    'माझी थकीत बिले दाखवा',
    'मला एकूण किती द्यायचे आहेत?',
    'वीज बिलाची शेवटची तारीख कधी आहे?',
    'माझे वीज बिल का वाढले?',
    'या महिन्यात एकूण खर्च किती झाला?',
    'उद्या गॅस बिलाची आठवण करून द्या',
    'वीज बिल भरा',
  ],
  bn: [
    'আমার বাকি বিলগুলো দেখাও',
    'আমাকে মোট কত টাকা দিতে হবে?',
    'বিদ্যুৎ বিলের শেষ তারিখ কবে?',
    'আমার বিদ্যুৎ বিল কেন বেড়েছে?',
    'এই মাসে মোট খরচ কত হয়েছে?',
    'কাল গ্যাস বিলের রিমাইন্ডার দাও',
    'বিদ্যুৎ বিল পরিশোধ করো',
  ],
  gu: [
    'મારા બાકી બિલ બતાવો',
    'મારે કુલ કેટલા ચૂકવવાના છે?',
    'વીજળી બિલની છેલ્લી તારીખ ક્યારે છે?',
    'મારું વીજળી બિલ કેમ વધ્યું?',
    'આ મહિને કુલ ખર્ચ કેટલો થયો?',
    'કાલે ગેસ બિલનું રિમાઇન્ડર મૂકો',
    'વીજળી બિલ ભરો',
  ],
}

const CATEGORY_GROUPS = [
  {
    id: 'bills',
    label: 'Bills',
    items: [
      'Show my pending bills',
      'How much do I owe?',
      'When is my electricity bill due?',
    ],
  },
  {
    id: 'expenses',
    label: 'Expenses',
    items: [
      'What is my total expense this month?',
      'Compare this month with last month',
      'Which category is my highest spending?',
    ],
  },
  {
    id: 'reminders',
    label: 'Reminders',
    items: [
      'Remind me about gas bill tomorrow',
      'Show my upcoming reminders',
    ],
  },
  {
    id: 'payments',
    label: 'Payments',
    items: [
      'Pay my electricity bill',
      'Pay my water bill',
    ],
  },
  {
    id: 'explain',
    label: 'Explanations',
    items: [
      'Why is my electricity bill higher this month?',
      'Which bills are most urgent?',
    ],
  },
  {
    id: 'hinglish',
    label: 'Hinglish',
    items: [
      'Mere pending bills dikhao',
      'Mera pichle mahine se kitna zyada kharcha hua?',
      'Bijli ka bill bhar do',
      'Can I pay all my pending bills tomorrow?',
    ],
  },
]

export default function SuggestedCommands({ onSelect, disabled = false }) {
  const { language } = useApp()
  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === language)
  const langLabel =
    language === 'en' ? 'English (India)' : langMeta?.name || 'Selected Language'

  const [activeGroup, setActiveGroup] = useState('localized')

  useEffect(() => {
    setActiveGroup('localized')
  }, [language])

  const groups = [
    {
      id: 'localized',
      label: langLabel,
      items: LOCALIZED_SUGGESTIONS[language] || LOCALIZED_SUGGESTIONS.en,
    },
    ...CATEGORY_GROUPS,
  ]

  const currentGroup = groups.find((g) => g.id === activeGroup) || groups[0]

  return (
    <div className="w-full rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-semibold text-gray-800">Try saying or clicking</span>
        </div>

        <div className="flex flex-wrap gap-1">
          {groups.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => setActiveGroup(group.id)}
              className={clsx(
                'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
                activeGroup === group.id
                  ? 'bg-brand-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
              )}
            >
              {group.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {currentGroup.items.map((text, idx) => (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(text)}
            className="px-3 py-1.5 bg-gray-50 border border-gray-200 hover:border-brand-300 hover:bg-brand-50 text-xs sm:text-sm text-gray-700 hover:text-brand-700 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}
