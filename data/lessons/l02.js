export default {
  no: 2, topic: 'Đồ vật: これ・それ・あれ',
  vocab: `
これ||cái này (gần người nói)|x
それ||cái đó (gần người nghe)|x
あれ||cái kia (xa cả hai)|x
この||~ này|x
その||~ đó|x
あの||~ kia|x
ほん|本|sách
じしょ|辞書|từ điển
ざっし|雑誌|tạp chí
しんぶん|新聞|báo
ノート||vở
てちょう|手帳|sổ tay
めいし|名刺|danh thiếp
えんぴつ|鉛筆|bút chì
ボールペン||bút bi
かぎ||chìa khóa
とけい|時計|đồng hồ
かさ|傘|ô, dù
かばん||cặp, túi xách
くるま|車|xe ô tô
つくえ|机|cái bàn
いす||cái ghế
なん|何|cái gì|x
そうです||đúng vậy|x
ちがいます|違います|không phải, sai rồi|x
カード||thẻ (tín dụng), card
シャープペンシル||bút chì kim, bút chì bấm
シーディー|CD|đĩa CD|n|shiidii
テレビ||tivi
ラジオ||radio
カメラ||máy ảnh
コンピューター||máy vi tính
チョコレート||sô-cô-la
コーヒー||cà phê
おみやげ|お土産|quà (mang về khi đi xa, khi thăm nhà ai)
えいご|英語|tiếng Anh
にほんご|日本語|tiếng Nhật
～ご|～語|tiếng ~|x
そう||vậy|x
あのう||à, ờ… (ngập ngừng)|x
えっ||Hả? (ngạc nhiên)|x|e'
どうぞ||xin mời|x
どうもありがとうございます||xin cảm ơn rất nhiều|x
そうですか||thế à|x
あ||Ôi! (khi nhận ra điều gì)|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
これから おせわに なります|これから お世話に なります|Từ nay rất mong được anh/chị giúp đỡ|x|korekara osewa ni narimasu
こちらこそ よろしく おねがいします|こちらこそ よろしく お願いします|Chính tôi mới mong được anh/chị giúp đỡ (đáp lại よろしく)|x|kochira koso yoroshiku onegaishimasu
`,
  dialog: {
    title: 'Chào hàng xóm mới',
    scene: 'Lan vừa chuyển đến, mang quà sang chào chị Suzuki ở phòng bên.',
    roles: { A: 'Suzuki', B: 'Lan' },
    lines: `
A|はい。 どなたですか。|はい。どなたですか。|Vâng, ai đấy ạ?
B|さんまるごの ランです。|305のランです。|Tôi là Lan ở phòng 305.
B|はじめまして。 これから おせわに なります。|はじめまして。これからお世話になります。|Chào chị. Từ nay mong chị giúp đỡ.
A|すずきです。 こちらこそ よろしく おねがいします。|鈴木です。こちらこそよろしくお願いします。|Tôi là Suzuki. Tôi cũng mong được chị giúp đỡ.
B|あのう、これ、ベトナムの おかしです。 どうぞ。|あのう、これ、ベトナムのお菓子です。どうぞ。|À, đây là bánh kẹo Việt Nam. Mời chị.
A|ありがとう ございます。 なんの おかしですか。|ありがとうございます。何のお菓子ですか。|Cảm ơn chị. Bánh gì vậy?
B|チョコレートの おかしです。|チョコレートのお菓子です。|Là bánh sô-cô-la ạ.
A|どうも ありがとう ございます。|どうもありがとうございます。|Cảm ơn chị nhiều.
`,
  },
  grammar: [
    { p: 'これ / それ / あれ は N です', vi: 'Đại từ chỉ định đứng một mình: cái này / cái đó / cái kia.', ex: 'これ は じしょ です', exVi: 'Đây là quyển từ điển.' },
    { p: 'この / その / あの N', vi: 'Luôn đi kèm danh từ phía sau: quyển sách này, chiếc xe kia...', ex: 'この ほん は わたし の です', exVi: 'Quyển sách này là của tôi.' },
    { p: 'N は なん です か', vi: 'Hỏi "cái gì?".', ex: 'これ は なん です か', exVi: 'Đây là cái gì?' },
    { p: 'だれ の N / N の', vi: 'Hỏi sở hữu "của ai?". の có thể thay cho danh từ đã biết.', ex: 'これ は だれ の かさ です か', exVi: 'Đây là ô của ai?' },
  ],
  sentences: `
これ は ほん です|Đây là quyển sách.
それ は わたし の かさ です|Đó là cái ô của tôi.
これ は なん です か|Đây là cái gì?
この かばん は だれ の です か|Cái cặp này là của ai?
あれ は せんせい の くるま です|Kia là xe ô tô của thầy giáo.
その とけい は ミラーさん の です|Cái đồng hồ đó là của anh Miller.
`,
};
