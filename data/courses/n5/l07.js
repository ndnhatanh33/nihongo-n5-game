export default {
  no: 7, topic: 'Công cụ, cho – nhận',
  vocab: `
きります|切ります|cắt|v1
おくります|送ります|gửi|v1
あげます||cho, tặng|v2
もらいます||nhận|v1
かします|貸します|cho mượn|v1
かります|借ります|mượn|v2
おしえます|教えます|dạy|v2
ならいます|習います|học (từ ai đó)|v1
かけます||gọi (điện thoại)|v2
て|手|tay
はし||đũa
スプーン||thìa
ナイフ||dao
フォーク||dĩa
はさみ||kéo
パソコン||máy tính cá nhân
メール||thư điện tử
プレゼント||quà tặng
にもつ|荷物|hành lý, đồ đạc
おかね|お金|tiền
きっぷ|切符|vé
ちち|父|bố (tôi)
はは|母|mẹ (tôi)
おとうさん|お父さん|bố (người khác)
おかあさん|お母さん|mẹ (người khác)
もう||đã, rồi|x
まだ||chưa|x
ケータイ||điện thoại di động
ねんがじょう|年賀状|thiệp mừng năm mới
パンチ||cái đục lỗ
ホッチキス||cái dập ghim
セロテープ||băng dính
けしゴム|消しゴム|cục tẩy
かみ|紙|giấy
はな|花|hoa
シャツ||áo sơ mi
クリスマス||Giáng sinh
これから||từ bây giờ, sau đây|x
すてきですね||hay nhỉ, đẹp nhỉ|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
いらっしゃい||Rất hoan nghênh anh/chị đã đến chơi|x|irasshai
どうぞ おあがり ください|どうぞ お上がり ください|Mời anh/chị vào (nhà)|x|douzo oagari kudasai
しつれいします|失礼します|Xin phép tôi vào / xin phép ~|x|shitsurei shimasu
～は いかがですか||Anh/chị dùng ~ nhé?|x|~wa ikaga desu ka
いただきます||Mời mọi người dùng (trước khi ăn uống)|x|itadakimasu
ごちそうさまでした||Cám ơn vì bữa ăn ngon (sau khi ăn)|x|gochisousama deshita
`,
  dialog: {
    title: 'Đến nhà anh Tanaka chơi',
    scene: 'Lan mang quà đến thăm nhà anh Tanaka.',
    roles: { A: 'Lan', B: 'Tanaka' },
    lines: `
B|いらっしゃい。 どうぞ。|いらっしゃい。どうぞ。|Chào mừng chị. Mời vào.
A|しつれいします。|失礼します。|Xin phép anh.
A|あのう、これ、ベトナムの おみやげです。|あのう、これ、ベトナムのお土産です。|À, đây là quà từ Việt Nam.
B|わあ、すてきな ハンカチですね。 ありがとう ございます。|わあ、すてきなハンカチですね。ありがとうございます。|Ôi, chiếc khăn đẹp quá. Cảm ơn chị.
B|おちゃは いかがですか。|お茶はいかがですか。|Chị dùng trà nhé?
A|はい、いただきます。|はい、いただきます。|Vâng, tôi xin.
---
B|ランさん、もう ひるごはんを たべましたか。|ランさん、もう昼ごはんを食べましたか。|Chị Lan ăn trưa chưa?
A|いいえ、まだです。|いいえ、まだです。|Chưa ạ.
B|じゃ、いっしょに たべましょう。|じゃ、一緒に食べましょう。|Vậy mình cùng ăn nhé.
`,
  },
  grammar: [
    { p: 'N (công cụ) で V', vi: 'で chỉ công cụ, phương tiện, ngôn ngữ.', ex: 'はし で たべます', exVi: 'Tôi ăn bằng đũa.' },
    { p: 'N (người) に あげます / かします / おしえます', vi: 'に chỉ người nhận hành động (cho ai, cho ai mượn, dạy ai).', ex: 'ともだち に ほん を あげます', exVi: 'Tôi tặng sách cho bạn.' },
    { p: 'N (người) に / から もらいます / かります / ならいます', vi: 'Nhận / mượn / học TỪ ai: dùng に hoặc から.', ex: 'せんせい に にほんご を ならいます', exVi: 'Tôi học tiếng Nhật từ thầy giáo.' },
    { p: 'もう V ました', vi: '"Đã ... rồi". Trả lời phủ định: いいえ、まだです.', ex: 'もう ひるごはん を たべました か', exVi: 'Bạn ăn trưa chưa?' },
  ],
  sentences: `
わたし は はし で ごはん を たべます|Tôi ăn cơm bằng đũa.
わたし は はは に プレゼント を あげました|Tôi đã tặng quà cho mẹ.
ミラーさん は ともだち に=から ほん を もらいました|Anh Miller đã nhận sách từ bạn.
もう ひるごはん を たべました か|Bạn đã ăn trưa chưa?
にほんご で メール を かきます|Tôi viết email bằng tiếng Nhật.
わたし は せんせい に にほんご を ならいます|Tôi học tiếng Nhật từ thầy giáo.
`,
};
