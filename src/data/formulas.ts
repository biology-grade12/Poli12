import type { FormulaItem } from '../types/app';

export const FORMULAS: FormulaItem[] = [
  // Math
  {
    id: 'f-m1',
    subjectId: 'math',
    chapterId: 'math-c1',
    title: 'ئامانجی سێگۆشەیی بنەڕەتی',
    expression: '\\lim_{x \\to 0} \\frac{\\sin(ax)}{bx} = \\frac{a}{b}',
    description: 'بۆ دۆزینەوەی ئامانجی کەرتی سێگۆشەیی کاتێک $x$ لە سفر نزیک دەبێتەوە.',
  },
  {
    id: 'f-m2',
    subjectId: 'math',
    chapterId: 'math-c2',
    title: 'یاسای دابەشکردنی داتاشراو',
    expression: '\\left(\\frac{f}{g}\\right)\' = \\frac{f\' \\cdot g - f \\cdot g\'}{g^2}',
    description: 'داتاشراوی سەر جارانی ژێر کەم داتاشراوی ژێر جارانی سەر، دابەش بە دووجای ژێر.',
  },
  {
    id: 'f-m3',
    subjectId: 'math',
    chapterId: 'math-c2',
    title: 'یاسای زنجیرەیی',
    expression: '\\frac{dy}{dx} = \\frac{dy}{du} \\cdot \\frac{du}{dx}',
    description: 'بۆ داتاشینی نەخشەی تێکەڵ (ئاوێتە).',
  },
  {
    id: 'f-m4',
    subjectId: 'math',
    chapterId: 'math-c4',
    title: 'داتاشراوی لۆگاریتم و توان',
    expression: '\\frac{d}{dx}[\\ln(u)] = \\frac{u\'}{u}, \\qquad \\frac{d}{dx}[e^u] = u\' e^u',
    description: 'گرنگترین یاساکانی بەشی چوارەم بۆ نەخشەی سروشتی.',
  },
  {
    id: 'f-m5',
    subjectId: 'math',
    chapterId: 'math-c5',
    title: 'تیۆری بنەڕەتیی هەژمارکاری',
    expression: '\\int_a^b f(x)\\,dx = F(b) - F(a)',
    description: 'بۆ هەژمارکردنی بەهای تەواوکاری دیار لەسەر ماوەی $[a, b]$.',
  },
  {
    id: 'f-m6',
    subjectId: 'math',
    chapterId: 'math-c4',
    title: 'داتاشراوی نەخشەی سێگۆشەیی پێچەوانە',
    expression: '\\frac{d}{dx}[\\arcsin(u)] = \\frac{u\'}{\\sqrt{1-u^2}}, \\qquad \\frac{d}{dx}[\\arctan(u)] = \\frac{u\'}{1+u^2}',
    description: 'تەنها بۆ بەهاکانی ناو بواری پێناسەکراو.',
  },

  // Physics
  {
    id: 'f-p1',
    subjectId: 'physics',
    chapterId: 'phy-c1',
    title: 'چەقەتاودان و چەقەهێز',
    expression: 'a_c = \\frac{v^2}{r} = r\\omega^2, \\qquad F_c = m\\frac{v^2}{r}',
    description: 'بۆ جووڵەی بازنەیی بە نیوەتیرەی $r$ و خێرایی لێکەوتەی $v$.',
  },
  {
    id: 'f-p2',
    subjectId: 'physics',
    chapterId: 'phy-c2',
    title: 'زەبری هێز',
    expression: '\\tau = F d \\sin\\theta = I\\alpha',
    description: 'هاوسەنگی خولانەوە کاتێک $\\sum\\tau = 0$.',
  },
  {
    id: 'f-p3',
    subjectId: 'physics',
    chapterId: 'phy-c3',
    title: 'ماوەی کاتی پەندۆڵی سادە',
    expression: 'T = 2\\pi\\sqrt{\\frac{L}{g}}',
    description: 'لە گۆشەی بچووکدا پشت بە بارستایی نابەستێت.',
  },
  {
    id: 'f-p4',
    subjectId: 'physics',
    chapterId: 'phy-c4',
    title: 'توندی دەنگ',
    expression: 'I = \\frac{P}{4\\pi r^2}',
    description: 'توندی دەنگ پێچەوانەیە لەگەڵ دووجای دووری لە سەرچاوە.',
  },
  {
    id: 'f-p5',
    subjectId: 'physics',
    chapterId: 'phy-c6',
    title: 'هاوکێشەی ترانسفۆرمەر',
    expression: '\\frac{V_2}{V_1} = \\frac{N_2}{N_1} = \\frac{I_1}{I_2}',
    description: 'بۆ ترانسفۆرمەرێکی نموونەیی کە وزەی بەفیڕۆ ناچێت.',
  },
  {
    id: 'f-p6',
    subjectId: 'physics',
    chapterId: 'phy-c7',
    title: 'بەیەکداچوونی یۆنگ',
    expression: 'd\\sin\\theta = m\\lambda \\quad (\\text{ڕووناک}), \\qquad d\\sin\\theta = \\left(m+\\frac{1}{2}\\right)\\lambda \\quad (\\text{تاریک})',
    description: 'مەرجی شریتە ڕووناک و تاریکەکان لە تاقیکردنەوەی دوو قڵیش.',
  },

  // Chemistry
  {
    id: 'f-c1',
    subjectId: 'chemistry',
    chapterId: 'chem-c3',
    title: 'هایدرۆجینە ڕەنووس (pH و pOH)',
    expression: '\\text{pH} = -\\log[\\text{H}_3\\text{O}^+], \\qquad \\text{pH} + \\text{pOH} = 14',
    description: 'لە پلەی گەرمی $25^\\circ\\text{C}$ بۆ ئاوەگیراوەکان.',
  },
  {
    id: 'f-c2',
    subjectId: 'chemistry',
    chapterId: 'chem-c4',
    title: 'وزەی سەربەستی گیبس',
    expression: '\\Delta G = \\Delta H - T\\Delta S',
    description: 'کارلێک خۆکارانەیە کاتێک $\\Delta G < 0$ بێت.',
  },
  {
    id: 'f-c3',
    subjectId: 'chemistry',
    chapterId: 'chem-c6',
    title: 'جێگیری هاوسەنگی',
    expression: 'K_{\\text{eq}} = \\frac{[C]^c[D]^d}{[A]^a[B]^b}',
    description: 'بۆ کارلێکی $aA + bB \\rightleftharpoons cC + dD$ (ماددەی ڕەق و شلە پاک نانووسرێن).',
  },
  {
    id: 'f-c4',
    subjectId: 'chemistry',
    chapterId: 'chem-c9',
    title: 'هاوکێشەی گشتی هایدرۆکاربۆنەکان',
    expression: '\\text{C}_n\\text{H}_{2n+2}\\;(\\text{ئەلکان}), \\quad \\text{C}_n\\text{H}_{2n}\\;(\\text{ئەلکین}), \\quad \\text{C}_n\\text{H}_{2n-2}\\;(\\text{ئەلکاین})',
    description: 'بۆ زنجیرە کراوەکانی کاربۆن و هایدرۆجین.',
  },

  // Biology
  {
    id: 'f-b1',
    subjectId: 'biology',
    chapterId: 'bio-c8',
    title: 'یاسای شارگاف لە DNA',
    expression: '\\%A = \\%T, \\qquad \\%G = \\%C, \\qquad A + T + G + C = 100\\%',
    description: 'پێوەرە یەکسانییەکان بۆ جووتە بنچینەی نایترۆجینی DNA.',
  },
  {
    id: 'f-b2',
    subjectId: 'biology',
    chapterId: 'bio-c7',
    title: 'ڕێژەکانی مەندڵ',
    expression: 'Aa \\times Aa \\Rightarrow 3\\text{ زاڵ} : 1\\text{ بەزیو} \\quad (1AA : 2Aa : 1aa)',
    description: 'لە جووتبوونی دوو تاکی دووڕەگ بە زاڵی تەواو.',
  },

  // Kurdish
  {
    id: 'f-k1',
    subjectId: 'kurdish',
    chapterId: 'ku-c1',
    title: 'ئەرکی جێناوە لکاوەکان',
    expression: '\\text{ـم، ـت، ـی، ـمان، ـتان، ـیان}',
    description: 'لە کرداری تێپەڕی ڕابردوودا وەک بکەر دێن؛ لەسەر ناو وەک دیارخەری ناو.',
  },

  // Arabic
  {
    id: 'f-a1',
    subjectId: 'arabic',
    chapterId: 'ar-u2',
    title: 'أوزان المشتقات الأساسية',
    expression: '\\text{فاعِل (اسم فاعل)} \\quad \\cdot \\quad \\text{مَفعول (اسم مفعول)} \\quad \\cdot \\quad \\text{أَفعَل (تفضيل)}',
    description: 'من الفعل الثلاثي الصحيح في الوحدات الأولى إلى الرابعة.',
  },

  // English
  {
    id: 'f-e1',
    subjectId: 'english',
    chapterId: 'en-u3',
    title: 'Passive Voice Formula',
    expression: '\\text{Object} + \\text{be (is/are/was/were)} + \\text{Past Participle (V3)}',
    description: 'Basic structure for active-to-passive transformations (Units 1–6).',
  },

  // Islamic
  {
    id: 'f-i1',
    subjectId: 'islamic',
    chapterId: 'is-c2',
    title: 'بنەما سەرەکییەکانی بەڕێوەبردن',
    expression: '\\text{دادپەروەری} + \\text{شوورا} + \\text{یەکسانی} + \\text{ئاشتی}',
    description: 'چوار پایەی سەرەکی وەرزی یەکەمی پەروەردەی ئیسلامی.',
  },
];
