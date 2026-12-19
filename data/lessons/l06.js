export default {
  no: 6, topic: 'Hành động: を・で・～ませんか',
  vocab: `
たべます|食べます|ăn|v2
のみます|飲みます|uống|v1
すいます|吸います|hút (thuốc)|v1
みます|見ます|xem, nhìn|v2
ききます|聞きます|nghe|v1
よみます|読みます|đọc|v1
かきます|書きます|viết|v1
かいます|買います|mua|v1
とります|撮ります|chụp (ảnh)|v1
します||làm, chơi|v3
あいます|会います|gặp|v1
ごはん||cơm, bữa ăn
あさごはん|朝ごはん|bữa sáng
ひるごはん|昼ごはん|bữa trưa
ばんごはん|晩ごはん|bữa tối
パン||bánh mì
たまご|卵|trứng
にく|肉|thịt
さかな|魚|cá
やさい|野菜|rau
くだもの|果物|hoa quả
みず|水|nước
おちゃ|お茶|trà
ジュース||nước ép
てがみ|手紙|thư
しゃしん|写真|ảnh
えいが|映画|phim
いっしょに||cùng nhau|x
ときどき|時々|thỉnh thoảng|x
いつも||luôn luôn|x
こうちゃ|紅茶|trà đen
ぎゅうにゅう|牛乳|sữa bò (ミルク)
ビール||bia
おさけ|お酒|rượu, rượu sake
たばこ||thuốc lá
レポート||báo cáo
ビデオ||băng video, đầu video
みせ|店|cửa hàng, tiệm
にわ|庭|vườn
しゅくだい|宿題|bài tập về nhà
テニス||quần vợt
サッカー||bóng đá
おはなみ|お花見|ngắm hoa anh đào
なに|何|cái gì|x
ちょっと||một chút|x
それから||sau đó, tiếp theo|x
ええ||vâng, được|x
いいですね||được đấy nhỉ, hay quá|x
わかりました||tôi hiểu rồi, vâng ạ|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
なんですか|何ですか|Có gì đấy ạ? / Vâng, có tôi.|x|nan desu ka
じゃ、また あした|じゃ、また 明日|Hẹn gặp lại ngày mai|x|ja mata ashita
`,
  dialog: {
    title: 'Rủ đi xem phim',
    scene: 'Lan rủ anh Tanaka thứ Bảy đi xem phim.',
    roles: { A: 'Lan', B: 'Tanaka' },
    lines: `
A|たなかさん、どようびに えいがを みませんか。|田中さん、土曜日に映画を見ませんか。|Anh Tanaka, thứ Bảy mình đi xem phim không?
B|いいですね。 どこで みますか。|いいですね。どこで見ますか。|Hay đấy. Xem ở đâu?
A|うめだで みましょう。|梅田で見ましょう。|Xem ở Umeda đi.
B|なんじに あいましょうか。|何時に会いましょうか。|Mấy giờ mình gặp nhau?
A|にじに えきで あいましょう。|2時に駅で会いましょう。|2 giờ mình gặp nhau ở ga nhé.
B|わかりました。 それから ばんごはんを たべましょう。|わかりました。それから晩ごはんを食べましょう。|Được. Sau đó mình ăn tối nhé.
A|ええ、そう しましょう。|ええ、そうしましょう。|Ừ, làm vậy đi.
B|じゃ、また どようびに。|じゃ、また土曜日に。|Vậy hẹn thứ Bảy nhé.
`,
  },
  grammar: [
    { p: 'N を V (ngoại động từ)', vi: 'を (đọc "o") chỉ đối tượng của hành động.', ex: 'パン を たべます', exVi: 'Tôi ăn bánh mì.' },
    { p: 'なに を V か', vi: 'Hỏi "làm gì / ăn gì / mua gì?".', ex: 'なに を のみます か', exVi: 'Bạn uống gì?' },
    { p: 'N (nơi chốn) で V', vi: 'で chỉ nơi xảy ra hành động.', ex: 'としょかん で べんきょうします', exVi: 'Tôi học ở thư viện.' },
    { p: 'V ませんか', vi: 'Rủ rê lịch sự: "...không?"', ex: 'いっしょに えいが を みませんか', exVi: 'Cùng đi xem phim không?' },
    { p: 'V ましょう', vi: 'Đề nghị: "Chúng ta hãy...".', ex: 'ちょっと やすみましょう', exVi: 'Chúng ta nghỉ một chút nhé.' },
  ],
  sentences: `
わたし は まいあさ パン を たべます|Mỗi sáng tôi ăn bánh mì.
ミラーさん は としょかん で ほん を よみます|Anh Miller đọc sách ở thư viện.
いっしょに えいが を みませんか|Cùng xem phim với mình không?
わたし は デパート で くつ を かいました|Tôi đã mua giày ở cửa hàng bách hóa.
なに を のみます か|Bạn uống gì?
えき で ともだち に あいます|Tôi gặp bạn ở nhà ga.
`,
};
