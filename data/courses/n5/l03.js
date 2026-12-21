export default {
  no: 3, topic: 'Địa điểm: ここ・そこ・あそこ',
  vocab: `
ここ||chỗ này|x
そこ||chỗ đó|x
あそこ||chỗ kia|x
どこ||ở đâu|x
こちら||phía này (lịch sự)|x
きょうしつ|教室|phòng học
しょくどう|食堂|nhà ăn
じむしょ|事務所|văn phòng
かいぎしつ|会議室|phòng họp
うけつけ|受付|quầy lễ tân
トイレ||nhà vệ sinh
かいだん|階段|cầu thang
エレベーター||thang máy
くに|国|đất nước
かいしゃ|会社|công ty
うち||nhà
でんわ|電話|điện thoại
くつ|靴|giày
ネクタイ||cà vạt
ワイン||rượu vang
うりば|売り場|quầy bán hàng
ちか|地下|tầng hầm
いくら||bao nhiêu tiền|x
ひゃく|百|một trăm
せん|千|một nghìn
まん|万|mười nghìn
そちら||phía đó, chỗ đó (lịch sự của そこ)|x
あちら||phía kia, chỗ kia (lịch sự của あそこ)|x
どちら||phía nào, ở đâu (lịch sự của どこ)|x
ロビー||hành lang, đại sảnh
へや|部屋|căn phòng
エスカレーター||thang cuốn
じどうはんばいき|自動販売機|máy bán hàng tự động
～かい|～階|tầng thứ ~|x
なんがい|何階|tầng mấy|x
～えん|～円|~ yên|x
すみません||xin lỗi|x
どうも||cảm ơn|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
いらっしゃいませ||Xin chào quý khách, mời quý khách vào|x|irasshaimase
～を みせて ください|～を 見せて ください|Cho tôi xem ~|x|~o misete kudasai
じゃ||Thế thì, vậy thì|x|ja
～を ください||Cho tôi ~|x|~o kudasai
`,
  dialog: {
    title: 'Mua giày ở cửa hàng bách hóa',
    scene: 'Lan hỏi quầy giày rồi hỏi giá.',
    roles: { A: 'Nhân viên', B: 'Lan' },
    lines: `
A|いらっしゃいませ。|いらっしゃいませ。|Xin chào quý khách.
B|すみません。 くつ うりばは どこですか。|すみません。靴売り場はどこですか。|Xin lỗi, quầy giày ở đâu ạ?
A|にかいです。 エレベーターは あちらです。|2階です。エレベーターはあちらです。|Ở tầng 2. Thang máy ở phía kia ạ.
B|どうも。|どうも。|Cảm ơn.
---
B|すみません。 あの くつは いくらですか。|すみません。あの靴はいくらですか。|Xin lỗi, đôi giày kia bao nhiêu tiền?
A|はっせんえんです。|8,000円です。|8.000 yên ạ.
B|どこの くつですか。|どこの靴ですか。|Giày của nước nào vậy?
A|イタリアのです。|イタリアのです。|Của Ý ạ.
B|そうですか。 じゃ、これを ください。|そうですか。じゃ、これをください。|Thế à. Vậy cho tôi đôi này.
`,
  },
  grammar: [
    { p: 'ここ / そこ / あそこ は N です', vi: 'Chỉ nơi chốn: chỗ này / chỗ đó / chỗ kia là N.', ex: 'ここ は きょうしつ です', exVi: 'Đây là phòng học.' },
    { p: 'N は どこ です か', vi: 'Hỏi vị trí "ở đâu?".', ex: 'トイレ は どこ です か', exVi: 'Nhà vệ sinh ở đâu?' },
    { p: 'N は いくら です か', vi: 'Hỏi giá "bao nhiêu tiền?".', ex: 'この くつ は いくら です か', exVi: 'Đôi giày này bao nhiêu tiền?' },
    { p: 'N1 の N2 (xuất xứ)', vi: 'の chỉ nơi sản xuất / xuất xứ.', ex: 'これ は にほん の とけい です', exVi: 'Đây là đồng hồ của Nhật.' },
  ],
  sentences: `
ここ は しょくどう です|Đây là nhà ăn.
トイレ は どこ です か|Nhà vệ sinh ở đâu?
かいぎしつ は あそこ です|Phòng họp ở đằng kia.
この くつ は いくら です か|Đôi giày này bao nhiêu tiền?
これ は にほん の ワイン です|Đây là rượu vang của Nhật.
ミラーさん の かいしゃ は どこ です か|Công ty của anh Miller ở đâu?
`,
};
