// Câu điền từ bài 1 (tự soạn). Mỗi dòng: từ | câu với {đáp án} | nghĩa | 3 đáp án nhiễu (tuỳ chọn, bỏ trống thì app tự chọn).
// CHƯA dùng trong app cho tới khi giáo viên duyệt và thêm số bài vào APPROVED ở index.js.
export default `
わたし|{わたし} は がくせい です|Tôi là sinh viên.|あなた,あのひと,せんせい
あなた|{あなた} は エンジニア です か|Bạn là kỹ sư phải không?|わたし,あのひと,だれ
あのひと|{あのひと} は ミラーさん です|Người kia là anh Miller.|わたし,あなた,だれ
せんせい|すずきさん は さくらだいがく の {せんせい} です|Chị Suzuki là giáo viên của Đại học Sakura.|がくせい,いしゃ,ぎんこういん
きょうし|わたし は {きょうし} です。 がくせい じゃ ありません|Tôi là giáo viên. Tôi không phải là sinh viên.|いしゃ,エンジニア,かいしゃいん
がくせい|ランさん は さくらだいがく の {がくせい} です|Chị Lan là sinh viên Đại học Sakura.|せんせい,いしゃ,けんきゅうしゃ
かいしゃいん|たなかさん は {かいしゃいん} です|Anh Tanaka là nhân viên công ty.|ぎんこういん,がくせい,いしゃ
ぎんこういん|すずきさん は {ぎんこういん} です|Chị Suzuki là nhân viên ngân hàng.|かいしゃいん,きょうし,エンジニア
いしゃ|たなかさん は さくらびょういん の {いしゃ} です|Anh Tanaka là bác sĩ của bệnh viện Sakura.|きょうし,がくせい,ぎんこういん
けんきゅうしゃ|わたし は さくらだいがく の {けんきゅうしゃ} です|Tôi là nhà nghiên cứu của Đại học Sakura.|がくせい,せんせい,いしゃ
エンジニア|ミラーさん は {エンジニア} です か|Anh Miller là kỹ sư phải không?|いしゃ,きょうし,がくせい
だいがく|わたし は さくら{だいがく} の がくせい です|Tôi là sinh viên trường Đại học Sakura.|びょういん,にほん,エンジニア
びょういん|たなかさん は さくら{びょういん} の いしゃ です|Anh Tanaka là bác sĩ của bệnh viện Sakura.|だいがく,ベトナム,きょうし
だれ|「あのひと は {だれ} です か」「ランさん です」|“Người kia là ai?” “Là chị Lan.”|なんさい,あなた,わたし
なんさい|「ミンちゃん は {なんさい} です か」「ごさい です」|“Bé Minh mấy tuổi?” “5 tuổi ạ.”|だれ,どなた,あなた
にほん|すずきさん は {にほん} から きました|Chị Suzuki đến từ Nhật Bản.|ベトナム,だいがく,びょういん
ベトナム|ランさん は {ベトナム} から きました|Chị Lan đến từ Việt Nam.|にほん,びょういん,だいがく
ベトナムじん|わたし は {ベトナムじん} です|Tôi là người Việt Nam.|ベトナム,にほん,エンジニア
はい|「ランさん は がくせい です か」「{はい}、 がくせい です」|“Chị Lan là sinh viên phải không?” “Vâng, tôi là sinh viên.”|いいえ,だれ,はじめまして
いいえ|「たなかさん は いしゃ です か」「{いいえ}、 いしゃ じゃ ありません」|“Anh Tanaka là bác sĩ phải không?” “Không, tôi không phải là bác sĩ.”|はい,だれ,はじめまして
はじめまして|{はじめまして}。 わたし は ラン です|Rất hân hạnh được gặp anh. Tôi là Lan.|いいえ,はい,おいくつ
どうぞよろしく|わたし は ラン です。 {どうぞよろしく}|Tôi là Lan. Rất mong được anh giúp đỡ.|はじめまして,しつれいですが,いいえ
しゃいん|ミラーさん は さくらでんき の {しゃいん} です|Anh Miller là nhân viên của công ty Điện Sakura.|がくせい,ぎんこういん,いしゃ
あのかた|「{あのかた} は どなた です か」「すずきせんせい です」|“Vị kia là ai ạ?” “Là cô giáo Suzuki.”|わたし,あなた,だれ
どなた|「あのかた は {どなた} です か」「たなかせんせい です」|“Vị kia là ai ạ?” “Là thầy giáo Tanaka.”|おいくつ,なんさい,あなた
～さん|たなか{さん} は かいしゃいん です|Anh Tanaka là nhân viên công ty.|ちゃん,じん,さい
～ちゃん|ミン{ちゃん} は ごさい です|Bé Minh 5 tuổi.|じん,さい,さん
～じん|すずきさん は にほん{じん} です|Chị Suzuki là người Nhật.|さん,ちゃん,さい
～さい|わたし は にじゅっ{さい} です|Tôi 20 tuổi.|じん,さん,ちゃん
おいくつ|「すずきさん は {おいくつ} です か」「さんじゅっさい です」|“Chị Suzuki bao nhiêu tuổi ạ?” “Tôi 30 tuổi.”|どなた,だれ,あなた
～からきました|わたし は ベトナム{からきました}|Tôi đến từ Việt Nam.|じんです,さんです,さいです
しつれいですが|{しつれいですが}、 おなまえ は？|Xin lỗi, cho hỏi tên anh là gì ạ?|どうぞよろしく,はじめまして,いいえ
おなまえは|「しつれいですが、 {おなまえは}？」「ラン です」|“Xin lỗi, tên chị là gì ạ?” “Tôi là Lan.”|おいくつ,なんさい,だれ
`;
