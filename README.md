# 🌸 Nihongo N5 — Game học tiếng Nhật theo Minna no Nihongo

Bộ mini-game học tiếng Nhật trình độ **JLPT N5**, bám theo phạm vi **Minna no Nihongo I (bài 1–25)** và bảng chữ Hiragana/Katakana.
Chạy trên trình duyệt, dùng tốt trên **iPhone (Safari)** và **Android (Chrome)**, cài được như app (PWA), chơi offline, **tự lưu lịch sử học**.

## Trò chơi

| Game | Luyện gì | Gợi ý dùng |
|---|---|---|
| 🌸 **Kana Rơi** | Nhận mặt Hiragana / Katakana (cơ bản, âm đục, âm ghép) | Tuần đầu, mỗi ngày 5 phút |
| 🃏 **Lật thẻ** | Ghép từ tiếng Nhật ↔ nghĩa (hoặc kana ↔ romaji) | Khởi động khi học bài mới |
| 📚 **Flashcard SRS** | Nhớ từ vựng dài hạn (Leitner 5 hộp: ôn lại sau 1, 3, 7, 14 ngày) | **Mỗi ngày** — quan trọng nhất |
| 🎧 **Nghe & chọn** | Nghe phát âm, chọn nghĩa / chữ đúng | Sau khi đã thuộc mặt chữ |
| 🧩 **Điền trợ từ** | は・が・を・に・で・へ・と・も・の… | Từ bài 1, ôn sau mỗi bài |
| 🧱 **Xếp câu** | Trật tự câu và mẫu câu từng bài | Sau khi học ngữ pháp bài |
| 🔄 **Chia động từ** | ます → て / ない / từ điển / た | Từ bài 14 trở đi |
| 💬 **Hội thoại 会話** | Câu giao tiếp trong phần 会話 của sách (chào hỏi, mời, cảm ơn…) | Sau khi đọc hội thoại của bài |
| 🗣️ **Luyện hội thoại** | Nghe cả bài (mỗi vai một giọng), nói theo từng câu, nhập vai một nhân vật. Chấm nói bằng nhận dạng giọng nói nếu máy có, không thì ghi âm → nghe lại → tự chấm | Luyện nghe – nói sau khi học xong bài |
| 🦴 **Mochi bắt xương** | Nghe từ, chạm nhanh cục xương mang nghĩa đúng trước khi rơi (rơi nhanh dần) | Ôn phản xạ nghe từ vựng |

Lần đầu mở app sẽ hỏi **tên người học** (đổi lại được trong Cài đặt).

Ngoài ra: mục **Học** (lộ trình từng bài, bảng chữ cái có phát âm), **Tiến độ** (chuỗi ngày học 🔥, XP, huy hiệu, tỉ lệ đúng, từ hay sai, lịch sử), **Cài đặt** (bật/tắt romaji, tốc độ đọc, giao diện, mục tiêu XP mỗi ngày). Nút ☀️/🌙 trên thanh trên cùng đổi nhanh giao diện sáng/tối.

## Học theo lộ trình

Mỗi bài (mục **Học → Bài N**) có tranh minh hoạ tình huống và 5 bước, đi lần lượt hoặc nhảy bước tuỳ ý:

1. 🃏 **Từ vựng**: thẻ lật (chạm để lật, vuốt phải "Đã nhớ" / trái "Chưa nhớ", đồng bộ với Flashcard SRS) hoặc xem danh sách. Từ cụ thể có ảnh chụp thật minh hoạ.
2. 📐 **Ngữ pháp**: mỗi mẫu câu có một câu hỏi nhanh (chọn trợ từ, xếp lại câu ví dụ).
3. 💬 **Câu mẫu**: chạm thẻ để nghe và xem nghĩa.
4. ✅ **Kiểm tra**: 8 câu. Đúng ≥4 câu là qua bước, chấm ⭐ (≥4), ⭐⭐ (≥6), ⭐⭐⭐ (8/8).
5. 🗣️ **Hội thoại**: nghe cả bài hoặc vào luyện nói.

