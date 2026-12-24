import type { Story } from "./types";

// 昔話「桃太郎」をもとに、子ども向けにやさしく書いた文章（2026-12-24 確認済み）。{name} が主人公の名前に置き換わる。
export const momotaro: Story = {
  id: "momotaro",
  title: "ももたろう",
  heroRole: "ももたろう",
  pages: [
    {
      background: "village-mountain",
      pieces: [
        { art: "house", x: -0.3, z: 0.9, h: 2.6 },
        { art: "tree", x: 2.9, z: 1.2, h: 3.0 },
        { art: "ojiisan", x: -1.9, z: 2.8, h: 2.2 },
        { art: "obaasan", x: 1.7, z: 2.8, h: 2.1 },
      ],
      text: [
        "むかしむかし、ある むらに、おじいさんと おばあさんが すんでいました。",
        "おじいさんは やまへ しばかりに、おばあさんは かわへ せんたくに いきました。",
      ],
    },
    {
      background: "river",
      pieces: [
        { art: "obaasan", x: -2.0, z: 2.2, h: 2.1 },
        { art: "peach", x: 1.2, z: 3.2, h: 1.6 },
        { art: "wave", x: 0.4, z: 4.4, h: 0.8 },
      ],
      text: [
        "おばあさんが かわで せんたくを していると、",
        "どんぶらこ、どんぶらこと、おおきな ももが ながれてきました。",
      ],
    },
    {
      background: "house-inside",
      pieces: [
        { art: "ojiisan", x: -2.3, z: 2.0, h: 2.2 },
        { art: "obaasan", x: 2.3, z: 2.0, h: 2.1 },
        { art: "peach-open", x: 0, z: 2.4, h: 1.4 },
        { art: "hero", x: 0, z: 3.6, h: 1.7 },
      ],
      text: [
        "ももを いえに もってかえって きろうとすると、ももが ぱかっと われて、げんきな あかちゃんが うまれました。",
        "ふたりは その こに「{name}」と なまえを つけました。",
      ],
    },
    {
      background: "village",
      pieces: [
        { art: "house", x: 2.4, z: 0.9, h: 2.4 },
        { art: "ojiisan", x: 0.9, z: 2.2, h: 2.0 },
        { art: "obaasan", x: 2.6, z: 2.6, h: 1.9 },
        { art: "hero", x: -1.4, z: 3.2, h: 2.4 },
      ],
      text: [
        "{name}は すくすく おおきく なりました。",
        "あるひ、おにがしまの おにが むらで わるさを していると ききました。",
        "「おにを こらしめに いってきます！」",
      ],
    },
    {
      background: "village-mountain",
      pieces: [
        { art: "obaasan", x: -2.0, z: 2.2, h: 2.1 },
        { art: "kibidango", x: -0.5, z: 3.6, h: 0.9 },
        { art: "hero", x: 1.3, z: 3.0, h: 2.4 },
      ],
      text: [
        "おばあさんは おいしい きびだんごを つくってくれました。",
        "{name}は きびだんごを こしに つけて、げんきに でかけました。",
      ],
    },
    {
      background: "road",
      pieces: [
        { art: "tree", x: 2.9, z: 1.0, h: 3.0 },
        { art: "hero", x: -1.5, z: 3.0, h: 2.4 },
        { art: "dog", x: 1.4, z: 3.3, h: 1.5, flip: true },
        { art: "kibidango", x: 0, z: 4.3, h: 0.7 },
      ],
      text: [
        "みちを あるいていると、いぬに あいました。",
        "「{name}、{name}、どこへ いくの？」",
        "「おにがしまへ、おにを こらしめに。」",
        "いぬは きびだんごを ひとつ もらって、なかまに なりました。",
      ],
    },
    {
      background: "road",
      pieces: [
        { art: "pheasant", x: 2.7, z: 2.2, h: 1.4, flip: true },
        { art: "monkey", x: 1.2, z: 3.0, h: 1.6, flip: true },
        { art: "hero", x: -2.0, z: 3.0, h: 2.4 },
        { art: "dog", x: -0.4, z: 3.8, h: 1.4 },
      ],
      text: [
        "つぎに さると、それから きじにも あいました。",
        "みんな きびだんごを もらって、なかまに なりました。",
      ],
    },
    {
      background: "sea",
      pieces: [
        { art: "pheasant", x: 2.6, z: 1.8, h: 1.3 },
        { art: "hero", x: 0, z: 2.9, h: 2.2 },
        { art: "boat", x: 0, z: 3.7, h: 1.4 },
        { art: "dog", x: -1.5, z: 3.5, h: 1.2 },
        { art: "monkey", x: 1.5, z: 3.5, h: 1.3 },
      ],
      text: [
        "{name}たちは ふねに のって、ひろい うみを こえ、",
        "おにがしまへ むかいました。",
      ],
    },
    {
      background: "oni-island",
      pieces: [
        { art: "oni-blue", x: 3.0, z: 1.6, h: 2.4, flip: true },
        { art: "oni", x: 1.5, z: 2.2, h: 3.0, flip: true },
        { art: "pheasant", x: -0.2, z: 2.6, h: 1.2 },
        { art: "hero", x: -1.5, z: 3.3, h: 2.4 },
        { art: "dog", x: -2.9, z: 3.9, h: 1.2 },
        { art: "monkey", x: 0.1, z: 4.1, h: 1.3 },
      ],
      text: [
        "いぬは かみつき、さるは ひっかき、きじは つつきました。",
        "{name}も ちからいっぱい がんばりました。",
        "おには「まいった！もう わるいことは しません」と あやまりました。",
      ],
    },
    {
      background: "village-mountain",
      pieces: [
        { art: "ojiisan", x: -2.5, z: 2.2, h: 2.1 },
        { art: "obaasan", x: 2.5, z: 2.2, h: 2.0 },
        { art: "pheasant", x: 1.2, z: 2.0, h: 1.2 },
        { art: "hero", x: 0, z: 3.0, h: 2.4 },
        { art: "treasure", x: -1.0, z: 4.3, h: 1.1 },
        { art: "dog", x: 1.3, z: 4.2, h: 1.2 },
        { art: "monkey", x: 2.6, z: 4.0, h: 1.2 },
      ],
      text: [
        "{name}たちは たからものを もって、むらへ かえりました。",
        "おじいさんと おばあさんは おおよろこび。",
        "みんな なかよく、しあわせに くらしました。めでたし、めでたし。",
      ],
    },
  ],
};
