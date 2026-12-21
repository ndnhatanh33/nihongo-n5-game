export default {
  no: 16, topic: 'Nối câu bằng て, ～てから',
  vocab: `
のります|乗ります|lên (tàu, xe)|v1
おります|降ります|xuống (tàu, xe)|v2
のりかえます|乗り換えます|chuyển (tàu, xe)|v2
あびます|浴びます|tắm (vòi sen)|v2
いれます|入れます|cho vào|v2
だします|出します|lấy ra, nộp|v1
おろします|下ろします|rút (tiền)|v1
やめます||bỏ, thôi|v2
おします|押します|ấn, bấm|v1
わかい|若い|trẻ|i
ながい|長い|dài|i
みじかい|短い|ngắn|i
あかるい|明るい|sáng|i
くらい|暗い|tối|i
からだ|体|cơ thể
あたま|頭|đầu
かみ|髪|tóc
かお|顔|mặt
め|目|mắt
みみ|耳|tai
はな|鼻|mũi
くち|口|miệng
は|歯|răng
おなか||bụng
あし|足|chân
せ|背|chiều cao
シャワー||vòi sen
みどり|緑|màu xanh lá
どうやって||làm thế nào|x
はいります|入ります|vào (đại học) — だいがくに～|v1
でます|出ます|ra, tốt nghiệp (đại học) — だいがくを～|v2
のみます|飲みます|uống (bia, rượu)|v1
はじめます|始めます|bắt đầu|v2
けんがくします|見学します|tham quan kiến tập|v3
でんわします|電話します|gọi điện thoại|v3
サービス||dịch vụ
ジョギング||chạy bộ
おてら|お寺|chùa
じんじゃ|神社|đền thờ Thần đạo
～ばん|～番|số ~|x
どの～||~ nào (từ 3 cái trở lên)|x
どれ||cái nào (từ 3 cái trở lên)|x
すごいですね||tuyệt quá nhỉ! / kinh quá nhỉ!|x
いいえ、まだまだです||không, tôi còn phải cố nhiều (khiêm tốn khi được khen)|x|iie madamada desu
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
おひきだしですか|お引き出しですか|Anh/chị rút tiền ạ?|x|ohikidashi desu ka
まず||trước hết, đầu tiên|x|mazu
つぎに|次に|tiếp theo, sau đó|x|tsugi ni
キャッシュカード||thẻ rút tiền, thẻ ATM|x|kyasshukaado
あんしょうばんごう|暗証番号|mã số bí mật|x|anshou bangou
きんがく|金額|số tiền, khoản tiền|x|kingaku
かくにん|確認|sự xác nhận, kiểm tra lại|x|kakunin
ボタン||nút|x|botan
`,
  dialog: {
    title: 'Mua vé ở máy bán vé',
    scene: 'Nhân viên nhà ga chỉ Lan cách mua vé tàu.',
    roles: { A: 'Lan', B: 'Nhân viên nhà ga' },
    lines: `
A|すみません。 きっぷの かいかたを おしえて ください。|すみません。切符の買い方を教えてください。|Xin lỗi, chỉ tôi cách mua vé với.
B|どこまで いきますか。|どこまで行きますか。|Chị đi đến đâu?
A|きょうとまで いきます。|京都まで行きます。|Tôi đi Kyoto.
B|じゃ、まず ここに おかねを いれて ください。|じゃ、まず、ここにお金を入れてください。|Vậy trước tiên chị cho tiền vào đây.
A|はい。|はい。|Vâng.
B|つぎに この 「ごひゃくろくじゅう」の ボタンを おして ください。|次にこの「560」のボタンを押してください。|Tiếp theo chị bấm nút "560" này.
A|おしました。|押しました。|Tôi bấm rồi.
B|それから、きっぷと おつりを とって ください。|それから、切符とお釣りを取ってください。|Rồi chị lấy vé và tiền thừa.
A|わかりました。 ありがとう ございました。|わかりました。ありがとうございました。|Tôi hiểu rồi. Cảm ơn anh.
`,
  },
  grammar: [
    { p: 'V1 て、V2 て、V3', vi: 'Nối nhiều hành động theo thứ tự thời gian. Thì của câu do động từ cuối quyết định.', ex: 'あさ おきて、シャワー を あびて、がっこう へ いきます', exVi: 'Sáng dậy, tắm rồi đi học.' },
    { p: 'Aい → Aくて / Aな・N → で', vi: 'Nối tính từ, danh từ: "vừa... vừa...".', ex: 'この へや は ひろくて あかるい です', exVi: 'Căn phòng này rộng và sáng.' },
    { p: 'V1 て から、V2', vi: 'Sau khi làm V1 thì làm V2.', ex: 'しごと が おわって から、のみ に いきます', exVi: 'Sau khi xong việc tôi đi uống.' },
    { p: 'N1 は N2 が A', vi: 'Mô tả đặc điểm: N1 có N2 thế nào.', ex: 'ミラーさん は かみ が ながい です', exVi: 'Anh Miller có mái tóc dài.' },
  ],
  sentences: `
あさ おきて シャワー を あびます|Sáng dậy tôi tắm vòi sen.
うち へ=に かえって から ばんごはん を たべます|Sau khi về nhà tôi ăn tối.
ミラーさん は かみ が ながい です|Anh Miller có mái tóc dài.
この へや は ひろくて あかるい です|Căn phòng này rộng và sáng.
どうやって だいがく へ=に いきます か|Bạn đến trường đại học bằng cách nào?
えき で でんしゃ に のります|Tôi lên tàu điện ở nhà ga.
`,
};
