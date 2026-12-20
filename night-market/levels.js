/* Midnight Echo level fixtures. Solutions are QA input, not player hints. */
window.ECHO_LEVELS = [
  {
    "name": "灯下初逢",
    "en": "A Light Left On",
    "hint": "让上一次的你留在开关上；这一轮，你可以穿过门，再去找星星。",
    "hintEn": "Leave your earlier self on the switch. This time, take the doorway and look for the star.",
    "map": [
      "###############",
      "##....###....##",
      "##.a..###..X.##",
      "#......#......#",
      "#......A......#",
      "#.S....#......#",
      "##....###..*.##",
      "##....###....##",
      "###############"
    ],
    "solutions": [
      "UUUR",
      "URRRRRRDRDRRUUUU"
    ]
  },
  {
    "name": "双潮通道",
    "en": "Two Tides",
    "hint": "第一道门只是起点。把第二位留在中层，下一位才有路走。",
    "hintEn": "The first gate is only the start. Leave someone on the middle landing so the next echo can get through.",
    "map": [
      "###############",
      "##.S........###",
      "##...a......###",
      "##########A####",
      "###.........b##",
      "####B##########",
      "##........X..##",
      "##.*.........##",
      "###############"
    ],
    "solutions": [
      "DRR",
      "DRRRRRRRDDRR",
      "DRRRRRRRDDLLLLLLDDDLURRRRRRR"
    ]
  },
  {
    "name": "雾里回廊",
    "en": "The Fog Gallery",
    "hint": "中层有两种差事：照看开关，或顺道拾起星星。哪一轮更方便绕行？",
    "hintEn": "The middle gallery has two jobs: hold the switch and collect the star. Which pass has time for both?",
    "map": [
      "###############",
      "#....#..*#X...#",
      "#.S..#...#....#",
      "###..A.#####..#",
      "###..#.#####..#",
      "###..#.#####..#",
      "#....#...B....#",
      "#.a..#..b#....#",
      "###############"
    ],
    "solutions": [
      "RDDDDDL",
      "RDR....RRUURRDLLDDDDDRR",
      "RDR....RRDDDRR.........RRRRUUUUULL"
    ]
  },
  {
    "name": "星迟一拍",
    "en": "A Star Out of Step",
    "hint": "想带走星星，就别总急着开门。听一听，门何时才会为后来者打开？",
    "hintEn": "If you want the star, don't rush to open the gate. Watch for the moment your earlier self lets you through.",
    "map": [
      "###############",
      "#....#..##X...#",
      "#...SA..##....#",
      "#.####..####..#",
      "#.##a#..##.#..#",
      "#.##.#...B.#..#",
      "#....#...#....#",
      "#...*#..b#....#",
      "###############"
    ],
    "solutions": [
      "LLLDDDDDRRRUUU",
      "..............RRDDDDDRR",
      "..............RRDDDRR..RRDRRUUUUULL"
    ]
  }
];
