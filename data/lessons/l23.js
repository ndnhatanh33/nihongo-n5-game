export default {
  no: 23, topic: 'Khi nào: ～とき, điều kiện と',
  vocab: `
ききます|聞きます|hỏi|v1
まわします|回します|vặn, xoay|v1
ひきます|引きます|kéo|v1
かえます|変えます|thay đổi|v2
さわります|触ります|chạm, sờ|v1
あるきます|歩きます|đi bộ|v1
わたります|渡ります|băng qua|v1
まがります|曲がります|rẽ|v1
さびしい|寂しい|buồn, cô đơn|i
おゆ|お湯|nước nóng
おと|音|âm thanh
サイズ||cỡ, kích thước
こしょう|故障|hỏng hóc
みち|道|con đường
こうさてん|交差点|ngã tư
しんごう|信号|đèn giao thông
かど|角|góc
はし|橋|cây cầu
ちゅうしゃじょう|駐車場|bãi đỗ xe
たてもの|建物|tòa nhà
でます|出ます|(tiền thừa) ra — おつりが～|v2
なんかいも|何回も|nhiều lần|x
～め|～目|thứ ~, số ~ (thứ tự)|x
`,
  dialog: {
    title: 'Hỏi đường đến bệnh viện',
    scene: 'Lan hỏi một người đi đường cách đến bệnh viện.',
    roles: { A: 'Lan', B: 'Người đi đường' },
    lines: `
A|すみません。 さくらびょういんは どこですか。|すみません。さくら病院はどこですか。|Xin lỗi, bệnh viện Sakura ở đâu ạ?
B|この みちを まっすぐ いって、ふたつめの しんごうを みぎへ まがって ください。|この道をまっすぐ行って、2つ目の信号を右へ曲がってください。|Chị đi thẳng đường này, rẽ phải ở đèn tín hiệu thứ hai.
A|ふたつめの しんごうですね。|2つ目の信号ですね。|Đèn tín hiệu thứ hai nhỉ.
B|ええ。 まがると、ひだりに ゆうびんきょくが あります。|ええ。曲がると、左に郵便局があります。|Vâng. Rẽ xong sẽ thấy bưu điện bên trái.
B|びょういんは ゆうびんきょくの となりです。|病院は郵便局の隣です。|Bệnh viện ở cạnh bưu điện.
A|わかりました。 あるいて なんぷんぐらい かかりますか。|わかりました。歩いて何分ぐらいかかりますか。|Tôi hiểu rồi. Đi bộ mất khoảng mấy phút ạ?
B|じゅっぷんぐらいです。 わからない とき、また きいて ください。|10分ぐらいです。わからないとき、また聞いてください。|Khoảng 10 phút. Khi không biết đường thì cứ hỏi lại nhé.
A|はい。 どうも ありがとう ございました。|はい。どうもありがとうございました。|Vâng. Cảm ơn anh nhiều.
`,
  },
  grammar: [
    { p: 'V / Aい / Aな / N の + とき、～', vi: 'Khi..., lúc...', ex: 'ひまな とき、えいが を みます', exVi: 'Khi rảnh tôi xem phim.' },
    { p: 'V(từ điển) とき / V(た) とき', vi: 'Trước hay sau hành động: いく とき (lúc sắp đi), いった とき (lúc đã đến nơi).', ex: 'にほん へ いく とき、かばん を かいました', exVi: 'Lúc (chuẩn bị) đi Nhật, tôi đã mua cặp.' },
    { p: 'V(từ điển) と、～', vi: 'Hễ / nếu làm... thì (kết quả tất yếu, chỉ đường, máy móc).', ex: 'この ボタン を おす と、おつり が でます', exVi: 'Hễ ấn nút này thì tiền thừa sẽ ra.' },
    { p: 'N を V (di chuyển)', vi: 'を chỉ nơi đi qua: わたります, まがります, あるきます.', ex: 'はし を わたります', exVi: 'Tôi đi qua cầu.' },
  ],
  sentences: `
ほん を かりる とき カード が いります|Khi mượn sách cần thẻ.
ひまな とき えいが を みます|Khi rảnh tôi xem phim.
この ボタン を おす と おつり が でます|Hễ ấn nút này thì tiền thừa sẽ ra.
みち が わからない とき わたし に きいて ください|Khi không biết đường hãy hỏi tôi.
かど を みぎ へ=に まがる と ぎんこう が あります|Rẽ phải ở góc đường là có ngân hàng.
こうさてん を わたって まっすぐ いって ください|Hãy qua ngã tư rồi đi thẳng.
`,
};
