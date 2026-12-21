export default {
  no: 13, topic: 'Mong muốn: ほしい・～たい',
  vocab: `
あそびます|遊びます|chơi|v1
およぎます|泳ぎます|bơi|v1
むかえます|迎えます|đón|v2
つかれます|疲れます|mệt|v2
けっこんします|結婚します|kết hôn|v3
かいものします|買い物します|mua sắm|v3
しょくじします|食事します|ăn cơm|v3
さんぽします|散歩します|đi dạo|v3
たいへん|大変|vất vả|na
ほしい|欲しい|muốn có|i
ひろい|広い|rộng|i
せまい|狭い|chật, hẹp|i
プール||bể bơi
かわ|川|sông
つり|釣り|câu cá
スキー||trượt tuyết
しゅうまつ|週末|cuối tuần
おしょうがつ|お正月|Tết
なにか|何か|cái gì đó|x
どこか||đâu đó|x
のどがかわきます|のどが渇きます|khát nước|v1
おなかがすきます||đói bụng|v1
びじゅつ|美術|mỹ thuật
～ごろ||khoảng ~ (thời điểm)|x
そうしましょう||nhất trí, hãy làm vậy đi|x|sou shimashou
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
ごちゅうもんは|ご注文は|Anh/chị dùng món gì ạ?|x|gochuumon wa
ていしょく|定食|cơm suất, cơm phần|x|teishoku
ぎゅうどん|牛どん|cơm thịt bò|x|gyuudon
しょうしょう おまち ください|少々 お待ち ください|Xin vui lòng đợi một chút|x|shoushou omachi kudasai
～で ございます||(lịch sự của です)|x|~de gozaimasu
べつべつに|別々に|riêng, riêng ra|x|betsubetsu ni
`,
  dialog: {
    title: 'Vào quán cà phê',
    scene: 'Hai người khát nước, vào quán và nói muốn uống gì.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ああ、のどが かわきましたね。|ああ、のどが渇きましたね。|Ôi, khát nước quá nhỉ.
B|ええ。 なにか のみたいですね。|ええ。何か飲みたいですね。|Ừ. Muốn uống gì đó nhỉ.
A|あの きっさてんに はいりませんか。|あの喫茶店に入りませんか。|Vào quán cà phê kia không?
B|ええ、はいりましょう。|ええ、入りましょう。|Ừ, vào đi.
---
A|ランさんは なにを のみますか。|ランさんは何を飲みますか。|Chị Lan uống gì?
B|わたしは つめたい ジュースが ほしいです。|私は冷たいジュースが欲しいです。|Tôi muốn nước ép lạnh.
A|わたしは コーヒーを のみたいです。 それから、ケーキも たべたいです。|私はコーヒーを飲みたいです。それから、ケーキも食べたいです。|Tôi muốn uống cà phê. Và cũng muốn ăn bánh ngọt.
B|いいですね。 わたしも ケーキを たべます。|いいですね。私もケーキを食べます。|Hay đấy. Tôi cũng ăn bánh.
`,
  },
  grammar: [
    { p: 'わたし は N が ほしい です', vi: 'Muốn có cái gì (ほしい là tính từ い).', ex: 'わたし は くるま が ほしい です', exVi: 'Tôi muốn có ô tô.' },
    { p: 'V(bỏ ます) たい です', vi: 'Muốn làm gì. Biến đổi như tính từ い: たくない, たかった.', ex: 'にほん へ いきたい です', exVi: 'Tôi muốn đi Nhật.' },
    { p: 'N (nơi) へ V(bỏ ます) / N に いきます', vi: 'Đi đâu để làm gì (に chỉ mục đích).', ex: 'デパート へ かいもの に いきます', exVi: 'Tôi đi bách hóa để mua sắm.' },
    { p: 'なにか / どこか', vi: 'Cái gì đó / đâu đó (thường lược bỏ を, へ phía sau).', ex: 'なにか たべたい です', exVi: 'Tôi muốn ăn gì đó.' },
  ],
  sentences: `
わたし は あたらしい くるま が ほしい です|Tôi muốn có ô tô mới.
わたし は にほん へ=に いきたい です|Tôi muốn đi Nhật.
デパート へ=に かいもの に いきます|Tôi đi bách hóa để mua sắm.
こうえん へ=に さんぽ に いきます|Tôi đi công viên để đi dạo.
おなか が すきました|Tôi đói bụng rồi.
しゅうまつ に うみ で およぎたい です|Cuối tuần tôi muốn bơi ở biển.
`,
};
