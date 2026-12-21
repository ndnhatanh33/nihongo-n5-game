export default {
  no: 15, topic: 'Cho phép & cấm đoán, trạng thái',
  vocab: `
おきます|置きます|đặt, để|v1
つくります|作ります|làm, chế tạo|v1
うります|売ります|bán|v1
しります|知ります|biết|v1
すみます|住みます|sống, ở|v1
けんきゅうします|研究します|nghiên cứu|v3
しりょう|資料|tài liệu
じこくひょう|時刻表|bảng giờ tàu
ふく|服|quần áo
せいひん|製品|sản phẩm
ソフト||phần mềm
けいざい|経済|kinh tế
しやくしょ|市役所|tòa thị chính
こうこう|高校|trường cấp 3
はいしゃ|歯医者|nha sĩ
どくしん|独身|độc thân
みなさん|皆さん|mọi người, các bạn
カタログ||ca-ta-lô
でんしじしょ|電子辞書|kim từ điển (từ điển điện tử)
すみません||xin lỗi|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
おもいだします|思い出します|nhớ lại, hồi tưởng|x|omoidashimasu
いらっしゃいます||(kính ngữ của います)|x|irasshaimasu
`,
  dialog: {
    title: 'Xem ảnh gia đình',
    scene: 'Lan cho anh Tanaka xem ảnh gia đình.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
B|これは わたしの かぞくの しゃしんです。|これは私の家族の写真です。|Đây là ảnh gia đình tôi.
A|みても いいですか。|見てもいいですか。|Tôi xem được không?
B|ええ、どうぞ。|ええ、どうぞ。|Vâng, mời anh.
A|この ひとは だれですか。|この人はだれですか。|Người này là ai vậy?
B|あにです。 ハノイの ぎんこうで はたらいて います。|兄です。ハノイの銀行で働いています。|Anh trai tôi. Anh ấy làm ở ngân hàng tại Hà Nội.
A|けっこんして いますか。|結婚していますか。|Anh ấy đã kết hôn chưa?
B|はい。 こどもが ふたり います。|はい。子どもが2人います。|Rồi. Anh ấy có hai con.
A|ランさんの ごりょうしんは？|ランさんのご両親は？|Còn bố mẹ chị Lan?
B|ダナンに すんで います。|ダナンに住んでいます。|Bố mẹ tôi sống ở Đà Nẵng.
`,
  },
  grammar: [
    { p: 'V て も いい です か', vi: 'Xin phép: "Tôi ... có được không?"', ex: 'しゃしん を とって も いい です か', exVi: 'Tôi chụp ảnh có được không?' },
    { p: 'V て は いけません', vi: 'Cấm: "Không được làm...".', ex: 'ここ で たばこ を すって は いけません', exVi: 'Không được hút thuốc ở đây.' },
    { p: 'V て います (trạng thái)', vi: 'Trạng thái kết quả, thói quen, nghề nghiệp: すんでいます, しっています, けっこんしています.', ex: 'わたし は ハノイ に すんで います', exVi: 'Tôi sống ở Hà Nội.' },
    { p: 'しって います / しりません', vi: 'Chú ý: "biết" dùng しっています, nhưng "không biết" là しりません.', ex: 'いいえ、しりません', exVi: 'Không, tôi không biết.' },
  ],
  sentences: `
しゃしん を とって も いい です か|Tôi chụp ảnh có được không?
ここ で たばこ を すって は いけません|Không được hút thuốc ở đây.
わたし は ハノイ に すんで います|Tôi sống ở Hà Nội.
せんせい の でんわばんごう を しって います か|Bạn có biết số điện thoại của thầy không?
この ほん を かりて も いい です か|Tôi mượn quyển sách này được không?
あね は けっこんして います|Chị gái tôi đã kết hôn.
`,
};