Mỗi bước xong +5 XP; chơi game được XP theo số câu đúng. Có mục tiêu XP mỗi ngày, huy hiệu (hoàn thành bài, chuỗi ngày, XP, số từ đã thuộc…) và pháo giấy khi xong bài (tắt nếu máy bật "Giảm chuyển động"). XP, huy hiệu và tiến độ bài nằm trong file sao lưu.

**Ảnh minh hoạ:** ảnh chụp thật cho từ vựng, câu mẫu và ảnh đầu mỗi bài. Lấy từ [Pixabay](https://pixabay.com/) (Pixabay Content License) và bộ dữ liệu [Google Open Images](https://storage.googleapis.com/openimages/web/index.html) (ảnh gốc đăng trên Flickr, giấy phép CC BY 2.0). Với mỗi từ, ảnh của hai nguồn được so sánh và chọn tay ảnh đúng nghĩa hơn, cắt khung 4:3 và chuyển sang WebP 480×360 (`img/ph/`, khoảng 16 MB). Tất cả 889 từ vựng đều có ảnh: từ trừu tượng (trợ từ, phó từ, こそあど, thán từ…) dùng ảnh mang tính gợi ý; số, giờ, ngày tháng và từ đếm dùng ảnh thật (lịch, đồng hồ, đồ vật) có chèn số hoặc chữ tiếng Việt (không chèn chữ Nhật để không lộ đáp án). Tác giả, giấy phép và link trang gốc của từng ảnh nằm trong `data/photos.js` và hiện ở trang **Cài đặt → Nguồn ảnh** (`#/credits`). Ảnh tải khi xem lần đầu; muốn học offline đủ ảnh thì bấm **Cài đặt → Tải ảnh để học offline**.

## 🐶 Mochi — bạn đồng hành

Chú corgi **Mochi** đeo tai nghe đi cùng người học:
- **Giọng nói:** Mochi nói như một chú cún ngoan với chủ: tự xưng "Mochi", gọi người học là "cô chủ" (nữ), "cậu chủ" (nam) hoặc "chủ nhân" (không muốn nói) — chọn ở màn chào, người dùng cũ được hỏi một lần ở Trang chủ, đổi lại trong Cài đặt; hay "gâu gâu", vẫy đuôi; câu tiếng Nhật ngắn có ワン！ và ごしゅじんさま (chủ nhân).
- **Trang chủ:** Mochi nhắc giữ chuỗi ngày học, báo thẻ cần ôn và số XP còn thiếu cho mục tiêu ngày, chào theo giờ. Chạm Mochi để Mochi nói một câu tiếng Nhật ngắn (giọng đọc của máy). Chạm bong bóng để xem lời nhắc khác. Để yên 30 giây thì Mochi ngủ, chạm vào là dậy.
- **Trong trò chơi:** Mochi nhỏ ở góc trên vui khi trả lời đúng, khen khi đúng liên tiếp, động viên khi sai. Màn kết quả có Mochi khen hoặc an ủi theo số sao.
- **Nuôi Mochi:** học được XP thì Mochi vui lên, bỏ học lâu thì buồn dần. Cho ăn xương 10 XP một cục, tối đa 5 cục mỗi ngày. Cho ăn đủ thì Mochi lên cấp (Cún con → Cún N5).
- **Vuốt ve:** vuốt qua lại trên đầu Mochi để xoa đầu (tim bay lên, +2 độ vui, tối đa 5 lần/ngày). Chạm nhanh 5 lần thì Mochi nhột. **Kéo cục xương 🦴 thả vào miệng Mochi** để cho ăn (chạm nút cũng được).
- **Mochi đố bạn:** mỗi ngày 3 từ (ưu tiên từ đến hạn ôn trong các bài đang học): nghe rồi chọn nghĩa. Đúng hết 3 câu được 1 xương miễn phí (không trừ ví).
- **Nhiệm vụ của Mochi:** mỗi ngày 3 nhiệm vụ (cố định trong ngày), xong mỗi cái bấm Nhận +10 XP. Xong đủ 3 nhiệm vụ trong 7 / 14 / 21 ngày (không cần liên tiếp) thì mở đồ hiếm: Khăn vàng 金, Tai nghe cầu vồng, Băng đô ninja 忍. Đồ hiếm không mua được bằng XP.
- **Dạy Mochi nghe lệnh (tab Mochi):** bấm 🎤 rồi nói một trong 8 lệnh tiếng Nhật (おすわり ngồi, ふせ nằm, おて bắt tay, まわって xoay, ジャンプ nhảy, おいで lại đây, ねんね ngủ, ばんざい vạn tuế), Mochi làm theo. Nhận giọng nói dùng Web Speech của trình duyệt (cần mạng; iPhone có thể không ổn định); chạm thẻ lệnh để nghe mẫu và cho Mochi làm.
- **Trò chơi "Mochi bắt xương":** nghe một từ, chạm cục xương mang nghĩa đúng trước khi rơi xuống đất; 10 lượt, rơi nhanh dần.
- **Tủ đồ (tab Mochi):** dùng XP mua tai nghe nhiều màu, kính, khăn quàng, nơ, chuông, băng đô, vương miện, áo… Chạm món để mặc thử miễn phí; đồ đã mua thì bấm để mặc/cởi.
- **Ví XP = XP đã kiếm − XP đã tiêu.** Tiêu XP không làm giảm XP tổng, huy hiệu hay mục tiêu ngày.
- **Phòng của Mochi (tab Mochi → 🏠 Phòng):** mua nền (phòng tatami, công viên hoa anh đào, bãi biển, núi Phú Sĩ đêm) và đồ trang trí cho từng chỗ (sàn, góc trái, góc phải, treo trên cao). Phòng hiện cả ở Trang chủ. Vẽ bằng SVG trong `js/room.js`.
- **Theo mùa & dịp lễ:** お正月 (1–7/1), Tết Nguyên đán (âm lịch, bảng ngày 2026–2030), ひなまつり (1–3/3), 花見 (25/3–10/4), こどもの日 (1–5/5), 七夕 (1–7/7), Trung thu (âm lịch), Halloween (25–31/10), Giáng sinh (18–26/12) và **sinh nhật người học**. Trong dịp: Mochi chúc bằng tiếng Nhật, phòng có trang trí, Mochi tự đội nón theo mùa (nếu chưa đội gì), cửa hàng bán đồ theo mùa (chỉ bán trong dịp, mua rồi giữ mãi). Ngày sinh nhật Mochi tặng Nón sinh nhật.
- **Album của Mochi (tab Mochi → 📸 Album):** 18 mốc (ngày đầu, 3 sao đầu tiên, chuỗi 3/7/30 ngày, lên cấp, mua đồ, học lệnh, 7 ngày nhiệm vụ, xong bài 1/5/13/25, sinh nhật). Mỗi ảnh lưu bộ đồ Mochi đang mặc lúc đạt; chạm ảnh để nghe câu tiếng Nhật.
- **Cài đặt:** tắt được Mochi trong trò chơi, giọng nói khi chạm, và phần theo mùa & dịp lễ. Nhập ngày/tháng sinh (không có năm) để Mochi chúc mừng — **chỉ lưu trong máy**, không gửi đi đâu. Không có thông báo đẩy; lời nhắc chỉ hiện khi mở app.
- Ảnh Mochi: `img/mochi/*.webp` (12 dáng: idle, happy, sad, sleep, eat, wave, run, down, paw, back, jump, surprise); phụ kiện vẽ bằng SVG trong `js/mochi.js`. Logo app ở `icons/`.

## Lưu lịch sử

- Tiến độ (cả Mochi và đồ đã mua) lưu trong `localStorage` của trình duyệt trên máy đang dùng (không cần tài khoản, không gửi dữ liệu đi đâu).
- **Lưu ý:** xoá dữ liệu duyệt web / dùng tab ẩn danh sẽ mất tiến độ. Vào **Tiến độ → Xuất file** để sao lưu, **Nhập file** để khôi phục hoặc chuyển sang máy khác.
- iPhone: Safari có thể xoá dữ liệu của trang web không mở trong nhiều ngày; cài ra màn hình chính (bên dưới) giúp ổn định hơn và vẫn nên xuất file định kỳ.

## Phát âm

Dùng giọng đọc có sẵn của thiết bị (Web Speech API, `ja-JP`). Nút 🐢 đọc chậm và ngắt hơi sau mỗi trợ từ; chỉnh độ chậm ở **Cài đặt → 🐢 Tốc độ nghe chậm** (mặc định 0.45). Tốc độ thực tế tuỳ giọng đọc của máy (iPhone và Android khác nhau).
- iPhone/iPad: thường có sẵn giọng tiếng Nhật.
- Android: nếu không đọc được, vào **Cài đặt → Quản lý chung → Chuyển văn bản thành giọng nói** (tên menu khác nhau theo hãng) → cài gói giọng **Tiếng Nhật** của Google.

## Chạy và đưa lên mạng

**Chạy trên máy:** cần một web server tĩnh (ES module không chạy khi mở file trực tiếp):
```bash
python3 -m http.server 8080   # rồi mở http://localhost:8080
```

**GitHub Pages (miễn phí):** repo → **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**. Sau 1–2 phút có link dạng `https://<tên-github>.github.io/nihongo-n5-game/`.
> GitHub Pages với repo **private** cần gói trả phí (GitHub Pro/Team). Repo public thì miễn phí.

**Cài như app:**
- iPhone (Safari): nút Chia sẻ → **Thêm vào MH chính**.
- Android (Chrome): menu ⋮ → **Thêm vào màn hình chính** / **Cài đặt ứng dụng**.

## Luyện hội thoại nghe – nói

- Mỗi bài có một **hội thoại luyện tập tự soạn** (trường `dialog` trong `data/lessons/lNN.js`), cùng tình huống với 会話 của bài nhưng câu chữ viết riêng. Xem trong tab **会話** của trang bài hoặc trong game 🗣️.
- **Chấm chính xác hơn:** trước khi so, câu máy nghe được được đổi về kana: số kèm đơn vị (4時 → よじ, 8,000円 → はっせんえん, 3階 → さんがい…), chữ Hán theo chính câu mẫu và từ vựng của app (`js/reading.js`). Sau khi chấm, câu mẫu được tô màu: chữ đỏ là chỗ chưa nghe khớp. Độ chính xác của việc nhận giọng phụ thuộc trình duyệt/hệ điều hành, app không cải thiện được phần đó; nói rõ, vừa đủ nhanh, ở nơi yên tĩnh sẽ tốt hơn.
- **Chấm phần nói:** nếu trình duyệt có Web Speech API nhận giọng nói (chắc chắn có trên Chrome Android; iPhone không ổn định, nhất là khi mở từ màn hình chính) thì app so câu máy nghe được với câu mẫu (cả dạng kana lẫn chữ Hán): ≥80% "Tốt lắm", ≥50% "Gần đúng" (tính là đạt). Điểm chỉ tương đối. Nhận dạng cần mạng: trình duyệt gửi giọng nói lên máy chủ của hãng (vd. Google) để xử lý. Không có nhận giọng thì app **ghi âm** (MediaRecorder) để bạn nghe lại và tự chấm; có thể chọn cách này trong game.
- **Nhận giọng trong máy (Whisper):** một số máy Android (Chrome) không cho vừa ghi âm vừa nhận giọng cùng lúc, và vài trình duyệt không có nhận giọng nói. Làm theo cách của app tfl-basic:
  - Nếu trình duyệt cho nhận giọng và ghi âm dùng chung micro (`SpeechRecognition.start(track)`), app làm cả hai cùng lúc.
  - Nếu không, công tắc **Cài đặt → 🎙️ Ghi âm để nghe lại giọng mình** mặc định **tắt** trên Android, và app dùng nhận giọng của trình duyệt như cũ.
  - Khi **bật** công tắc này (hoặc trình duyệt không có nhận giọng), app ghi âm, tự dừng khi bạn ngừng nói, rồi nhận giọng **ngay trong máy** bằng Whisper (transformers.js + onnxruntime-web). Kết quả: nghe lại được, chạy offline, nhưng mỗi lần chấm mất vài giây.
  - Có 2 mô hình để chọn trong Cài đặt: **tiny** (khoảng 68 MB, nhanh) và **base** (khoảng 102 MB, chính xác hơn). Có nút tải trước. Mô hình được lưu trong Cache Storage (`n5-vendor-v1`); nếu chưa tải trước thì app tự tải ở lần chấm giọng đầu tiên.
  - Dùng cho cả Luyện hội thoại và nút 🎤 ra lệnh cho Mochi.
  - File nằm trong `vendor/` (onnx-community/whisper-tiny, whisper-base bản lượng tử hoá q8). Whisper của OpenAI theo giấy phép MIT; transformers.js theo Apache-2.0 (`vendor/transformers/LICENSE`).
- **Hội thoại sách (tuỳ chọn):** vào **Cài đặt → Hội thoại sách → Nhập file** để nạp một file JSON hội thoại riêng. Nội dung chỉ lưu trong trình duyệt của máy đó (`localStorage`, khoá `n5game.bookDialogs`), hiện thành **mục riêng** bên cạnh hội thoại luyện tập (không thay thế), và **không** nằm trong file sao lưu tiến độ. Repo không chứa file nội dung sách.
- Định dạng file: xem `docs/dialog-template.json` (`"format": "n5game-dialogs"`; mỗi hội thoại có `lesson`, `title`, `titleVi`, `roles` {mã vai: tên hiện}, `lines` [{`role`, `text` chữ Hán, `kana` cách đọc có dấu cách, `vi` nghĩa, `break` chuyển cảnh}]).

## Cấu trúc mã nguồn

```
index.html, css/style.css, manifest.webmanifest, sw.js (offline)
js/app.js          # điều hướng, các màn hình Trang chủ / Học / Tiến độ / Cài đặt / Kết quả
js/storage.js      # lưu tiến độ, SRS, lịch sử, xuất/nhập JSON
js/data.js         # đọc dữ liệu bài học, sinh bảng kana
js/romaji.js       # kana → romaji (Hepburn)
js/conjugate.js    # luật chia động từ nhóm I/II/III
js/speech.js       # nhận giọng nói, ghi âm, chấm độ giống câu mẫu
js/whisper.js      # nhận giọng trong máy (Whisper): tải/lưu mô hình, chuyển âm thanh → chữ
vendor/            # transformers.js, onnxruntime-web (wasm), mô hình Whisper tiny/base
js/dialogs.js      # hội thoại luyện tập + hội thoại sách nhập từ file
js/lesson.js       # trang bài: lộ trình 5 bước, thẻ lật, câu hỏi ngữ pháp, kiểm tra
js/rewards.js      # XP, mục tiêu ngày, huy hiệu, pháo giấy
js/pet.js          # Mochi: ví XP, cho ăn, độ vui, cửa hàng phụ kiện (logic thuần)
js/mochi.js        # Mochi: ảnh + phụ kiện SVG, lời nhắc, Mochi nhỏ trong trò chơi
img/mochi/         # 12 dáng Mochi (WebP nền trong suốt)
js/art.js          # tranh tình huống đầu bài (ghép hình)
js/pic.js          # hiển thị hình minh hoạ
js/reading.js      # đổi câu nghe được (chữ Hán, số) về kana để chấm nói
data/photos.js     # ảnh cho từng từ/câu/bài: file, tác giả, giấy phép, link gốc
img/ph/            # ảnh chụp thật (WebP) + list.json để tải offline
js/games/*.js      # 10 trò chơi
js/commands.js     # lệnh tiếng Nhật cho Mochi + so khớp giọng nói
js/events.js       # dịp lễ theo ngày (gồm Tết, Trung thu theo bảng âm lịch) + sinh nhật
js/room.js         # phòng của Mochi: nền và đồ trang trí SVG
js/album.js        # mốc album của Mochi
data/lessons/lNN.js# dữ liệu từng bài
tests/             # kiểm thử dữ liệu (node) và E2E (Playwright): e2e.cjs, e2e-roleplay.cjs, e2e-lesson.cjs, e2e-mochi.cjs, e2e-whisper.cjs (Whisper, micro giả phát tests/fixtures), e2e-audit.cjs (dò lỗi toàn app)
```

### Sửa / thêm từ vựng

Mỗi bài là một file `data/lessons/lNN.js`. Mỗi dòng từ vựng: `kana|kanji|nghĩa|loại|romaji` (romaji không bắt buộc; chỉ ghi khi tự sinh sai, ví dụ cụm có trợ từ は).
- **Chỉ thêm từ mới vào CUỐI danh sách** của bài, không chèn giữa hay xoá dòng: mã của từ đi theo thứ tự dòng, đổi thứ tự sẽ làm lệch tiến độ flashcard đã lưu.
- `loại`: `n` danh từ (mặc định), `v1` `v2` `v3` động từ nhóm I/II/III (viết ở **thể ます**), `i` tính từ い, `na` tính từ な, `x` từ khác/cụm từ.
- Hội thoại (`dialog`): mỗi dòng `vai|kana có dấu cách|dạng chữ Hán|nghĩa`, vai là `A` hoặc `B`; dòng `---` là chuyển cảnh.
- Câu mẫu: các từ cách nhau bằng **dấu cách**, trợ từ đứng riêng; `へ=に` nghĩa là đáp án へ nhưng chấp nhận cả に. Sau dấu `|` là nghĩa tiếng Việt.

Sau khi sửa dữ liệu, chạy kiểm tra (cần Node.js 18+):
```bash
npm test
```
Rồi tăng `VERSION` trong `sw.js` (vd `n5-v2`) để máy đã cài app nhận bản mới.

## Nguồn nội dung & bản quyền

- Phạm vi từ vựng và mẫu ngữ pháp theo trình tự giáo trình *Minna no Nihongo Shokyū I* (3A Corporation). Từ vựng cả 25 bài đã đối chiếu và bổ sung theo mục "I. Từ vựng" của *Giải thích ngữ pháp và từ vựng* (bản tiếng Việt), gồm cả phần 練習C; tên riêng/tên giả định không đưa vào. Câu 会話 nằm ở trường `kaiwa` riêng của mỗi bài (Bài 1 và 23 không có mục 会話 trong sách). Nhóm động từ đã kiểm theo bảng "Biến đổi động từ" ở phụ lục sách.
- Hội thoại luyện tập trong repo là **tự soạn**. Hội thoại nguyên văn của sách không đưa vào repo hay trang web; chỉ nhập riêng trên máy người học.
- Giải thích ngữ pháp và **toàn bộ câu ví dụ được viết lại** để luyện tập, không sao chép nguyên văn sách. Nên dùng game song song với sách và giáo viên.
- Hình chú corgi Mochi (và logo app ghép từ hình này) do chủ dự án tạo bằng **Google Gemini** rồi cung cấp; đã cắt nền, bỏ biểu tượng ✦ ở góc khi ghép vào app.
- Nếu phát hiện từ/nghĩa chưa chính xác, sửa trực tiếp trong file bài tương ứng.
