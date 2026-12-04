// Each consecutive pair of pillars shares a poetic image, starting with Jia Zi.
const images = [
  ["Sea Gold", "海中金"],
  ["Furnace Fire", "爐中火"],
  ["Great Forest Wood", "大林木"],
  ["Roadside Earth", "路旁土"],
  ["Sword Edge Gold", "劍鋒金"],
  ["Mountaintop Fire", "山頭火"],
  ["Stream Water", "澗下水"],
  ["City Wall Earth", "城頭土"],
  ["White Wax Gold", "白蠟金"],
  ["Willow Wood", "楊柳木"],
  ["Spring Water", "泉中水"],
  ["Rooftop Earth", "屋上土"],
  ["Thunderbolt Fire", "霹靂火"],
  ["Pine and Cypress Wood", "松柏木"],
  ["Long Flowing Water", "長流水"],
  ["Gold in Sand", "沙中金"],
  ["Mountain Foot Fire", "山下火"],
  ["Level Ground Wood", "平地木"],
  ["Wall Earth", "壁上土"],
  ["Gold Leaf", "金箔金"],
  ["Lamp Fire", "覆燈火"],
  ["Heavenly River Water", "天河水"],
  ["Great Road Earth", "大驛土"],
  ["Jewelry Gold", "釵釧金"],
  ["Mulberry Wood", "桑柘木"],
  ["Great Stream Water", "大溪水"],
  ["Earth in Sand", "沙中土"],
  ["Fire in the Sky", "天上火"],
  ["Pomegranate Wood", "石榴木"],
  ["Great Sea Water", "大海水"],
] as const;

export function naYinOf(stem: number, branch: number) {
  if (!Number.isInteger(stem) || stem < 0 || stem > 9) return null;
  for (let i = stem; i < 60; i += 10) {
    if (i % 12 === branch) return images[Math.floor(i / 2)];
  }
  return null;
}
