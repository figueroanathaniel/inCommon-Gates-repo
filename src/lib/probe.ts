import {
  probePillar,
  resolvePair,
  type NatalPairs,
} from "../../contracts/bazi";
import { branchMeetings, stemMeetings, TIE_NAMES } from "./meet";

export function inspectProbe(
  natal: NatalPairs,
  pair: string,
  decade: string | null = null
) {
  const probe = resolvePair(pair);
  const ties = Object.entries({ ...natal, decade }).flatMap(([palace, p]) => {
    if (!p) return [];
    const other = resolvePair(p);
    const relation = (a: string, b: string, kind: keyof typeof TIE_NAMES) => ({
      palace,
      kind,
      label: a + b + TIE_NAMES[kind].hanzi,
      source: "Zi Ping stem and branch meetings",
    });
    return [
      ...stemMeetings(other.stem.index, probe.stem.index).map(t =>
        relation(other.stem.hanzi, probe.stem.hanzi, t.kind)
      ),
      ...branchMeetings(other.branch.index, probe.branch.index).map(t =>
        relation(other.branch.hanzi, probe.branch.hanzi, t.kind)
      ),
    ];
  });
  return { ...probePillar(natal, pair), ties };
}
