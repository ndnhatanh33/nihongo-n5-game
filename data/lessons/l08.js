export default {
  no: 8, topic: 'Tính từ い và な',
  vocab: `
きれい||đẹp, sạch|na
しずか|静か|yên tĩnh|na
にぎやか||náo nhiệt|na
ゆうめい|有名|nổi tiếng|na
しんせつ|親切|tốt bụng|na
げんき|元気|khỏe|na
ひま|暇|rảnh|na
べんり|便利|tiện lợi|na
ハンサム||đẹp trai|na
おおきい|大きい|to, lớn|i
ちいさい|小さい|nhỏ|i
あたらしい|新しい|mới|i
ふるい|古い|cũ|i
いい||tốt|i
わるい|悪い|xấu, tệ|i
あつい|暑い|nóng (thời tiết)|i
さむい|寒い|lạnh (thời tiết)|i
むずかしい|難しい|khó|i
やさしい|易しい|dễ|i
たかい|高い|đắt, cao|i
やすい|安い|rẻ|i
おもしろい||thú vị|i
おいしい||ngon|i
いそがしい|忙しい|bận|i
たのしい|楽しい|vui|i
しろい|白い|trắng|i
くろい|黒い|đen|i
あかい|赤い|đỏ|i
やま|山|núi
まち|町|thị trấn, phố
たべもの|食べ物|đồ ăn
どう||thế nào|x
どんな||như thế nào (+N)|x
とても||rất|x
あまり||không ~ lắm (+phủ định)|x
すてき||đẹp, hay|na
つめたい|冷たい|lạnh, buốt (cảm giác)|i
ひくい|低い|thấp|i
あおい|青い|xanh da trời|i
さくら|桜|anh đào (hoa, cây)
ところ|所|nơi, chỗ
りょう|寮|ký túc xá
レストラン||nhà hàng
せいかつ|生活|cuộc sống, sinh hoạt
しごと|仕事|công việc
そして||và, thêm nữa (nối hai câu)|x
～が、～||~, nhưng ~|x|~ga ~
おげんきですか|お元気ですか|anh/chị có khỏe không?|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
もう いっぱい いかがですか|もう 一杯 いかがですか|Anh/chị dùng thêm một chén/ly nữa nhé?|x|mou ippai ikaga desu ka
いいえ、けっこうです|いいえ、結構です|Không, đủ rồi ạ|x|iie kekkou desu
もう ～ですね||Đã ~ rồi nhỉ|x|mou ~ desu ne
そろそろ しつれいします|そろそろ 失礼します|Đã đến lúc tôi phải xin phép về|x|sorosoro shitsurei shimasu
いいえ||Không có gì, không sao cả|x|iie
また いらっしゃって ください||Lần sau anh/chị lại đến chơi nhé|x|mata irasshatte kudasai
`,
  dialog: {
    title: 'Hỏi chuyện cuộc sống ở Osaka',
    scene: 'Anh Tanaka hỏi Lan về Osaka, công việc và thời tiết Việt Nam.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ランさん、おおさかは どうですか。|ランさん、大阪はどうですか。|Chị Lan thấy Osaka thế nào?
B|とても にぎやかです。 たべものも おいしいです。|とてもにぎやかです。食べ物もおいしいです。|Rất nhộn nhịp. Đồ ăn cũng ngon.
A|しごとは どうですか。|仕事はどうですか。|Công việc thế nào?
B|あまり いそがしくないです。 でも、にほんごは むずかしいです。|あまり忙しくないです。でも、日本語は難しいです。|Không bận lắm. Nhưng tiếng Nhật khó.
A|ベトナムは いま あついですか。|ベトナムは今暑いですか。|Việt Nam bây giờ có nóng không?
B|ええ、とても あついです。|ええ、とても暑いです。|Vâng, rất nóng.
---
B|あ、もう おそいですね。 そろそろ しつれいします。|あ、もう遅いですね。そろそろ失礼します。|Ồ, muộn rồi nhỉ. Tôi xin phép về.
A|そうですか。 また いらっしゃって ください。|そうですか。またいらっしゃってください。|Thế à. Chị lại đến chơi nhé.
`,
  },
  grammar: [
    { p: 'N は Aい です / Aな です', vi: 'Tính từ làm vị ngữ. Tính từ な bỏ な khi đứng trước です.', ex: 'さくら は きれい です', exVi: 'Hoa anh đào đẹp.' },
    { p: 'Aい → Aくない です', vi: 'Phủ định tính từ い: bỏ い thêm くないです. Ngoại lệ: いい → よくないです.', ex: 'この ほん は おもしろくない です', exVi: 'Quyển sách này không thú vị.' },
    { p: 'Aな → Aじゃ ありません', vi: 'Phủ định tính từ な.', ex: 'この まち は しずか じゃ ありません', exVi: 'Thị trấn này không yên tĩnh.' },
    { p: 'Aい N / Aな N', vi: 'Tính từ bổ nghĩa cho danh từ: giữ い, giữ な.', ex: 'にぎやかな まち です', exVi: 'Là thị trấn náo nhiệt.' },
    { p: 'あまり ～ません / ないです', vi: '"Không ... lắm". とても = rất (dùng câu khẳng định).', ex: 'あまり さむくない です', exVi: 'Không lạnh lắm.' },
  ],
  sentences: `
さくら は きれい です|Hoa anh đào đẹp.
にほん の たべもの は おいしい です|Đồ ăn Nhật ngon.
この ほん は あまり おもしろくない です|Quyển sách này không thú vị lắm.
ハノイ は にぎやかな まち です|Hà Nội là thành phố náo nhiệt.
ふじさん は たかい やま です|Núi Phú Sĩ là ngọn núi cao.
にほん の せいかつ は どう です か|Cuộc sống ở Nhật thế nào?
`,
};
