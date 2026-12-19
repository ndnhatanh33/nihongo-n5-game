export default {
  no: 12, topic: 'Quá khứ tính từ & so sánh',
  vocab: `
かんたん|簡単|đơn giản|na
ちかい|近い|gần|i
とおい|遠い|xa|i
はやい|速い|nhanh|i
おそい|遅い|chậm, muộn|i
おおい|多い|nhiều (người)|i
すくない|少ない|ít (người)|i
あたたかい|暖かい|ấm|i
すずしい|涼しい|mát|i
あまい|甘い|ngọt|i
からい|辛い|cay|i
おもい|重い|nặng|i
かるい|軽い|nhẹ|i
きせつ|季節|mùa
はる|春|mùa xuân
なつ|夏|mùa hè
あき|秋|mùa thu
ふゆ|冬|mùa đông
てんき|天気|thời tiết
あめ|雨|mưa
ゆき|雪|tuyết
ホテル||khách sạn
くうこう|空港|sân bay
うみ|海|biển
パーティー||bữa tiệc
おまつり|お祭り|lễ hội
どちら||cái nào (trong 2)|x
いちばん||nhất|x
ずっと||(hơn) hẳn|x
はじめて|初めて|lần đầu|x
いい||chọn, dùng (cà phê) — コーヒーが～|i
せかい|世界|thế giới
すきやき|すき焼き|sukiyaki (lẩu thịt bò, rau)
さしみ|刺身|sashimi (gỏi cá sống)
すし||sushi
てんぷら||tempura (hải sản, rau tẩm bột chiên)
ぶたにく|豚肉|thịt lợn
とりにく|とり肉|thịt gà
ぎゅうにく|牛肉|thịt bò
レモン||chanh
いけばな|生け花|nghệ thuật cắm hoa
もみじ|紅葉|lá đỏ, cây lá đỏ
どちらも||cả hai|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
ただいま||Tôi đã về đây|x|tadaima
おかえりなさい|お帰りなさい|Anh/chị đã về đấy à|x|okaerinasai
わあ、すごい ひとですね|わあ、すごい 人ですね|Ôi, đông người quá nhỉ!|x|waa sugoi hito desu ne
つかれました|疲れました|Tôi mệt rồi|x|tsukaremashita
`,
  dialog: {
    title: 'Kể về chuyến đi Hokkaido',
    scene: 'Anh Tanaka hỏi Lan về chuyến du lịch Hokkaido.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ランさん、ほっかいどうの りょこうは どうでしたか。|ランさん、北海道の旅行はどうでしたか。|Chuyến du lịch Hokkaido của chị thế nào?
B|とても たのしかったです。|とても楽しかったです。|Rất vui ạ.
A|てんきは よかったですか。|天気はよかったですか。|Thời tiết có đẹp không?
B|いいえ、あまり よくなかったです。 さむかったです。|いいえ、あまりよくなかったです。寒かったです。|Không, không đẹp lắm. Trời lạnh.
A|たべものは どうでしたか。|食べ物はどうでしたか。|Đồ ăn thế nào?
B|おいしかったです。 さかなが いちばん おいしかったです。|おいしかったです。魚がいちばんおいしかったです。|Ngon lắm. Cá là ngon nhất.
A|いいですね。 ほっかいどうは なつと ふゆと どちらが いいですか。|いいですね。北海道は夏と冬とどちらがいいですか。|Hay quá. Hokkaido thì mùa hè với mùa đông, mùa nào đẹp hơn?
B|ふゆの ほうが いいです。 ゆきが きれいですから。|冬のほうがいいです。雪がきれいですから。|Mùa đông thì hơn. Vì tuyết đẹp.
`,
  },
  grammar: [
    { p: 'Aい → Aかった です / Aくなかった です', vi: 'Quá khứ tính từ い. いい → よかったです.', ex: 'きのう は さむかった です', exVi: 'Hôm qua trời lạnh.' },
    { p: 'Aな / N → でした / じゃ ありませんでした', vi: 'Quá khứ tính từ な và danh từ.', ex: 'しけん は かんたん でした', exVi: 'Bài thi đã dễ.' },
    { p: 'N1 は N2 より A です', vi: 'So sánh: N1 ... hơn N2.', ex: 'ベトナム は にほん より あつい です', exVi: 'Việt Nam nóng hơn Nhật.' },
    { p: 'N1 と N2 と どちら が A ですか → N の ほう が A です', vi: 'Hỏi và trả lời so sánh giữa 2 thứ.', ex: 'なつ の ほう が すき です', exVi: 'Tôi thích mùa hè hơn.' },
    { p: 'N1 の なか で なに / どこ / だれ が いちばん A ですか', vi: 'So sánh nhất trong một nhóm.', ex: 'きせつ の なか で はる が いちばん すき です', exVi: 'Trong các mùa tôi thích mùa xuân nhất.' },
  ],
  sentences: `
きのう は さむかった です|Hôm qua trời lạnh.
ベトナム は にほん より あつい です|Việt Nam nóng hơn Nhật.
サッカー と やきゅう と どちら が すき です か|Bóng đá và bóng chày, bạn thích cái nào hơn?
サッカー の ほう が すき です|Tôi thích bóng đá hơn.
くだもの の なか で なに が いちばん すき です か|Trong các loại hoa quả bạn thích loại nào nhất?
きのう の パーティー は たのしかった です|Bữa tiệc hôm qua rất vui.
`,
};
