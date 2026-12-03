export interface EmojiQuizItem {
  id: string;
  emojis: string;
  hint: string;
  answer: string;
  options: string[];
  industry: string;
}

export interface TriviaQuizItem {
  id: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export const EMOJI_QUIZ_POOL: EmojiQuizItem[] = [
  {
    id: 'em-1',
    emojis: '🕳️ ⛰️ 🔦 🤝 🌧️',
    hint: '2024 Malayalam survival thriller set in Kodaikanal caves',
    answer: 'Manjummel Boys',
    options: ['Manjummel Boys', 'Aavesham', 'Kumbalangi Nights', '2018'],
    industry: 'Malayalam',
  },
  {
    id: 'em-2',
    emojis: '🚀 🏜️ 🐛 ⚔️ 👑',
    hint: 'Epic sci-fi saga set on the desert planet Arrakis',
    answer: 'Dune: Part Two',
    options: ['Dune: Part Two', 'Interstellar', 'Star Wars', 'Kalki 2898 AD'],
    industry: 'Hollywood',
  },
  {
    id: 'em-3',
    emojis: '💈 🗑️ 🔪 🌧️ ⚖️',
    hint: '2024 Tamil thriller revolving around a stolen dustbin named Lakshmi',
    answer: 'Maharaja',
    options: ['Maharaja', 'Vikram', 'Kaithi', 'Ratsasan'],
    industry: 'Tamil',
  },
  {
    id: 'em-4',
    emojis: '⚛️ 💥 🎩 🧪 📜',
    hint: 'Biographical thriller about the father of the atomic bomb',
    answer: 'Oppenheimer',
    options: ['Oppenheimer', 'Tenet', 'The Imitation Game', 'Dunkirk'],
    industry: 'Hollywood',
  },
  {
    id: 'em-5',
    emojis: '🔥 🌊 🤝 🇮🇳 🏍️',
    hint: 'S.S. Rajamouli action epic starring Ram Charan and N.T. Rama Rao Jr.',
    answer: 'RRR',
    options: ['RRR', 'Baahubali 2', 'Pushpa', 'K.G.F: Chapter 2'],
    industry: 'Telugu',
  },
  {
    id: 'em-6',
    emojis: '🕯️ 🏚️ 🖤 🎲 👑',
    hint: '2024 monochrome Malayalam folk-horror inside a feudal mana',
    answer: 'Bramayugam',
    options: ['Bramayugam', 'Bhootakalam', 'Tumbbad', 'Kantara'],
    industry: 'Malayalam',
  },
  {
    id: 'em-7',
    emojis: '🎭 🥁 🌲 🔥 🐂',
    hint: 'Kannada folklore action drama rooted in Bhoota Kola traditions',
    answer: 'Kantara',
    options: ['Kantara', 'K.G.F', 'Charlie 777', 'Garuda Gamana Vrishabha Vahana'],
    industry: 'Kannada',
  },
  {
    id: 'em-8',
    emojis: '📚 ✏️ 💡 🏆 🇮🇳',
    hint: 'Inspiring Hindi drama about overcoming poverty to crack the UPSC exam',
    answer: '12th Fail',
    options: ['12th Fail', '3 Idiots', 'Super 30', 'Taare Zameen Par'],
    industry: 'Hindi',
  },
  {
    id: 'em-9',
    emojis: '🌀 🛌 🏢 ⏱️ 🎲',
    hint: 'Mind-bending dream heist directed by Christopher Nolan',
    answer: 'Inception',
    options: ['Inception', 'Memento', 'The Matrix', 'Shutter Island'],
    industry: 'Hollywood',
  },
  {
    id: 'em-10',
    emojis: '🕶️ 🤍 🎓 🕺 🎉',
    hint: 'Fahadh Faasil plays charismatic Bangalore gangster Ranga',
    answer: 'Aavesham',
    options: ['Aavesham', 'Premalu', 'Romancham', 'Bangalore Days'],
    industry: 'Malayalam',
  },
];

export const TRIVIA_QUIZ_POOL: TriviaQuizItem[] = [
  {
    id: 'tr-1',
    question: 'Which Indian film won the Academy Award for Best Original Song at the 95th Oscars?',
    options: ['RRR (Naatu Naatu)', 'Lagaan', 'Slumdog Millionaire', 'Mother India'],
    answer: 'RRR (Naatu Naatu)',
    explanation: '"Naatu Naatu" composed by M.M. Keeravaani with lyrics by Chandrabose won Best Original Song in 2023.',
  },
  {
    id: 'tr-2',
    question: 'Who directed the 2024 Malayalam monochrome horror film "Bramayugam"?',
    options: ['Rahul Sadasivan', 'Lijo Jose Pellissery', 'Chidambaram', 'Dileesh Pothan'],
    answer: 'Rahul Sadasivan',
    explanation: 'Rahul Sadasivan wrote and directed Bramayugam, starring Mammootty.',
  },
  {
    id: 'tr-3',
    question: 'Which film became the first non-English-language movie to win the Academy Award for Best Picture?',
    options: ['Parasite', 'Roma', 'Crouching Tiger, Hidden Dragon', 'Life Is Beautiful'],
    answer: 'Parasite',
    explanation: 'Bong Joon-ho’s Parasite (2019) made Oscar history by winning Best Picture in 2020.',
  },
  {
    id: 'tr-4',
    question: 'Who composed the iconic score for Tamil classics "Nayakan", "Roja", and "Bombay" (split between Ilaiyaraaja & A.R. Rahman) — specifically, which composer debuted with "Roja" (1992)?',
    options: ['A.R. Rahman', 'Ilaiyaraaja', 'Anirudh Ravichander', 'Harris Jayaraj'],
    answer: 'A.R. Rahman',
    explanation: 'A.R. Rahman made his landmark film scoring debut in Mani Ratnam’s Roja (1992).',
  },
  {
    id: 'tr-5',
    question: 'What is the fictional desert planet central to Denis Villeneuve’s "Dune" films?',
    options: ['Arrakis', 'Caladan', 'Giedi Prime', 'Tatooine'],
    answer: 'Arrakis',
    explanation: 'Arrakis, also known as Dune, is the sole source of the spice melange.',
  },
  {
    id: 'tr-6',
    question: 'Which Kannada actor wrote, directed, and starred in "Kantara" (2022)?',
    options: ['Rishab Shetty', 'Yash', 'Rakshit Shetty', 'Puneeth Rajkumar'],
    answer: 'Rishab Shetty',
    explanation: 'Rishab Shetty portrayed Shiva and also wrote and directed Kantara.',
  },
  {
    id: 'tr-7',
    question: 'Which legendary Indian filmmaker received an Honorary Academy Award in 1992?',
    options: ['Satyajit Ray', 'Guru Dutt', 'Adoor Gopalakrishnan', 'Ritwik Ghatak'],
    answer: 'Satyajit Ray',
    explanation: 'Satyajit Ray received the Honorary Academy Award for Lifetime Achievement in 1992.',
  },
  {
    id: 'tr-8',
    question: 'In "Oppenheimer" (2023), who portrayed J. Robert Oppenheimer?',
    options: ['Cillian Murphy', 'Robert Downey Jr.', 'Matt Damon', 'Christian Bale'],
    answer: 'Cillian Murphy',
    explanation: 'Cillian Murphy won the Academy Award for Best Actor for his portrayal of J. Robert Oppenheimer.',
  },
  {
    id: 'tr-9',
    question: 'Which 2024 Telugu sci-fi film blended Hindu mythology with a dystopian future directed by Nag Ashwin?',
    options: ['Kalki 2898 AD', 'Salaar', 'Devara', 'HanuMan'],
    answer: 'Kalki 2898 AD',
    explanation: 'Kalki 2898 AD was directed by Nag Ashwin and starred Prabhas, Amitabh Bachchan, Kamal Haasan, and Deepika Padukone.',
  },
  {
    id: 'tr-10',
    question: 'Which aspect ratio is famously associated with IMAX 70mm film projection used in Nolan’s epics?',
    options: ['1.43:1', '2.39:1', '1.85:1', '1.33:1'],
    answer: '1.43:1',
    explanation: 'Full-frame 15/70mm IMAX screens project at a towering 1.43:1 aspect ratio.',
  },
];

