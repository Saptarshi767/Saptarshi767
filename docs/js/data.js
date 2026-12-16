// Content shared by the page and the terminal. Same entries as the README posters (build/posters.mjs).
export const TOOLS = [
  ['Languages', ['JavaScript', 'TypeScript', 'Python', 'Solidity', 'Java', 'C++']],
  ['Front end', ['React', 'Next.js', 'Vue.js', 'Angular', 'HTML', 'CSS']],
  ['Back end', ['Node.js', 'Express', 'Django', 'FastAPI', 'Flask']],
  ['Chain', ['Ethereum', 'Solidity', 'Web3.js', 'MetaMask', 'Chainlink']],
  ['Data / AI', ['TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'scikit-learn']],
  ['Storage', ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis']],
  ['Cloud', ['AWS', 'Google Cloud', 'Azure', 'Docker', 'Kubernetes']],
];

const GH = 'https://github.com/Saptarshi767/';

export const WORKS = [
  { n: '01', title: 'Flowbit Orchestrator', desc: 'AI workflow orchestrator. LangFlow builds the LLM flows, a Next.js front end runs them with real-time execution, monitoring and logs.', medium: 'TypeScript · AI', year: '2026', repo: GH + 'Flowbit_orchestrator', live: 'https://flowbit-orchestrator-gllb.vercel.app' },
  { n: '02', title: 'TrustMark', desc: 'Reputation tags for Ethereum wallets. Reads transactions, classifies addresses and flags suspicious activity. Flask app plus a Chrome extension.', medium: 'Python · Web3', year: '2025', repo: GH + 'TrustMark', live: 'https://trust-mark.vercel.app' },
  { n: '03', title: 'AI Doc Maker', desc: 'Generate, refine and export business documents with AI assistance, as Word files or PowerPoint decks.', medium: 'TypeScript · AI', year: '2025', repo: GH + 'Ai_Doc_maker' },
  { n: '04', title: 'End-to-end OCR', desc: 'Image in, text out. An optical character recognition pipeline shipped as a Streamlit app.', medium: 'Python · Vision', year: '2025', repo: GH + 'End_to_End_Ocr', live: 'https://endtoendocr.streamlit.app/' },
  { n: '05', title: 'Code Review Assistant', desc: 'An assistant for reviewing code, written in Python and deployed on Vercel.', medium: 'Python · AI', year: '2025', repo: GH + 'code-review-assistant', live: 'https://code-review-assistant-neon.vercel.app/' },
  { n: '06', title: 'Rodent Detector', desc: 'An Arduino and a light-dependent resistor that count rodents entering and leaving an area, with live feedback on the serial monitor.', medium: 'C++ · Hardware', year: '2025', repo: GH + 'rodent-detector' },
  { n: '07', title: 'TripPool', desc: 'Split trip expenses with friends. A JavaScript app on Vercel with a Postgres database on Neon.', medium: 'JavaScript', year: '2026', repo: GH + 'TripPool', live: 'https://trippool-sand.vercel.app' },
  { n: '08', title: 'Data Analytics Portfolio', desc: 'Scrapers, automation scripts and Power BI dashboards built on real business datasets.', medium: 'Python · Power BI', year: '2025', repo: GH + 'data-analytics-portfolio' },
];

export const LINKS = [
  ['LinkedIn', 'https://www.linkedin.com/in/saptarshi-mahapatra-4a1108268'],
  ['X', 'https://x.com/SaptarshiM_'],
  ['Email', 'mailto:saptarshimahapatra007@gmail.com'],
  ['GitHub', 'https://github.com/Saptarshi767'],
];

export const GAMES = {
  'bug-hunter': 'Bug Hunter',
  'commit-snake': 'Commit Snake',
  landmines: 'Landmines',
  'hack-the-terminal': 'Hack the terminal',
};
