import {
  readStructure,
  tenGodOf,
  resolvePair,
  type MovementKey,
  type NatalPairs,
} from "@contracts/bazi";
import { say, type SentenceTurns, type YinYang } from "./reading-turns";

export type ReadingPart = MovementKey | "daily" | "monthly";
type Three = [string, string, string];
type Four = [string, string, string, string];
interface Subject {
  openings: Three;
  middles: Four;
}
const subjects: Record<ReadingPart, Subject> = {
  1: {
    openings: [
      "Read the season first.",
      "Begin at the month branch.",
      "Look for the ground beneath the stem.",
    ],
    middles: [
      "A root can carry weight in silence.",
      "The season gives each root a different reach.",
      "A stem draws on what the ground holds.",
      "Season and root each have a say.",
    ],
  },
  2: {
    openings: [
      "Look above the branches.",
      "Start with the visible stems.",
      "Read what stands in the open.",
    ],
    middles: [
      "The branches keep a second account.",
      "A buried stem can answer a visible one.",
      "Some of the grain lies under the surface.",
      "The roots add another voice.",
    ],
  },
  3: {
    openings: [
      "Follow the work into the storehouse.",
      "Begin where something takes form.",
      "Trace what the branches can hold.",
    ],
    middles: [
      "A craft can give effort a destination.",
      "Shared work asks how its fruit is divided.",
      "Making something leaves a trace of the hands involved.",
      "There is a difference between carrying and keeping.",
    ],
  },
  4: {
    openings: [
      "The month gives the reading its shape.",
      "Start with the stem held by the month.",
      "Look for the grain of the work.",
    ],
    middles: [
      "A visible skill offers one way into a task.",
      "A needed element gives the work a direction.",
      "A buried skill may call for a different setting.",
      "One part of a craft can make room for another.",
    ],
  },
  5: {
    openings: [
      "Look to the day branch.",
      "Read the chamber beneath the day stem.",
      "Begin with the ground of partnership.",
    ],
    middles: [
      "Closeness has its own pace.",
      "A shared room leaves space for two accounts.",
      "A difference can be given a name.",
      "A small act can make room for company.",
    ],
  },
  6: {
    openings: [
      "Read one decade at a time.",
      "Set the decade beside the birth.",
      "Follow the long turn of the calendar.",
    ],
    middles: [
      "The stem shows what comes into view.",
      "The branch can carry several hidden stems.",
      "A long interval holds many smaller changes.",
      "The opening day gives the interval its edge.",
    ],
  },
  7: {
    openings: [
      "Bring the calendar beside the birth.",
      "Follow the passing branches.",
      "Read the present meeting.",
    ],
    middles: [
      "The month sets a measure for the day.",
      "A day can bring one part into focus.",
      "A meeting belongs to its own span of time.",
      "An echo draws attention to a familiar place.",
    ],
  },
  8: {
    openings: [
      "Begin at the compass.",
      "Look outward from the room.",
      "Read the directions from the centre.",
    ],
    middles: [
      "A direction describes a place to consider.",
      "The compass brings a second reading of space.",
      "A room can be read from more than one seat.",
      "A facing and a season answer different questions.",
    ],
  },
  daily: {
    openings: [
      "Set this day beside the birth.",
      "Begin with the day on the calendar.",
      "Read the shorter turn.",
    ],
    middles: [
      "A single day gives the meeting an edge.",
      "The watch will turn before the day is through.",
      "The month holds the wider season.",
      "The next day brings another pair.",
    ],
  },
  monthly: {
    openings: [
      "Begin at the solar month.",
      "Read the longer turn.",
      "Follow the month from its opening.",
    ],
    middles: [
      "Its branch holds until the next ingress.",
      "Its season takes in many different days.",
      "The day moves through the longer season.",
      "The next ingress brings a new branch.",
    ],
  },
};

const closes: Record<YinYang, Three> = {
  yang: [
    "Choose one detail to carry into the day.",
    "Try giving that detail a place in your work.",
    "See which part calls for a first step.",
  ],
  yin: [
    "Leave room for what takes longer to notice.",
    "Stay with the detail that draws your eye.",
    "Let the quieter part have its turn.",
  ],
};
export function readingTurn(
  part: ReadingPart,
  fact: string,
  voice: YinYang,
  turn: number
) {
  const s = subjects[part];
  const bank: SentenceTurns<string> = { ...s, closes };
  return say(bank, fact, voice, turn) + " " + fact;
}

// Twelve questions in each voice. The visit selects a turn, and the chart selects its starting family.
const asks: Record<YinYang, string[]> = {
  yang: [
    "What would you like to begin?",
    "Where could you give your work a clearer shape?",
    "Which invitation would you like to make?",
    "What deserves a little more practice?",
    "Who could help you try another way?",
    "Which part would you like to bring into view?",
    "What could you set aside for a day?",
    "How might you mark a change of pace?",
    "What would you like to make with someone else?",
    "Which promise needs time on your calendar?",
    "Where would a firmer edge help?",
    "What would you carry into the coming month?",
  ],
  yin: [
    "What has been quiet enough to miss?",
    "Where do you feel most able to listen?",
    "Whose company lets you take your time?",
    "What detail keeps drawing you back?",
    "Which part of the work needs shelter?",
    "What is easier to see from another seat?",
    "Where would a pause feel welcome?",
    "What has changed since you last looked?",
    "What do you wish someone would ask?",
    "Which promise feels worth keeping close?",
    "Where would a gentler pace help?",
    "What do you hope to remember next month?",
  ],
};
export function almanacAsk(natal: NatalPairs, turn: number) {
  const { stem, branch } = resolvePair(natal.day);
  return asks[stem.yinyang][(((turn + branch.index) % 12) + 12) % 12];
}

export function calendarFact(
  natal: NatalPairs,
  pair: string,
  span: "daily" | "monthly"
) {
  const { stem, branch } = resolvePair(pair);
  const god = tenGodOf(resolvePair(natal.day).stem, stem);
  return (
    "The " +
    (span === "daily" ? "day" : "month") +
    " brings " +
    god.english +
    " (" +
    god.hanzi +
    ") over the " +
    branch.animal +
    "."
  );
}
export function movementFacts(
  natal: NatalPairs,
  gears: { decade: string | null; month: string; day: string },
  gua: number | null
): Record<MovementKey, string> {
  const structure = readStructure(natal);
  const dm = resolvePair(natal.day).stem;
  const roots = structure.rootedIn;
  return {
    1: roots.length
      ? dm.hanzi +
        " takes root in the " +
        roots.join(" and ") +
        " branch" +
        (roots.length > 1 ? "es." : ".")
      : dm.hanzi + " has no root in the known branches.",
    2:
      "The visible stems read " +
      Object.values(natal)
        .filter((p): p is string => p !== null)
        .map(p => p[0])
        .join(", ") +
      ".",
    3: structure.channels.outputToWealth
      ? "Expression feeds wealth through the hidden or visible stems."
      : "The stems leave the passage from expression to wealth incomplete.",
    4: "The month command gives the form " + structure.structure + ".",
    5: "The day chamber rests in " + natal.day[1] + ".",
    6: gears.decade
      ? "The decade carries " +
        gears.decade[0] +
        " above " +
        gears.decade[1] +
        "."
      : "The decade awaits a timed opening.",
    7:
      "The solar month carries " +
      gears.month +
      " and the day carries " +
      gears.day +
      ".",
    8:
      gua === null
        ? "The compass reading awaits a birth gua."
        : "The birth gua is " + gua + ".",
  };
}
