/*
  What each palace and each major star is read for, in the voice of the house.
  The palace meanings are the standard twelve. The star natures follow the
  common reading of the fourteen in the Zi Wei Dou Shu Quan Shu tradition; a
  school may weigh them differently. Nothing here foretells.
  The Chinese is held for the day 中文 opens, like the rest of the house.
*/

export const PALACE_LORE: Record<string, { en: string; zh: string }> = {
  Life: { en: "The self as it moves through the world: temperament, bearing and the way you meet what comes.", zh: "己身行於世之貌：性情、氣度，與迎事之道。" },
  Siblings: { en: "Brothers and sisters, and the peers who stand beside you as equals.", zh: "兄弟姊妹，及並肩之同輩。" },
  Spouse: { en: "The partner you choose and what you look for in being chosen.", zh: "所擇之伴，及被擇時所求。" },
  Children: { en: "Children, students and whatever you bring into being and then let go.", zh: "子女、門生，及所生而終放手者。" },
  Wealth: { en: "How money comes to you, how it stays and how you hold it.", zh: "財之來、財之留，及持財之道。" },
  Health: { en: "The body and its habits, where it is sturdy and where it asks for care.", zh: "身體與其習慣，何處堅實，何處需護。" },
  Travel: { en: "Life away from home: journeys, strangers and how you are seen abroad.", zh: "離家之事：行旅、陌路，及在外之所見。" },
  Friends: { en: "Friends, colleagues and the wider circle you keep and are kept by.", zh: "朋友、同僚，及相持之廣圈。" },
  Career: { en: "Work and calling, and the way you carry responsibility in public.", zh: "事業與志業，及在外擔責之道。" },
  Property: { en: "Home, land and family holdings, and the rooms you make your own.", zh: "家宅、田產，及自營之居所。" },
  Fortune: { en: "Inner ease, what brings you contentment and where the mind rests.", zh: "內心之安，所樂，及心之所棲。" },
  Parents: { en: "Parents, teachers and those above you, and what passed down from them.", zh: "父母、師長、上位者，及其所傳。" },
};

export const STAR_LORE: Record<string, { en: string; zh: string }> = {
  "Zi Wei": { en: "The sovereign star. Dignity, a wish to lead and a need for others worth leading.", zh: "帝星。尊嚴，欲領而需可領之人。" },
  "Tian Ji": { en: "The strategist. A quick, planning mind that loves to work a problem through.", zh: "謀士。思敏善籌，喜解難題。" },
  "Tai Yang": { en: "The sun. Generosity and visibility, giving warmth outward, sometimes before keeping any.", zh: "日。慷慨顯明，外施其暖，或先人後己。" },
  "Wu Qu": { en: "The general of wealth. Resolve, discipline and a practical hand with resources.", zh: "財星之將。果決自律，善用資源。" },
  "Tian Tong": { en: "The child of heaven. Gentleness, enjoyment and an ease that softens hard places.", zh: "天之童。溫和喜樂，能柔剛硬之地。" },
  "Lian Zhen": { en: "The upright and the passionate together. Principle held with strong feeling.", zh: "正直與熱情並存。持原則而情深。" },
  "Tian Fu": { en: "The treasury. Steadiness, stewardship and a talent for keeping what is gathered.", zh: "庫星。穩重守成，善保所聚。" },
  "Tai Yin": { en: "The moon. Reflection, care and quiet accumulation that works out of sight.", zh: "月。內省體貼，於無形中積聚。" },
  "Tan Lang": { en: "The many desires. Appetite for experience, charm and a wide range of gifts.", zh: "多慾之星。好經歷，有魅力，多才藝。" },
  "Ju Men": { en: "The great gate. Speech, questioning and the urge to look behind what is said.", zh: "巨門。善言多問，欲窺言外之意。" },
  "Tian Xiang": { en: "The minister. Fairness, service and a gift for keeping things in good order.", zh: "宰相。公正服務，善理秩序。" },
  "Tian Liang": { en: "The elder. Shelter, counsel and a feel for protecting those who need it.", zh: "長者。蔭庇勸導，護所當護。" },
  "Qi Sha": { en: "The commander. Courage, independence and the will to cut a new road.", zh: "將星。勇敢獨立，開闢新路。" },
  "Po Jun": { en: "The vanguard. Breaking the old to make room, restless until something new stands.", zh: "先鋒。破舊立新，未立不安。" },
};

export const MUTAGEN_LORE: Record<string, { en: string; zh: string }> = {
  祿: { en: "Hua Lu, the star's ease and plenty, where things flow.", zh: "化祿，星之順遂豐足，事之所流。" },
  權: { en: "Hua Quan, the star's authority, where it takes hold and directs.", zh: "化權，星之權柄，事之所掌。" },
  科: { en: "Hua Ke, the star's grace and good name, where it is recognised.", zh: "化科，星之文雅聲名，事之所彰。" },
  忌: { en: "Hua Ji, the star's knot, where attention gathers and asks for patience.", zh: "化忌，星之所結，心之所聚，宜以耐心。" },
};
