export default {
  no: 17, topic: 'Thể ない: ～ないでください・～なければなりません',
  vocab: `
おぼえます|覚えます|nhớ|v2
わすれます|忘れます|quên|v2
なくします||làm mất|v1
はらいます|払います|trả tiền|v1
かえします|返します|trả lại|v1
でかけます|出かけます|ra ngoài|v2
ぬぎます|脱ぎます|cởi|v1
もっていきます|持って行きます|mang đi|v1
もってきます|持って来ます|mang đến|v3
しんぱいします|心配します|lo lắng|v3
ざんぎょうします|残業します|làm thêm giờ|v3
しゅっちょうします|出張します|đi công tác|v3
たいせつ|大切|quan trọng|na
だいじょうぶ|大丈夫|không sao|na
あぶない|危ない|nguy hiểm|i
ねつ|熱|sốt
びょうき|病気|bệnh
くすり|薬|thuốc
おふろ|お風呂|bồn tắm
うわぎ|上着|áo khoác
のみます|飲みます|uống (thuốc) — くすりを～|v1
はいります|入ります|tắm bồn — おふろに～|v1
きんえん|禁煙|cấm hút thuốc
けんこうほけんしょう|健康保険証|thẻ bảo hiểm y tế
したぎ|下着|quần áo lót
にさんにち|2、3日|2, 3 ngày, vài ngày|x|ni san nichi
にさん～|2、3～|2, 3 ~, vài ~|x|ni san ~
～までに||trước ~ (hạn thời gian)|x
ですから||vì thế, vì vậy|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
どう しましたか||Anh/chị bị làm sao? (bác sĩ hỏi)|x|dou shimashita ka
のど||họng|x|nodo
～が いたいです|～が 痛いです|Tôi bị đau ~|x|~ga itai desu
かぜ||cảm, cúm|x|kaze
それから||và, sau đó|x|sorekara
おだいじに|お大事に|Anh/chị nhớ giữ gìn sức khỏe|x|odaiji ni
`,
  dialog: {
    title: 'Đi khám bệnh',
    scene: 'Lan bị đau đầu và sốt, đến gặp bác sĩ.',
    roles: { A: 'Bác sĩ', B: 'Lan' },
    lines: `
A|どう しましたか。|どうしましたか。|Chị bị sao vậy?
B|けさから あたまが いたいです。 ねつも あります。|今朝から頭が痛いです。熱もあります。|Từ sáng nay tôi đau đầu. Còn bị sốt nữa.
A|そうですか。 ちょっと みせて ください。|そうですか。ちょっと見せてください。|Thế à. Để tôi khám một chút.
---
A|かぜですね。 くすりを だしますから、まいにち のんで ください。|かぜですね。薬を出しますから、毎日飲んでください。|Chị bị cảm. Tôi kê thuốc, chị uống mỗi ngày nhé.
B|あした かいしゃを やすまなければ なりませんか。|あした会社を休まなければなりませんか。|Ngày mai tôi có phải nghỉ làm không?
A|ええ。 むりを しないで ください。 あしたは うちで やすんで ください。|ええ。無理をしないでください。あしたはうちで休んでください。|Ừ. Chị đừng cố quá. Ngày mai hãy nghỉ ở nhà.
B|おふろに はいっても いいですか。|おふろに入ってもいいですか。|Tôi tắm có được không?
A|きょうは はいらないで ください。|きょうは入らないでください。|Hôm nay đừng tắm nhé.
B|わかりました。 ありがとう ございました。|わかりました。ありがとうございました。|Tôi hiểu rồi. Cảm ơn bác sĩ.
A|おだいじに。|お大事に。|Chị giữ gìn sức khỏe nhé.
`,
  },
  grammar: [
    { p: 'Thể ない', vi: 'Nhóm I: âm cuối cột い→あ + ない (い→わ: かいます→かわない). Nhóm II: bỏ ます + ない. Nhóm III: しない, こない.', ex: 'のみます → のまない、 たべます → たべない', exVi: '' },
    { p: 'V ないで ください', vi: 'Xin đừng làm...', ex: 'ここ で しゃしん を とらないで ください', exVi: 'Xin đừng chụp ảnh ở đây.' },
    { p: 'V なければ なりません', vi: 'Phải làm... (bắt buộc).', ex: 'くすり を のまなければ なりません', exVi: 'Tôi phải uống thuốc.' },
    { p: 'V なくても いい です', vi: 'Không cần làm... cũng được.', ex: 'あした こなくても いい です', exVi: 'Ngày mai không cần đến cũng được.' },
    { p: 'N (thời hạn) までに V', vi: 'Làm gì trước thời hạn (khác まで = liên tục đến).', ex: 'きんようび までに だして ください', exVi: 'Hãy nộp trước thứ Sáu.' },
  ],
  sentences: `
ここ で しゃしん を とらないで ください|Xin đừng chụp ảnh ở đây.
くすり を のまなければ なりません|Tôi phải uống thuốc.
あした は こなくても いい です|Ngày mai bạn không cần đến cũng được.
しんぱいしないで ください|Đừng lo lắng.
パスポート を わすれないで ください|Đừng quên hộ chiếu nhé.
レポート は きんようび まで に だして ください|Hãy nộp báo cáo trước thứ Sáu.
`,
};
