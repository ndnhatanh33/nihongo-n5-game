export default {
  no: 18, topic: 'Thể từ điển: ～ことができます',
  vocab: `
できます||có thể|v2
あらいます|洗います|rửa|v1
ひきます|弾きます|chơi (nhạc cụ)|v1
うたいます|歌います|hát|v1
あつめます|集めます|sưu tầm, thu thập|v2
すてます|捨てます|vứt|v2
かえます|換えます|đổi|v2
うんてんします|運転します|lái xe|v3
よやくします|予約します|đặt chỗ|v3
ピアノ||đàn piano
げんきん|現金|tiền mặt
しゅみ|趣味|sở thích
にっき|日記|nhật ký
かちょう|課長|tổ trưởng
しゃちょう|社長|giám đốc
どうぶつ|動物|động vật
うま|馬|con ngựa
なかなか||mãi mà (không)|x
ぜひ||nhất định|x
～メートル||~ mét|x
おいのり|お祈り|việc cầu nguyện
ぶちょう|部長|trưởng phòng
インターネット||internet
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
とくに|特に|đặc biệt là|x|toku ni
へえ||Thế á! (ngạc nhiên)|x|hee
それは おもしろいですね||Cái đó hay thật nhỉ|x|sore wa omoshiroi desu ne
なかなか||khó mà, mãi mà (+ phủ định)|x|nakanaka
ほんとうですか||Thật không ạ?|x|hontou desu ka
ぜひ||nhất định|x|zehi
`,
  grammar: [
    { p: 'Thể từ điển', vi: 'Nhóm I: âm cuối cột い→う (かきます→かく). Nhóm II: bỏ ます + る. Nhóm III: する, くる.', ex: 'よみます → よむ、 みます → みる', exVi: '' },
    { p: 'N / V(từ điển) こと が できます', vi: 'Có thể làm gì (khả năng hoặc điều kiện cho phép).', ex: 'わたし は ピアノ を ひく こと が できます', exVi: 'Tôi có thể chơi piano.' },
    { p: 'しゅみ は V(từ điển) こと です', vi: 'Sở thích của tôi là...', ex: 'しゅみ は えいが を みる こと です', exVi: 'Sở thích của tôi là xem phim.' },
    { p: 'V(từ điển) / N の / [thời gian] まえに、V2', vi: 'Trước khi...', ex: 'ねる まえに、にっき を かきます', exVi: 'Trước khi ngủ tôi viết nhật ký.' },
  ],
  sentences: `
わたし は ピアノ を ひく こと が できます|Tôi có thể chơi piano.
わたし の しゅみ は えいが を みる こと です|Sở thích của tôi là xem phim.
ねる まえ に にっき を かきます|Trước khi ngủ tôi viết nhật ký.
ここ で カード で はらう こと が できます か|Ở đây có thể trả bằng thẻ không?
しょくじ の まえ に て を あらいます|Trước bữa ăn tôi rửa tay.
ミラーさん は くるま を うんてんする こと が できます|Anh Miller có thể lái ô tô.
`,
};
