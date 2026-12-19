export default {
  no: 20, topic: 'Thể thông thường (văn nói thân mật)',
  vocab: `
いります|要ります|cần|v1
しらべます|調べます|tìm hiểu, tra cứu|v2
なおします|直します|sửa|v1
しゅうりします|修理します|sửa chữa|v3
でんわします|電話します|gọi điện thoại|v3
ぼく|僕|tớ (nam giới)
きみ|君|cậu
うん||ừ|x
ううん||không (thân mật)|x
ことば||từ, ngôn ngữ
きもの|着物|kimono
ビザ||visa
はじめ|初め|ban đầu
おわり|終わり|kết thúc, cuối
こっち||phía này (thân mật)|x
どっち||phía nào (thân mật)|x
みんなで||mọi người cùng|x
～くん|～君|anh ~, cậu ~ (thân mật, thường cho nam)|x
そっち||phía đó (thân mật của そちら)|x
あっち||phía kia (thân mật của あちら)|x
～けど||~ nhưng (thân mật của が)|x
おなかがいっぱいです||(tôi) no rồi|x|onaka ga ippai desu
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
よかったら||nếu anh/chị thích thì|x|yokattara
いろいろ||nhiều thứ|x|iroiro
`,
  grammar: [
    { p: 'Thể lịch sự ↔ thể thông thường (động từ)', vi: 'いきます→いく, いきません→いかない, いきました→いった, いきませんでした→いかなかった.', ex: 'あした どこ へ いく?', exVi: 'Mai cậu đi đâu?' },
    { p: 'Tính từ / danh từ thể thông thường', vi: 'Aい: たかい / たかくない / たかかった. Aな・N: ひまだ / ひまじゃない / ひまだった.', ex: 'きょう は ひま だ', exVi: 'Hôm nay tớ rảnh.' },
    { p: 'Câu hỏi thân mật', vi: 'Bỏ か, lên giọng cuối câu. Danh từ / tính từ な thường bỏ だ: ひま?', ex: 'コーヒー のむ?', exVi: 'Uống cà phê không?' },
    { p: 'うん / ううん', vi: 'Trả lời thân mật: ừ / không.', ex: 'うん、のむ', exVi: 'Ừ, uống.' },
  ],
  sentences: `
きのう なに を たべた?|Hôm qua cậu ăn gì?
ぼく は コーヒー が すき だ|Tớ thích cà phê.
いっしょに かえらない?|Về cùng nhau không?
わからない ことば を じしょ で しらべた|Tớ đã tra từ không hiểu bằng từ điển.
あした は がっこう へ=に いかない|Mai tớ không đi học.
ビザ が いる?|Có cần visa không?
`,
};
