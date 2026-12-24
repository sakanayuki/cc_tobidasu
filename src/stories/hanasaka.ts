import type { Story } from "./types";

// 昔話「花咲かじいさん」をもとに、子ども向けにやさしく書いた文章（2026-12-24 確認済み）。主人公（やさしいおじいさん）が
// {name} に置き換わる。シロが死んでしまう場面は、小さな子向けに「いなくなってしまった」とやわらげている。
export const hanasaka: Story = {
  id: "hanasaka",
  title: "はなさかじいさん",
  heroRole: "おじいさん",
  pages: [
    {
      background: "village",
      pieces: [
        { art: "house", x: 2.5, z: 0.9, h: 2.4 },
        { art: "hero", x: -1.5, z: 3.0, h: 2.4 },
        { art: "obaasan", x: 0.6, z: 2.6, h: 2.1 },
        { art: "shiro", x: 2.0, z: 3.8, h: 1.2, flip: true },
      ],
      text: [
        "むかしむかし、ある むらに、やさしい {name}と おばあさんが すんでいました。",
        "ふたりは シロという いぬを、とても かわいがっていました。",
      ],
    },
    {
      background: "field",
      pieces: [
        { art: "tree", x: 2.9, z: 1.0, h: 3.0 },
        { art: "hero", x: -1.3, z: 3.0, h: 2.4 },
        { art: "shiro", x: 0.8, z: 3.5, h: 1.2, flip: true },
        { art: "coins", x: 0.2, z: 4.5, h: 0.8 },
      ],
      text: [
        "あるひ、シロが はたけで「ここ ほれ、ワンワン」と なきました。",
        "{name}が ほってみると、きんかや ぎんかが ざくざく でてきました。",
      ],
    },
    {
      background: "village",
      pieces: [
        { art: "house", x: -2.6, z: 0.9, h: 2.4 },
        { art: "hero", x: -2.4, z: 2.4, h: 2.2 },
        { art: "shiro", x: -0.3, z: 3.5, h: 1.2 },
        { art: "neighbor", x: 1.4, z: 3.0, h: 2.4, flip: true },
      ],
      text: [
        "それを みていた となりの いじわるじいさんは、",
        "シロを むりやり つれていって しまいました。",
      ],
    },
    {
      background: "field",
      pieces: [
        { art: "neighbor", x: -1.9, z: 2.6, h: 2.4 },
        { art: "junk", x: -0.4, z: 3.9, h: 0.7 },
        { art: "hero", x: 1.3, z: 3.0, h: 2.4, flip: true },
        { art: "sapling", x: 2.7, z: 3.4, h: 1.2 },
      ],
      text: [
        "いじわるじいさんが ほっても、でてくるのは ガラクタばかり。",
        "シロは とおくへ いってしまいました。",
        "{name}は シロを おもって、ちいさな きを うえました。",
      ],
    },
    {
      background: "house-yard",
      pieces: [
        { art: "bigtree", x: -2.5, z: 1.2, h: 3.6 },
        { art: "hero", x: -0.2, z: 3.0, h: 2.4 },
        { art: "usu", x: 1.7, z: 3.4, h: 1.2 },
        { art: "coins", x: 1.4, z: 4.5, h: 0.7 },
      ],
      text: [
        "きは みるみる おおきく そだちました。",
        "{name}が その きで うすを つくって おもちを つくと、おもちが こばんに かわりました。",
      ],
    },
    {
      background: "house-yard",
      pieces: [
        { art: "neighbor", x: -1.2, z: 3.0, h: 2.4 },
        { art: "usu", x: 0.8, z: 3.4, h: 1.2 },
        { art: "fire", x: 2.4, z: 3.0, h: 1.4 },
        { art: "junk", x: -0.1, z: 4.4, h: 0.7 },
      ],
      text: [
        "いじわるじいさんも うすを かりて おもちを つきましたが、でてきたのは ガラクタ。",
        "おこって、うすを もやして しまいました。",
      ],
    },
    {
      background: "field-wind",
      pieces: [
        { art: "sakura", x: 1.7, z: 1.6, h: 3.4 },
        { art: "hero", x: -1.4, z: 3.0, h: 2.4 },
      ],
      text: [
        "{name}は のこった はいを もらって かえりました。",
        "かぜが ふいて、はいが かれきに かかると、ぱあっと さくらの はなが さきました。",
      ],
    },
    {
      background: "village-sakura",
      pieces: [
        { art: "sakura", x: -2.7, z: 1.3, h: 3.4 },
        { art: "sakura", x: 2.7, z: 1.3, h: 3.4, flip: true },
        { art: "hero", x: 0, z: 3.2, h: 2.4 },
      ],
      text: [
        "「かれきに はなを さかせましょう！」",
        "{name}が はいを まくと、むらじゅうの きに さくらが さきました。",
      ],
    },
    {
      background: "road-sakura",
      pieces: [
        { art: "sakura", x: -2.9, z: 1.2, h: 3.2 },
        { art: "tono", x: 1.3, z: 2.5, h: 2.4, flip: true },
        { art: "hero", x: -1.3, z: 3.2, h: 2.4 },
        { art: "neighbor", x: 3.0, z: 3.7, h: 2.0, flip: true },
      ],
      text: [
        "とおりかかった とのさまは おおよろこび。{name}に たくさんの ごほうびを くださいました。",
        "いじわるじいさんも まねを しましたが、はいが とのさまの めに はいって、しかられて しまいました。",
      ],
    },
    {
      background: "village-sakura",
      pieces: [
        { art: "sakura", x: -2.7, z: 1.2, h: 3.4 },
        { art: "sakura", x: 2.7, z: 1.2, h: 3.4, flip: true },
        { art: "hero", x: -0.9, z: 3.0, h: 2.4 },
        { art: "obaasan", x: 0.9, z: 3.0, h: 2.1, flip: true },
      ],
      text: [
        "{name}と おばあさんは、さくらの したで シロの ことを おもいだしながら、",
        "いつまでも なかよく くらしました。めでたし、めでたし。",
      ],
    },
  ],
};
