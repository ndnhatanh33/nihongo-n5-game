export default {
  no: 11, topic: 'Số đếm & lượng từ',
  vocab: `
かかります||mất, tốn (thời gian, tiền)|v1
ひとつ|一つ|1 cái
ふたつ|二つ|2 cái
みっつ|三つ|3 cái
よっつ|四つ|4 cái
いつつ|五つ|5 cái
むっつ|六つ|6 cái
ななつ|七つ|7 cái
やっつ|八つ|8 cái
ここのつ|九つ|9 cái
とお|十|10 cái
いくつ||mấy cái|x
ひとり|一人|1 người
ふたり|二人|2 người
りんご||quả táo
みかん||quả quýt
きって|切手|tem
ふうとう|封筒|phong bì
りょうしん|両親|bố mẹ
きょうだい|兄弟|anh chị em
あに|兄|anh trai (tôi)
あね|姉|chị gái (tôi)
おとうと|弟|em trai (tôi)
いもうと|妹|em gái (tôi)
がいこく|外国|nước ngoài
どのくらい||bao lâu|x
ぜんぶで|全部で|tổng cộng|x
みんな||mọi người|x
います||có (con) — こどもが～|v2
やすみます|休みます|nghỉ (làm việc) — かいしゃを～|v1
～にん|～人|~ người|x
～だい|～台|~ chiếc (máy móc, xe cộ)|x
～まい|～枚|~ tờ, tấm (vật mỏng)|x
～かい|～回|~ lần|x
サンドイッチ||bánh sandwich
カレーライス||cơm cà ri
アイスクリーム||kem
はがき||bưu thiếp
おにいさん|お兄さん|anh trai (của người khác)
おねえさん|お姉さん|chị gái (của người khác)
おとうとさん|弟さん|em trai (của người khác)
いもうとさん|妹さん|em gái (của người khác)
りゅうがくせい|留学生|lưu học sinh
クラス||lớp học
～じかん|～時間|~ tiếng (giờ)|x
～しゅうかん|～週間|~ tuần|x
～かげつ|～か月|~ tháng|x
～ねん|～年|~ năm|x
～ぐらい||khoảng ~|x
～だけ||chỉ ~|x
かしこまりました||tôi đã rõ rồi ạ (lịch sự)|x
います||ở (Nhật) — にほんに～|v2
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
いい おてんきですね|いい お天気ですね|Trời đẹp nhỉ|x|ii otenki desu ne
おでかけですか|お出かけですか|Anh/chị đi ra ngoài đấy à?|x|odekake desu ka
ちょっと ～まで||Tôi đi ~ một chút|x|chotto ~made
いって らっしゃい|行って らっしゃい|Anh/chị đi nhé|x|itte rasshai
いって きます|行って きます|Tôi đi đây|x|itte kimasu
ふなびん|船便|(gửi) bằng đường biển|x|funabin
こうくうびん|航空便|(gửi) bằng đường hàng không (エアメール)|x|koukuubin
おねがいします|お願いします|Nhờ anh/chị|x|onegaishimasu
`,
  dialog: {
    title: 'Ở bưu điện',
    scene: 'Lan mua tem và gửi bưu kiện về Việt Nam.',
    roles: { A: 'Nhân viên bưu điện', B: 'Lan' },
    lines: `
B|すみません。 はちじゅうえんの きってを ごまい ください。|すみません。80円の切手を5枚ください。|Xin lỗi, cho tôi 5 con tem 80 yên.
A|はい。 ぜんぶで よんひゃくえんです。|はい。全部で400円です。|Vâng. Tất cả là 400 yên.
B|それから、この にもつを ベトナムまで おねがいします。|それから、この荷物をベトナムまでお願いします。|Và gửi giúp tôi kiện hàng này đi Việt Nam.
A|こうくうびんですか。|航空便ですか。|Gửi đường hàng không ạ?
B|はい。 なんにち ぐらい かかりますか。|はい。何日ぐらいかかりますか。|Vâng. Mất khoảng mấy ngày ạ?
A|いつかぐらい かかります。|5日ぐらいかかります。|Mất khoảng 5 ngày.
B|いくらですか。|いくらですか。|Bao nhiêu tiền ạ?
A|にせんはっぴゃくえんです。|2,800円です。|2.800 yên.
B|じゃ、おねがいします。|じゃ、お願いします。|Vậy nhờ chị.
`,
  },
  grammar: [
    { p: 'N を [số lượng] V', vi: 'Lượng từ đứng ngay trước động từ, không cần trợ từ.', ex: 'りんご を みっつ かいました', exVi: 'Tôi đã mua 3 quả táo.' },
    { p: '～つ / ～にん / ～まい / ～だい', vi: 'Lượng từ: ~つ (đồ vật chung, đến 10), ~にん (người; 1 người=ひとり, 2=ふたり), ~まい (vật mỏng), ~だい (máy, xe).', ex: 'きって を ごまい ください', exVi: 'Cho tôi 5 con tem.' },
    { p: '[khoảng thời gian] に ～かい', vi: 'Tần suất: trong bao lâu bao nhiêu lần.', ex: 'いっしゅうかん に にかい およぎます', exVi: 'Một tuần tôi bơi 2 lần.' },
    { p: 'どのくらい かかります か / ～ぐらい', vi: 'Hỏi mất bao lâu; ぐらい = khoảng.', ex: 'ハノイ まで ひこうき で にじかん ぐらい かかります', exVi: 'Đến Hà Nội bằng máy bay mất khoảng 2 tiếng.' },
  ],
  sentences: `
りんご を みっつ かいました|Tôi đã mua 3 quả táo.
わたし は あね が ふたり います|Tôi có 2 chị gái.
きって を ごまい ください|Cho tôi 5 con tem.
うち から がっこう まで じてんしゃ で にじゅっぷん かかります|Từ nhà đến trường đi xe đạp mất 20 phút.
いっしゅうかん に なんかい スーパー へ=に いきます か|Một tuần bạn đi siêu thị mấy lần?
わたし は にほん に いちねん いました|Tôi đã ở Nhật 1 năm.
`,
};
