import { svg64 } from "../core/util";

export const ICONS={
  bunTop:svg64(`<defs>
    <radialGradient id="bunTopG" cx="42%" cy="28%" r="80%"><stop offset="0" stop-color="#ffd79a"/><stop offset="55%" stop-color="#eaa85f"/><stop offset="100%" stop-color="#cf8237"/></radialGradient>
    <linearGradient id="bunTopShine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <ellipse cx="32" cy="49" rx="25" ry="5" fill="#000" opacity=".18"/>
  <path d="M7 43 Q7 13 32 13 Q57 13 57 43 Q57 47 51 47 L13 47 Q7 47 7 43Z" fill="url(#bunTopG)"/>
  <path d="M11 30 Q22 18 32 18 Q42 18 53 30 Q32 23 11 30Z" fill="url(#bunTopShine)"/>
  <g fill="#fff4dc" stroke="#e8c089" stroke-width=".5">
    <ellipse cx="21" cy="35" rx="2.6" ry="1.6" transform="rotate(-18 21 35)"/>
    <ellipse cx="33" cy="28" rx="2.6" ry="1.6" transform="rotate(6 33 28)"/>
    <ellipse cx="44" cy="35" rx="2.6" ry="1.6" transform="rotate(20 44 35)"/>
    <ellipse cx="27" cy="41" rx="2.6" ry="1.6" transform="rotate(-8 27 41)"/>
    <ellipse cx="39" cy="41" rx="2.6" ry="1.6" transform="rotate(12 39 41)"/>
    <ellipse cx="32" cy="35" rx="2.6" ry="1.6"/>
  </g>
  <path d="M9 44 Q32 49 55 44 L55 45 Q32 50 9 45Z" fill="#b5702f" opacity=".5"/>`),

  bunBot:svg64(`<defs>
    <linearGradient id="bunBotG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0bd7c"/><stop offset="55%" stop-color="#e0954b"/><stop offset="100%" stop-color="#c47b34"/></linearGradient>
  </defs>
  <ellipse cx="32" cy="42" rx="23" ry="4.5" fill="#000" opacity=".16"/>
  <path d="M10 24 Q10 18 18 18 L46 18 Q54 18 54 24 L54 34 Q54 42 44 42 L20 42 Q10 42 10 34Z" fill="url(#bunBotG)"/>
  <rect x="13" y="21" width="38" height="5" rx="2.5" fill="#fff" opacity=".35"/>
  <path d="M12 36 Q32 39 52 36 Q32 41 12 36Z" fill="#a8682c" opacity=".5"/>`),

  pattyRaw:svg64(`<defs>
    <radialGradient id="pattyRawG" cx="42%" cy="30%" r="75%"><stop offset="0" stop-color="#f0a0b0"/><stop offset="60%" stop-color="#e07a8e"/><stop offset="100%" stop-color="#c85068"/></radialGradient>
  </defs>
  <ellipse cx="32" cy="46" rx="24" ry="5" fill="#000" opacity=".15"/>
  <ellipse cx="32" cy="36" rx="25" ry="14" fill="#c44f66"/>
  <ellipse cx="32" cy="31" rx="25" ry="13" fill="url(#pattyRawG)"/>
  <ellipse cx="32" cy="29" rx="19" ry="8" fill="#f0a6b6" opacity=".7"/>
  <circle cx="24" cy="28" r="1.8" fill="#fff" opacity=".5"/>
  <circle cx="40" cy="33" r="1.4" fill="#fff" opacity=".4"/>
  <circle cx="33" cy="26" r="1.4" fill="#b84258" opacity=".55"/>
  <circle cx="28" cy="34" r="1.2" fill="#b84258" opacity=".5"/>`),

  pattyCooked:svg64(`<defs>
    <radialGradient id="pattyCookedG" cx="42%" cy="28%" r="78%"><stop offset="0" stop-color="#b87a45"/><stop offset="55%" stop-color="#8a5230"/><stop offset="100%" stop-color="#5f3519"/></radialGradient>
  </defs>
  <ellipse cx="32" cy="46" rx="24" ry="5" fill="#000" opacity=".2"/>
  <ellipse cx="32" cy="36" rx="25" ry="14" fill="#5a3017"/>
  <ellipse cx="32" cy="31" rx="25" ry="13" fill="url(#pattyCookedG)"/>
  <ellipse cx="32" cy="29" rx="19" ry="8" fill="#a06337" opacity=".7"/>
  <g stroke="#4a2810" stroke-width="2.4" stroke-linecap="round" opacity=".55">
    <line x1="16" y1="27" x2="46" y2="33"/>
    <line x1="18" y1="33" x2="48" y2="29"/>
  </g>
  <ellipse cx="26" cy="27" rx="3" ry="1.4" fill="#fff" opacity=".18"/>
  <circle cx="22" cy="32" r="1.3" fill="#3f2410"/>
  <circle cx="42" cy="31" r="1.1" fill="#3f2410"/>`),

  pattyBurnt:svg64(`<defs>
    <radialGradient id="pattyBurntG" cx="42%" cy="30%" r="75%"><stop offset="0" stop-color="#4a4038"/><stop offset="60%" stop-color="#2f2823"/><stop offset="100%" stop-color="#1a1612"/></radialGradient>
  </defs>
  <ellipse cx="32" cy="46" rx="24" ry="5" fill="#000" opacity=".25"/>
  <ellipse cx="32" cy="36" rx="25" ry="14" fill="#161310"/>
  <ellipse cx="32" cy="31" rx="24" ry="12" fill="url(#pattyBurntG)"/>
  <circle cx="39" cy="29" r="2.4" fill="#5a4a3d"/>
  <circle cx="24" cy="33" r="2" fill="#4a3d33"/>
  <circle cx="33" cy="27" r="1.6" fill="#6b5a4d"/>
  <circle cx="42" cy="34" r="1.4" fill="#3a312a"/>
  <path d="M20 30 Q22 26 26 29" stroke="#0c0a08" stroke-width="1.4" fill="none"/>`),

  cheese:svg64(`<defs>
    <linearGradient id="cheeseG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd762"/><stop offset="55%" stop-color="#ffc02e"/><stop offset="100%" stop-color="#eaa400"/></linearGradient>
  </defs>
  <g transform="rotate(-3 32 32)">
    <rect x="10" y="17" width="44" height="33" rx="5" fill="#000" opacity=".15"/>
    <rect x="9" y="14" width="44" height="33" rx="5" fill="url(#cheeseG)"/>
    <rect x="9" y="14" width="44" height="9" rx="5" fill="#fff" opacity=".3"/>
    <circle cx="22" cy="30" r="3.2" fill="#e09400"/>
    <circle cx="22" cy="30" r="3.2" fill="none" stroke="#c98300" stroke-width=".6"/>
    <circle cx="40" cy="24" r="2.4" fill="#e09400"/>
    <circle cx="42" cy="40" r="2.8" fill="#e09400"/>
    <circle cx="28" cy="42" r="2" fill="#e09400"/>
    <circle cx="35" cy="33" r="1.6" fill="#e09400"/>
  </g>`),

  lettuce:svg64(`<defs>
    <linearGradient id="lettuceG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86d263"/><stop offset="100%" stop-color="#57aa39"/></linearGradient>
  </defs>
  <ellipse cx="32" cy="47" rx="24" ry="4" fill="#000" opacity=".14"/>
  <path d="M6 40 Q10 25 16 34 Q18 21 26 32 Q28 19 34 32 Q38 19 44 32 Q50 23 56 38 Q58 47 48 48 L14 48 Q6 47 6 40Z" fill="url(#lettuceG)"/>
  <path d="M6 40 Q14 26 18 36 Q24 24 30 35 Q36 24 42 35 Q48 26 54 40" fill="none" stroke="#3f8a2a" stroke-width="2" opacity=".5"/>
  <path d="M16 30 Q20 24 24 31 M32 26 Q36 24 38 31" fill="none" stroke="#a8e388" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>
  <path d="M10 44 Q32 41 54 44 Q32 47 10 44Z" fill="#357a22" opacity=".5"/>`),

  tomato:svg64(`<defs>
    <radialGradient id="tomatoG" cx="40%" cy="32%" r="72%"><stop offset="0" stop-color="#ff7a6c"/><stop offset="55%" stop-color="#f15a4c"/><stop offset="100%" stop-color="#d62f25"/></radialGradient>
  </defs>
  <ellipse cx="32" cy="52" rx="23" ry="4" fill="#000" opacity=".14"/>
  <circle cx="32" cy="32" r="24" fill="#cc2a22"/>
  <circle cx="32" cy="32" r="21" fill="url(#tomatoG)"/>
  <circle cx="32" cy="32" r="6.5" fill="#ffd9c6"/>
  <g fill="#ffcdba">
    <ellipse cx="22" cy="24" rx="3" ry="6.5"/><ellipse cx="42" cy="24" rx="3" ry="6.5"/>
    <ellipse cx="22" cy="40" rx="3" ry="6.5"/><ellipse cx="42" cy="40" rx="3" ry="6.5"/>
    <ellipse cx="32" cy="19" rx="6.5" ry="3"/><ellipse cx="32" cy="45" rx="6.5" ry="3"/>
  </g>
  <ellipse cx="24" cy="22" rx="6" ry="3.5" fill="#fff" opacity=".35" transform="rotate(-30 24 22)"/>`),

  onion:svg64(`<defs>
    <radialGradient id="onionG" cx="42%" cy="35%" r="70%"><stop offset="0" stop-color="#f4ecdc"/><stop offset="60%" stop-color="#ecddc0"/><stop offset="100%" stop-color="#d8c39a"/></radialGradient>
  </defs>
  <ellipse cx="32" cy="50" rx="20" ry="3.6" fill="#000" opacity=".13"/>
  <circle cx="32" cy="32" r="21" fill="#d9c19a"/>
  <circle cx="32" cy="32" r="20" fill="url(#onionG)"/>
  <circle cx="32" cy="32" r="15" fill="none" stroke="#cdb98a" stroke-width="1.4" opacity=".8"/>
  <circle cx="32" cy="32" r="10" fill="none" stroke="#cdb98a" stroke-width="1.4" opacity=".8"/>
  <circle cx="32" cy="32" r="5" fill="#f7f1e5"/>
  <ellipse cx="26" cy="24" rx="5" ry="3" fill="#fff" opacity=".4" transform="rotate(-30 26 24)"/>`),

  fries:svg64(`<defs>
    <linearGradient id="friesBoxG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6157"/><stop offset="100%" stop-color="#d2362d"/></linearGradient>
    <linearGradient id="friesStickG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe79a"/><stop offset="100%" stop-color="#e8b73a"/></linearGradient>
  </defs>
  <ellipse cx="32" cy="60" rx="20" ry="3.5" fill="#000" opacity=".18"/>
  <g fill="url(#friesStickG)">
    <rect x="22" y="6" width="6" height="30" rx="3"/>
    <rect x="30" y="2" width="6" height="34" rx="3"/>
    <rect x="38" y="8" width="6" height="28" rx="3"/>
    <rect x="14" y="12" width="6" height="24" rx="3"/>
    <rect x="46" y="14" width="6" height="22" rx="3"/>
  </g>
  <g fill="#fff" opacity=".4"><rect x="23.5" y="9" width="1.6" height="22" rx=".8"/><rect x="31.5" y="6" width="1.6" height="26" rx=".8"/><rect x="39.5" y="11" width="1.6" height="20" rx=".8"/></g>
  <path d="M12 28 L52 28 L47 58 Q47 60 45 60 L19 60 Q17 60 17 58Z" fill="url(#friesBoxG)"/>
  <path d="M14 31 L50 31 L49.4 35 L14.6 35Z" fill="#fff" opacity=".22"/>
  <rect x="23" y="38" width="18" height="7" rx="2.5" fill="#fff" opacity=".92"/>
  <path d="M27 41.5 h4 M33 41.5 h6" stroke="#d2362d" stroke-width="1.4" stroke-linecap="round"/>`),

  friesRaw:svg64(`<defs>
    <linearGradient id="friesRawG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7efc8"/><stop offset="100%" stop-color="#ddcf9a"/></linearGradient>
  </defs>
  <g fill="url(#friesRawG)">
    <rect x="22" y="10" width="6" height="28" rx="3"/>
    <rect x="30" y="6" width="6" height="32" rx="3"/>
    <rect x="38" y="12" width="6" height="26" rx="3"/>
    <rect x="14" y="14" width="6" height="24" rx="3"/>
  </g>
  <g fill="#fff" opacity=".35"><rect x="23.5" y="13" width="1.4" height="20" rx=".7"/><rect x="31.5" y="9" width="1.4" height="24" rx=".7"/></g>`),

  friesCooked:svg64(`<defs>
    <linearGradient id="friesCookedG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe086"/><stop offset="100%" stop-color="#e8a92e"/></linearGradient>
  </defs>
  <g fill="url(#friesCookedG)">
    <rect x="22" y="8" width="6" height="30" rx="3"/>
    <rect x="30" y="4" width="6" height="34" rx="3"/>
    <rect x="38" y="10" width="6" height="28" rx="3"/>
    <rect x="14" y="12" width="6" height="26" rx="3"/>
  </g>
  <g fill="#fff" opacity=".4"><rect x="23.5" y="11" width="1.4" height="22" rx=".7"/><rect x="31.5" y="7" width="1.4" height="26" rx=".7"/></g>`),

  soda:svg64(`<defs>
    <linearGradient id="sodaCupG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6157"/><stop offset="45%" stop-color="#e8453c"/><stop offset="100%" stop-color="#bf322b"/></linearGradient>
  </defs>
  <ellipse cx="32" cy="58" rx="14" ry="3.5" fill="#000" opacity=".18"/>
  <rect x="33" y="4" width="4.5" height="22" rx="2.2" fill="#cfd9e0" transform="rotate(12 35 14)"/>
  <rect x="34.2" y="5" width="1.4" height="20" rx=".7" fill="#fff" opacity=".6" transform="rotate(12 35 14)"/>
  <path d="M18 22 L46 22 L43 56 Q42.8 58 40.8 58 L23.2 58 Q21.2 58 21 56Z" fill="url(#sodaCupG)"/>
  <rect x="15" y="17" width="34" height="6.5" rx="3.2" fill="#c5342c"/>
  <rect x="15" y="17" width="34" height="2.4" rx="1.2" fill="#fff" opacity=".4"/>
  <path d="M23 28 L41 28 L39.4 50 L24.6 50Z" fill="#fff" opacity=".16"/>
  <rect x="24" y="31" width="16" height="7" rx="3" fill="#fff" opacity=".92"/>
  <circle cx="29" cy="34.5" r="2" fill="#e8453c"/>
  <path d="M21 26 L43 26" stroke="#fff" stroke-width="1" opacity=".25"/>`),

  burger:svg64(`<defs>
    <radialGradient id="burgerTopG" cx="42%" cy="28%" r="80%"><stop offset="0" stop-color="#ffd79a"/><stop offset="55%" stop-color="#eaa85f"/><stop offset="100%" stop-color="#cf8237"/></radialGradient>
    <linearGradient id="burgerPattyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5230"/><stop offset="100%" stop-color="#5f3519"/></linearGradient>
    <linearGradient id="burgerBotG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaa85f"/><stop offset="100%" stop-color="#cf8237"/></linearGradient>
    <linearGradient id="burgerCheeseG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd762"/><stop offset="100%" stop-color="#f2a900"/></linearGradient>
  </defs>
  <ellipse cx="32" cy="51" rx="24" ry="5" fill="#000" opacity=".2"/>
  <path d="M9 23 Q9 7 32 7 Q55 7 55 23 Q55 26 49 26 L15 26 Q9 26 9 23Z" fill="url(#burgerTopG)"/>
  <g fill="#fff4dc"><ellipse cx="20" cy="16" rx="2" ry="1.3"/><ellipse cx="32" cy="12" rx="2" ry="1.3"/><ellipse cx="44" cy="16" rx="2" ry="1.3"/><ellipse cx="26" cy="20" rx="2" ry="1.3"/><ellipse cx="38" cy="20" rx="2" ry="1.3"/></g>
  <path d="M8 26 Q32 22 56 26 Q56 31 47 31 L17 31 Q8 31 8 26Z" fill="#6fbf4f"/>
  <path d="M8 26 Q32 23 56 26 L56 27 Q32 24 8 27Z" fill="#357a22" opacity=".4"/>
  <path d="M14 30 L50 30 L48 36 L16 36Z" fill="url(#burgerCheeseG)"/>
  <path d="M14 30 L50 30 L52 35 L46 35 L48 38 L42 35 L38 38 L36 35 L30 38 L28 35 L22 38 L20 35 L16 35Z" fill="url(#burgerCheeseG)"/>
  <rect x="10" y="34" width="44" height="9" rx="4.5" fill="url(#burgerPattyG)"/>
  <rect x="11" y="35" width="42" height="2.4" rx="1.2" fill="#a0623a" opacity=".7"/>
  <path d="M8 44 Q8 35 32 35 Q56 35 56 44 L56 46 Q56 52 48 52 L16 52 Q8 52 8 46Z" fill="url(#burgerBotG)"/>`)
};
