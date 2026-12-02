import { useState } from 'react';
import { Answer, type Source } from './starter';

const SOURCES: Source[] = [
  { title: 'Code de commerce, art. L145-9', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032040975' },
  { title: 'Code de commerce, art. L145-4', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000028742404' },
  { title: 'Unsafe source', url: 'javascript:alert("xss")' },
];

export function Demo() {
  const [text, setText] = useState('Le congé doit être donné six mois à l\'avance [1]. Le preneur peut donner congé à la fin de chaque période triennale [2], voir aussi [1]. Lien piégé [3]. <b>pas du HTML</b> [7]');
  return (
    <>
      <textarea rows={4} style={{ width: '100%' }} value={text} onChange={(event) => setText(event.target.value)} />
      <Answer text={text} sources={SOURCES} />
    </>
  );
}
