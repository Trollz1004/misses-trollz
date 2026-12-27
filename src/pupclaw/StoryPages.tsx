/**
 * Pupclaw - A story told one page at a time, with a picture on every page.
 *
 * Each picture is built from the page's own words, so a page about a castle shows a
 * castle. Short pages mean the text is never hidden behind a button on a phone.
 */
import React, { useState } from 'react';
import { Pup, Speaker } from './art';
import { Btn, INK, StoryCard, pill } from './ui';

/** What each word looks like. First match on the page comes first; nothing here is food. */
const PICTURES: [RegExp, string][] = [
  [/\bparade|\bbandstand/i, '🎉'], [/\bdrum|\bmaraca/i, '🥁'], [/\bballoon/i, '🎈'], [/\bflags?\b/i, '🚩'], [/\bribbon/i, '🎀'],
  [/\brocket|blast/i, '🚀'], [/\bplanet/i, '🪐'], [/\bmoon/i, '🌙'], [/\bstars?\b|twinkl/i, '⭐'], [/\bearth/i, '🌍'],
  [/\bwhale/i, '🐳'], [/\bcrab/i, '🦀'], [/\bfish/i, '🐠'], [/\bshells?\b/i, '🐚'], [/\bbubble/i, '🫧'], [/\bboats?\b/i, '⛵'], [/\bwaves?\b.*\bsea|\bsplash|\bwater\b|\bpond/i, '🌊'],
  [/\bdino/i, '🦕'], [/\bfern|\bleaf|\bleaves|\bvine/i, '🍃'], [/\bwand\b|\bmagic/i, '🪄'], [/\brainbow/i, '🌈'], [/\bdragon/i, '🐉'],
  [/\bmonkey/i, '🐵'], [/\bparrot/i, '🦜'], [/\bfrog/i, '🐸'], [/\bsloth/i, '🦥'], [/\bcastle|\btower/i, '🏰'], [/\bqueen|\bcrown/i, '👑'], [/\bdoor\b|\bgate\b/i, '🚪'],
  [/\brobot|\bbolt\b|\bbeep/i, '🤖'], [/\bbell\b/i, '🔔'], [/\bbicycle/i, '🚲'], [/\bbooks?\b|\blibrary|\bnotebook/i, '📖'], [/\btelescope/i, '🔭'], [/\blantern|\blight\b/i, '🏮'],
  [/\bsquirrel/i, '🐿️'], [/\bducks?\b|\bduckl|\bduckies|quack/i, '🦆'], [/\bbirds?\b|\bfeather|\bnest\b|cheep/i, '🐦'], [/\bbadger/i, '🦡'], [/\bladybug|\bbugs?\b/i, '🐞'], [/\bbutterfl/i, '🦋'],
  [/\bflower|\bdais|\bsunflower|\bpetal/i, '🌼'], [/\bseeds?\b|\bsprout|\bplant/i, '🌱'], [/\btrees?\b|\bforest|\bbramble/i, '🌳'], [/\bmushroom/i, '🍄'],
  [/\brain(y|ed)?\b|\bumbrella/i, '☂️'], [/\bsnow/i, '❄️'], [/\bclouds?\b/i, '☁️'], [/\bsun(ny|shine|set)?\b|\bmorning/i, '☀️'], [/\bmountain|\bhill/i, '⛰️'], [/\brock\b/i, '🪨'],
  [/\bmusic|\bsong|\bsang|\bsing|\btune|\bhum/i, '🎵'], [/\bballs?\b/i, '⚽'], [/\bprize|\baward|\brace\b/i, '🏆'], [/\bpillow|\basleep|\bsleepy|\byawn/i, '💤'], [/\bfriends?\b|\btogether/i, '💛'],
];

/** Up to three different pictures for the words on this page. */
export function picturesFor(text: string, not = ''): string[] {
  const found: { at: number; art: string }[] = [];
  for (const [re, art] of PICTURES) {
    const m = re.exec(text);
    if (m && art !== not && !found.some((f) => f.art === art)) found.push({ at: m.index, art });
  }
  return found.sort((a, b) => a.at - b.at).slice(0, 3).map((f) => f.art);
}

const SKIES = ['linear-gradient(#cdeaff,#fff6e0)', 'linear-gradient(#bfe6ff,#e9f9ff)', 'linear-gradient(#ffe2b8,#fff3d9)', 'linear-gradient(#e6d6f5,#ffe4ec)'];
const SPOTS = [{ left: '58%', top: '12%' }, { left: '80%', top: '36%' }, { left: '34%', top: '8%' }];

