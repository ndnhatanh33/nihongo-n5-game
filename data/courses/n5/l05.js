export default {
  no: 5, topic: 'Đi lại: いきます・きます・かえります',
  vocab: `
いきます|行きます|đi|v1
きます|来ます|đến|v3
かえります|帰ります|về|v1
がっこう|学校|trường học
スーパー||siêu thị
えき|駅|nhà ga
ひこうき|飛行機|máy bay
ふね|船|thuyền, tàu thủy
でんしゃ|電車|tàu điện
バス||xe buýt
タクシー||taxi
じてんしゃ|自転車|xe đạp
あるいて|歩いて|đi bộ|x
ひと|人|người
ともだち|友達|bạn bè
かれ|彼|anh ấy
かのじょ|彼女|cô ấy
かぞく|家族|gia đình
ひとりで|一人で|một mình|x
せんしゅう|先週|tuần trước
こんしゅう|今週|tuần này
らいしゅう|来週|tuần sau
せんげつ|先月|tháng trước
らいげつ|来月|tháng sau
きょねん|去年|năm ngoái
らいねん|来年|năm sau
たんじょうび|誕生日|sinh nhật
いつ||khi nào|x
ちかてつ|地下鉄|tàu điện ngầm
しんかんせん|新幹線|tàu Shinkansen
こんげつ|今月|tháng này
ことし|今年|năm nay
～ねん|～年|năm ~|x
なんねん|何年|mấy năm, năm nào|x
～がつ|～月|tháng ~|x
なんがつ|何月|tháng mấy|x
ついたち|1日|ngày mồng 1
ふつか|2日|ngày mồng 2, 2 ngày
みっか|3日|ngày mồng 3, 3 ngày
よっか|4日|ngày mồng 4, 4 ngày
いつか|5日|ngày mồng 5, 5 ngày
むいか|6日|ngày mồng 6, 6 ngày
なのか|7日|ngày mồng 7, 7 ngày
ようか|8日|ngày mồng 8, 8 ngày
ここのか|9日|ngày mồng 9, 9 ngày
とおか|10日|ngày mồng 10, 10 ngày
じゅうよっか|14日|ngày 14, 14 ngày
はつか|20日|ngày 20, 20 ngày
にじゅうよっか|24日|ngày 24, 24 ngày
～にち|～日|ngày ~, ~ ngày|x
なんにち|何日|ngày mấy, mấy ngày|x
そうですね||ừ, nhỉ|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
どうも ありがとう ございました||Xin cám ơn anh/chị rất nhiều|x|doumo arigatou gozaimashita
どう いたしまして||Không có gì đâu|x|dou itashimashite
～ばんせん|～番線|sân ga số ~|x|~bansen
つぎの|次の|tiếp theo|x|tsugi no
ふつう|普通|tàu thường (dừng mọi ga)|x|futsuu
きゅうこう|急行|tàu tốc hành|x|kyuukou
とっきゅう|特急|tàu tốc hành đặc biệt|x|tokkyuu
`,
  dialog: {
    title: 'Kế hoạch cuối tuần',
    scene: 'Anh Tanaka hỏi Lan ngày mai đi đâu, với ai, bằng gì.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ランさん、あした どこへ いきますか。|ランさん、あしたどこへ行きますか。|Chị Lan, ngày mai chị đi đâu?
B|きょうとへ いきます。|京都へ行きます。|Tôi đi Kyoto.
A|だれと いきますか。|だれと行きますか。|Chị đi với ai?
B|ともだちと いきます。|友達と行きます。|Tôi đi với bạn.
A|なんで いきますか。|何で行きますか。|Chị đi bằng gì?
B|でんしゃで いきます。 たなかさんは？|電車で行きます。田中さんは？|Tôi đi bằng tàu điện. Còn anh Tanaka?
A|わたしは どこも いきません。|私はどこも行きません。|Tôi không đi đâu cả.
B|そうですか。 じゃ、また げつようび。|そうですか。じゃ、また月曜日。|Thế à. Vậy hẹn gặp lại thứ Hai.
`,
  },
  grammar: [
    { p: 'N (nơi chốn) へ いきます / きます / かえります', vi: 'へ (đọc "e") chỉ hướng di chuyển. Có thể thay bằng に.', ex: 'あした がっこう へ いきます', exVi: 'Ngày mai tôi đi đến trường.' },
    { p: 'N (phương tiện) で いきます', vi: 'で chỉ phương tiện. Đi bộ thì nói あるいて (không có で).', ex: 'でんしゃ で いきます', exVi: 'Tôi đi bằng tàu điện.' },
    { p: 'N (người) と V', vi: 'と = cùng với ai. Một mình: ひとりで.', ex: 'ともだち と いきます', exVi: 'Tôi đi cùng bạn.' },
    { p: 'いつ V か', vi: 'Hỏi "khi nào?" (không dùng に sau いつ).', ex: 'いつ にほん へ きました か', exVi: 'Bạn đến Nhật khi nào?' },
  ],
  sentences: `
わたし は あした がっこう へ=に いきます|Ngày mai tôi đi đến trường.
ミラーさん は でんしゃ で うち へ=に かえります|Anh Miller về nhà bằng tàu điện.
わたし は ともだち と スーパー へ=に いきます|Tôi đi siêu thị cùng bạn.
かれ は らいしゅう にほん へ=に きます|Tuần sau anh ấy sẽ đến Nhật.
たんじょうび は いつ です か|Sinh nhật bạn là khi nào?
わたし は バス で えき へ=に いきました|Tôi đã đi đến ga bằng xe buýt.
`,
};
