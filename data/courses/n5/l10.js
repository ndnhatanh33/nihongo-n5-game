export default {
  no: 10, topic: 'Tồn tại & vị trí: あります・います',
  vocab: `
います||có, ở (người, động vật)|v2
いろいろ||nhiều loại|na
おとこのひと|男の人|người đàn ông
おんなのひと|女の人|người phụ nữ
おとこのこ|男の子|bé trai
おんなのこ|女の子|bé gái
いぬ|犬|con chó
ねこ|猫|con mèo
き|木|cây
もの|物|đồ vật
はこ|箱|cái hộp
れいぞうこ|冷蔵庫|tủ lạnh
テーブル||cái bàn
ベッド||giường
ドア||cửa
まど|窓|cửa sổ
こうえん|公園|công viên
きっさてん|喫茶店|quán cà phê
ほんや|本屋|hiệu sách
うえ|上|trên
した|下|dưới
まえ|前|trước
うしろ||sau
みぎ|右|bên phải
ひだり|左|bên trái
なか|中|trong
そと|外|ngoài
となり|隣|bên cạnh
ちかく|近く|gần
あいだ|間|giữa
あります||có, ở (tồn tại, dùng cho đồ vật)|v1
パンダ||gấu trúc
ぞう|象|con voi
でんち|電池|pin
スイッチ||công tắc
たな|棚|giá sách, kệ
ポスト||hòm thư, hộp thư
ビル||tòa nhà
エーティーエム|ATM|máy rút tiền tự động
コンビニ||cửa hàng tiện lợi
～や|～屋|hiệu ~, cửa hàng ~|x
のりば|乗り場|điểm đón (taxi, tàu...)
けん|県|tỉnh
～や～など||~ và ~, v.v.|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
どうも すみません||Cám ơn|x|doumo sumimasen
ナンプラー||nampla, nước mắm|x|nanpuraa
コーナー||góc, khu vực|x|koonaa
いちばん した|いちばん 下|ở dưới cùng|x|ichiban shita
`,
  dialog: {
    title: 'Hỏi đường và tìm đồ',
    scene: 'Lan hỏi bưu điện ở đâu, rồi tìm pin trong cửa hàng tiện lợi.',
    roles: { A: 'Lan', B: 'Người đi đường / Nhân viên' },
    lines: `
A|すみません。 この ちかくに ゆうびんきょくが ありますか。|すみません。この近くに郵便局がありますか。|Xin lỗi, gần đây có bưu điện không?
B|ええ、あります。 あの ぎんこうの となりです。|ええ、あります。あの銀行の隣です。|Có. Ở cạnh ngân hàng kia.
A|ぎんこうの となりですね。|銀行の隣ですね。|Cạnh ngân hàng nhỉ.
A|それから、コンビニも ありますか。|それから、コンビニもありますか。|Thêm nữa, có cửa hàng tiện lợi không?
B|はい。 ゆうびんきょくの まえに あります。|はい。郵便局の前にあります。|Có. Ở trước bưu điện.
A|どうも ありがとう ございます。|どうもありがとうございます。|Cảm ơn anh nhiều.
---
A|すみません。 でんちは どこに ありますか。|すみません。電池はどこにありますか。|Xin lỗi, pin để ở đâu ạ?
B|あの たなの いちばん うえです。|あの棚のいちばん上です。|Ở ngăn trên cùng của cái kệ kia.
A|わかりました。 どうも。|わかりました。どうも。|Tôi hiểu rồi. Cảm ơn.
`,
  },
  grammar: [
    { p: 'N (nơi) に N が あります / います', vi: 'Ở đâu có cái gì / ai. あります: đồ vật, cây cối; います: người, động vật.', ex: 'こうえん に こども が います', exVi: 'Ở công viên có trẻ con.' },
    { p: 'N は N (nơi) に あります / います', vi: 'Vật / người (đã biết) ở đâu.', ex: 'ねこ は ベッド の した に います', exVi: 'Con mèo ở dưới giường.' },
    { p: 'N1 の うえ / した / なか / となり...', vi: 'Diễn đạt vị trí: trên, dưới, trong, bên cạnh N1.', ex: 'つくえ の うえ に ほん が あります', exVi: 'Trên bàn có quyển sách.' },
    { p: 'N1 や N2 (など)', vi: 'Liệt kê không đầy đủ: N1, N2... v.v.', ex: 'はこ の なか に ペン や ノート が あります', exVi: 'Trong hộp có bút, vở...' },
  ],
  sentences: `
つくえ の うえ に ほん が あります|Trên bàn có quyển sách.
こうえん に こども が います|Ở công viên có trẻ con.
ねこ は ベッド の した に います|Con mèo ở dưới giường.
ぎんこう は どこ に あります か|Ngân hàng ở đâu?
ほんや は えき の ちかく に あります|Hiệu sách ở gần nhà ga.
れいぞうこ の なか に たまご や くだもの が あります|Trong tủ lạnh có trứng, hoa quả...
`,
};
