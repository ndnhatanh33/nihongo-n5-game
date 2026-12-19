export default {
  no: 14, topic: 'Thể て: ～てください・～ています',
  vocab: `
つけます||bật (điện, máy)|v2
けします|消します|tắt|v1
あけます|開けます|mở|v2
しめます|閉めます|đóng|v2
いそぎます|急ぎます|vội|v1
まちます|待ちます|đợi|v1
もちます|持ちます|cầm, mang|v1
とります|取ります|lấy|v1
てつだいます|手伝います|giúp|v1
よびます|呼びます|gọi|v1
はなします|話します|nói chuyện|v1
つかいます|使います|dùng|v1
とめます|止めます|dừng, đỗ|v2
みせます|見せます|cho xem|v2
すわります|座ります|ngồi|v1
たちます|立ちます|đứng|v1
はいります|入ります|vào|v1
でます|出ます|ra|v2
ふります|降ります|(mưa) rơi|v1
コピーします||photocopy|v3
しお|塩|muối
さとう|砂糖|đường
よみかた|読み方|cách đọc
ゆっくり||chậm rãi|x
すぐ||ngay lập tức|x
また||lại|x
あとで||sau|x
もうすこし|もう少し|thêm chút nữa|x
おしえます|教えます|nói, cho biết (địa chỉ) — じゅうしょを～|v2
でんき|電気|điện, đèn điện
エアコン||máy điều hòa
パスポート||hộ chiếu
なまえ|名前|tên
じゅうしょ|住所|địa chỉ
ちず|地図|bản đồ
もんだい|問題|câu hỏi, vấn đề
こたえ|答え|câu trả lời
～かた|～方|cách ~|x
まっすぐ||thẳng|x
もう～||thêm ~|x
さあ||nào, thôi (thúc giục)|x
あれ？||ơ! (ngạc nhiên)|x|are
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
しんごうを みぎへ まがって ください|信号を 右へ 曲がって ください|Hãy rẽ phải ở chỗ đèn tín hiệu|x|shingou o migi e magatte kudasai
これで おねがいします|これで お願いします|Gửi anh tiền này|x|kore de onegaishimasu
おつり|お釣り|tiền thừa, tiền thối lại|x|otsuri
`,
  grammar: [
    { p: 'Thể て (nhóm I)', vi: 'い・ち・り→って; み・び・に→んで; き→いて; ぎ→いで; し→して. Ngoại lệ: いきます→いって.', ex: 'かきます → かいて、 のみます → のんで', exVi: 'viết → viết (thể て), uống → uống (thể て)' },
    { p: 'Thể て (nhóm II, III)', vi: 'Nhóm II: bỏ ます + て. Nhóm III: します→して, きます→きて.', ex: 'たべます → たべて、 します → して', exVi: '' },
    { p: 'V て ください', vi: 'Hãy làm... (nhờ vả, yêu cầu lịch sự).', ex: 'まど を あけて ください', exVi: 'Hãy mở cửa sổ giúp tôi.' },
    { p: 'V て います', vi: 'Đang làm gì (hành động đang diễn ra).', ex: 'いま ほん を よんで います', exVi: 'Bây giờ tôi đang đọc sách.' },
    { p: 'V(bỏ ます) ましょうか', vi: 'Đề nghị giúp: "Để tôi... nhé?"', ex: 'にもつ を もちましょうか', exVi: 'Để tôi mang hành lý giúp nhé?' },
  ],
  sentences: `
まど を あけて ください|Hãy mở cửa sổ ra.
ちょっと まって ください|Xin đợi một chút.
ミラーさん は いま ほん を よんで います|Anh Miller đang đọc sách.
しお を とって ください|Lấy giúp tôi lọ muối.
そと は あめ が ふって います|Ngoài trời đang mưa.
もうすこし ゆっくり はなして ください|Xin hãy nói chậm hơn một chút.
`,
};
