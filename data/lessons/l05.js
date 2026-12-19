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
`,
  grammar: [
    { p: 'N (nơi chốn) へ いきます / きます / かえります', vi: 'へ (đọc "e") chỉ hướng di chuyển. Có thể thay bằng に.', ex: 'あした がっこう へ いきます', exVi: 'Ngày mai tôi đi đến trường.' },
    { p: 'N (phương tiện) で いきます', vi: 'で chỉ phương tiện. Đi bộ thì nói あるいて (không có で).', ex: 'でんしゃ で いきます', exVi: 'Tôi đi bằng tàu điện.' },
    { p: 'N (người) と V', vi: 'と = cùng với ai. Một mình: ひとりで.', ex: 'ともだち と いきます', exVi: 'Tôi đi cùng bạn.' },
    { p: 'いつ V か', vi: 'Hỏi "khi nào?" (không dùng に sau いつ).', ex: 'いつ にほん へ きました か', exVi: 'Bạn đến Nhật khi nào?' },
  ],
  sentences: `
わたし は あした がっこう へ=に いきます|Ngày mai tôi đi đến trường.
ハンさん は でんしゃ で うち へ=に かえります|Hân về nhà bằng tàu điện.
わたし は ともだち と スーパー へ=に いきます|Tôi đi siêu thị cùng bạn.
かれ は らいしゅう にほん へ=に きます|Tuần sau anh ấy sẽ đến Nhật.
たんじょうび は いつ です か|Sinh nhật bạn là khi nào?
わたし は バス で えき へ=に いきました|Tôi đã đi đến ga bằng xe buýt.
`,
};
