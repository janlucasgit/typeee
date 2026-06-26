// Common English words for the typing test.
export const WORDS = [
  'the','and','for','are','but','not','you','all','can','her','was','one','our',
  'out','day','get','has','him','his','how','man','new','now','old','see','two',
  'way','who','boy','did','its','let','put','say','she','too','use','dad','mom',
  'time','year','people','work','life','world','school','state','family','student',
  'group','country','problem','hand','part','place','case','week','company','system',
  'program','question','right','government','number','night','point','home','water',
  'room','mother','area','money','story','fact','month','lot','study','book','eye',
  'job','word','business','issue','side','kind','head','house','service','friend',
  'father','power','hour','game','line','end','member','law','car','city','community',
  'name','president','team','minute','idea','body','information','back','parent','face',
  'others','level','office','door','health','person','art','war','history','party',
  'result','change','morning','reason','research','girl','guy','moment','air','teacher',
  'force','education','foot','boy','age','policy','process','music','market','sense',
  'service','nation','plan','college','interest','death','course','someone','experience',
  'behavior','effort','effect','land','region','model','figure','rate','heart','drive',
  'truth','energy','field','natural','science','value','answer','simple','quick','brown',
  'jump','lazy','dog','fox','over','quiet','zebra','keyboard','practice','speed',
];

export function generateWords(count = 30, opts = {}) {
  const puncts = [',', '.', '!', '?', ';', ':'];
  const out = [];
  for (let i = 0; i < count; i++) {
    let word = WORDS[Math.floor(Math.random() * WORDS.length)];
    if (opts.numbers && Math.random() < 0.15) {
      word = String(Math.floor(Math.random() * 100));
    }
    if (opts.punct && Math.random() < 0.2) {
      word += puncts[Math.floor(Math.random() * puncts.length)];
    }
    out.push(word);
  }
  return out.join(' ');
}