const StoryPicture: React.FC<{ text: string; art: string; page: number; pages: number }> = ({ text, art, page, pages }) => {
  const walk = 6 + (page / Math.max(1, pages - 1)) * 16;
  return (
    <div className="pc-picture" aria-hidden="true" style={{ background: SKIES[page % SKIES.length] }}>
      <svg viewBox="0 0 400 100" preserveAspectRatio="none">
        <path d={page % 2 ? 'M0 46 Q110 6 220 48 T400 30 V100 H0Z' : 'M0 34 Q90 60 200 28 T400 50 V100 H0Z'} fill="#BFE8B4" />
        <path d={page % 2 ? 'M0 66 Q140 40 260 72 T400 62 V100 H0Z' : 'M0 74 Q100 48 220 70 T400 60 V100 H0Z'} fill="#9AD78C" />
      </svg>
      {picturesFor(text, art).map((p, i) => (
        <span key={p} className="pc-prop" style={{ ...SPOTS[i], animationDelay: `${i * 0.5}s` }}>
          {p}
        </span>
      ))}
      <span className="pc-hero" style={{ left: `${walk + 30}%` }}>
        {art}
      </span>
      <span className="pc-walk" style={{ left: `${walk}%` }}>
        <Pup />
      </span>
    </div>
  );
};

interface Props {
  title: string;
  paras: string[];
  /** The hero of this story: the picture the child picked. */
  art: string;
  moral?: string;
  font: number;
  speaking: boolean;
  another: string;
  /** Reads one page; `last` is true when the help line must follow. */
  onRead: (text: string, last: boolean) => void;
  onStop: () => void;
  onTurn: (text: string, last: boolean) => void;
  onAnother: () => void;
}

export const StoryPages: React.FC<Props> = ({ title, paras, art, moral, font, speaking, another, onRead, onStop, onTurn, onAnother }) => {
  const [page, setPage] = useState(0);
  const last = page === paras.length - 1;
  const words = (p: number) => `${p === 0 ? `${title}. ` : ''}${paras[p]}${moral && p === paras.length - 1 ? ` The moral of the story: ${moral}` : ''}`;
  const turn = (p: number) => {
    onStop();
    setPage(p);
    onTurn(words(p), p === paras.length - 1);
    window.scrollTo?.(0, 0);
  };
  return (
    <StoryCard pad="18px 22px 22px">
      <StoryPicture key={page} text={paras[page]} art={art} page={page} pages={paras.length} />
      <div aria-live="polite">
        <h2 className="pc-d" style={{ fontSize: page === 0 ? 30 : 17, lineHeight: 1.15, margin: '14px 0 8px', opacity: page === 0 ? 1 : 0.85, textWrap: 'pretty' }}>
          {title}
        </h2>
        <p style={{ fontWeight: 800, fontSize: font, lineHeight: 1.5, margin: '0 0 14px', textWrap: 'pretty' }}>{paras[page]}</p>
        {last && moral && (
          <div className="pc-d" style={{ background: '#FFC93F', border: `3px solid ${INK}`, borderRadius: 20, boxShadow: `0 4px 0 ${INK}`, padding: '10px 18px', fontSize: 19, margin: '0 0 18px' }}>
            The moral: {moral}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, margin: '0 0 14px' }} role="img" aria-label={`Page ${page + 1} of ${paras.length}`}>
        {paras.map((_, i) => (
          <span key={i} style={{ width: i === page ? 28 : 12, height: 12, borderRadius: 999, background: i <= page ? '#FF7A59' : '#EADFCC', border: `2px solid ${INK}` }} />
        ))}
      </div>
      <div className="pc-turn">
        {page > 0 && (
          <Btn onClick={() => turn(page - 1)} label="Page before" style={pill('#FFFDF8', INK, 20, '12px 18px')}>
            ←
          </Btn>
        )}
        <Btn
          className="pc-read"
          onClick={() => (speaking ? onStop() : onRead(words(page), last))}
          style={{ ...pill('#2BB3A3', INK, 19, '12px 18px'), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Speaker size={20} />
          {speaking ? 'Stop' : 'Read to me'}
        </Btn>
        {last ? (
          <Btn onClick={onAnother} style={{ ...pill('#FFC93F', INK, 19, '12px 20px'), flex: 1 }}>
            {another}
          </Btn>
        ) : (
          <Btn onClick={() => turn(page + 1)} style={{ ...pill('#FF7A59', INK, 21, '12px 20px'), flex: 1 }}>
            Next page →
          </Btn>
        )}
      </div>
    </StoryCard>
  );
};
