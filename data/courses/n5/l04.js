export default {
  no: 4, topic: 'Thời gian & động từ ～ます',
  vocab: `
おきます|起きます|thức dậy|v2
ねます|寝ます|ngủ|v2
はたらきます|働きます|làm việc|v1
やすみます|休みます|nghỉ|v1
べんきょうします|勉強します|học|v3
おわります|終わります|kết thúc|v1
デパート||cửa hàng bách hóa
ぎんこう|銀行|ngân hàng
ゆうびんきょく|郵便局|bưu điện
としょかん|図書館|thư viện
いま|今|bây giờ
なんじ|何時|mấy giờ
はん|半|rưỡi
ごぜん|午前|sáng (AM)
ごご|午後|chiều (PM)
あさ|朝|buổi sáng
ひる|昼|buổi trưa
ばん|晩|buổi tối
よる|夜|ban đêm
きのう||hôm qua
きょう||hôm nay
あした||ngày mai
まいあさ|毎朝|mỗi sáng
まいばん|毎晩|mỗi tối
にちようび|日曜日|Chủ nhật
げつようび|月曜日|thứ Hai
やすみ|休み|nghỉ, ngày nghỉ
しけん|試験|kỳ thi
びじゅつかん|美術館|bảo tàng mỹ thuật
～じ|～時|~ giờ|x
～ふん|～分|~ phút (～ふん/～ぷん)|x
なんぷん|何分|mấy phút|x
おととい||hôm kia
あさって||ngày kia
けさ|今朝|sáng nay
こんばん|今晩|tối nay
ひるやすみ|昼休み|nghỉ trưa
かいぎ|会議|cuộc họp, hội nghị
まいにち|毎日|hàng ngày, mỗi ngày
かようび|火曜日|thứ Ba
すいようび|水曜日|thứ Tư
もくようび|木曜日|thứ Năm
きんようび|金曜日|thứ Sáu
どようび|土曜日|thứ Bảy
なんようび|何曜日|thứ mấy
～から||~ từ|x
～まで||~ đến|x
～と～||~ và ~ (nối danh từ)|x
たいへんですね|大変ですね|anh/chị vất vả quá|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
ばんごう|番号|số|x|bangou
なんばん|何番|số bao nhiêu, số mấy|x|nanban
そちら||ông/bà, phía ông/bà|x|sochira
`,
  dialog: {
    title: 'Gọi điện hỏi giờ mở cửa',
    scene: 'Lan gọi điện đến bảo tàng mỹ thuật hỏi giờ mở cửa và ngày nghỉ.',
    roles: { A: 'Lan', B: 'Nhân viên bảo tàng' },
    lines: `
B|はい、さくら びじゅつかんです。|はい、さくら美術館です。|Vâng, bảo tàng mỹ thuật Sakura xin nghe.
A|すみません。 そちらは なんじからですか。|すみません。そちらは何時からですか。|Xin lỗi, bên mình mở cửa từ mấy giờ ạ?
B|ごぜん くじからです。|午前9時からです。|Từ 9 giờ sáng ạ.
A|なんじまでですか。|何時までですか。|Đến mấy giờ ạ?
B|ごご ごじまでです。|午後5時までです。|Đến 5 giờ chiều ạ.
A|げつようびは やすみですか。|月曜日は休みですか。|Thứ Hai có nghỉ không ạ?
B|はい、げつようびは やすみです。|はい、月曜日は休みです。|Vâng, thứ Hai nghỉ ạ.
A|わかりました。 どうも ありがとう ございました。|わかりました。どうもありがとうございました。|Tôi hiểu rồi. Cảm ơn chị nhiều.
`,
  },
  grammar: [
    { p: 'いま ～じ ～ふん です', vi: 'Nói giờ. Chú ý: 4じ=よじ, 7じ=しちじ, 9じ=くじ.', ex: 'いま ごご よじ はん です', exVi: 'Bây giờ là 4 giờ rưỡi chiều.' },
    { p: 'V ます / ません / ました / ませんでした', vi: 'Hiện tại–tương lai khẳng định / phủ định; quá khứ khẳng định / phủ định.', ex: 'きのう べんきょうしませんでした', exVi: 'Hôm qua tôi đã không học.' },
    { p: 'N (thời điểm) に V', vi: 'に chỉ thời điểm có con số (giờ, ngày). Không dùng に với きょう, あした, まいあさ...', ex: 'ろくじ に おきます', exVi: 'Tôi dậy lúc 6 giờ.' },
    { p: 'N1 から N2 まで', vi: 'Từ N1 đến N2 (thời gian hoặc địa điểm).', ex: 'くじ から ごじ まで はたらきます', exVi: 'Tôi làm việc từ 9 giờ đến 5 giờ.' },
  ],
  sentences: `
わたし は まいあさ ろくじ に おきます|Mỗi sáng tôi dậy lúc 6 giờ.
ぎんこう は くじ から さんじ まで です|Ngân hàng mở từ 9 giờ đến 3 giờ.
わたし は きのう べんきょうしました|Hôm qua tôi đã học bài.
ミラーさん は じゅういちじ に ねます|Anh Miller đi ngủ lúc 11 giờ.
あした は やすみ です|Ngày mai là ngày nghỉ.
しけん は なんじ に おわります か|Kỳ thi kết thúc lúc mấy giờ?
`,
};
