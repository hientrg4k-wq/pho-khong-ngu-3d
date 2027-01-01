# Theo dõi lỗi Phố Không Ngủ 3D

Ghi cách tái hiện, kết quả quan sát, phạm vi và tình trạng kiểm tra. Lỗi nằm ngoài việc đang làm chỉ được ghi nhận tại đây.

## Bến 07 · Đã kiểm tra

Đã kiểm tra bằng Chromium với `test/ben-drive.js`. Môi trường cảm ứng mô phỏng màn hình 956 × 440, chưa chạy trên iPhone vật lý.

- **B07-01 · Giao diện cảm ứng** — Vào lái xe trên màn hình ngang 956 × 440. Quy tắc ẩn tốc độ cũ trùng với việc ẩn đồng hồ tròn. Đã khôi phục chỉ báo tốc độ và tách đồng hồ khỏi các nút góc phải.
- **B07-02 · Chuyển cảnh** — Thoát trận đánh rồi chọn lái xe. Đã dọn nhiệm vụ trước khi đặt giờ mới. Thử hai lượt chỉ có một sedan, giờ vẫn là 15 giờ 40.
- **B07-03 · Góc máy** — Xuống xe trong lúc máy quay đang xoay rồi lên lại. Đã dừng góc quay cũ khi rời ghế lái.

- **B07-04 · Hiệu ứng trúng đòn** — Khi chuyển ngay từ trận đánh sang lái xe, vệt đỏ của lượt cũ còn ở góc màn hình. Đã xóa hiệu ứng khi mở cảnh mới và kiểm tra số vệt còn lại bằng 0 trên bản máy tính.

## Cần xác minh riêng

- **PHO-01 · Mái nhà bờ bắc** — Từ làn phía nam kênh, nhìn qua lan can ở đoạn gần giao lộ phía tây Bến 07, có một mặt phẳng nâu trông như mái rời khỏi nhà. Ảnh thử mức Vừa cho thấy hiện tượng từ một số góc. Chưa xác định là do hình học hay do ẩn chi tiết ở xa. Chưa sửa.

- **PHO-02 · Phông chữ ngoài** — Khi thử bản chính trên máy chủ cục bộ, một lượt Chromium báo thiếu tiêu đề CORS cho hai tệp Be Vietnam Pro từ fonts.gstatic.com. Truy vấn lại cả hai địa chỉ trả HTTP 200 kèm quyền cho phép mọi nguồn. Lần chạy lại cùng bài thử không gặp lỗi console. Ghi nhận sự phụ thuộc mạng, chưa thay phông chữ.

## Điện thoại · Đang theo dõi

- **PHO-03 · Đen màn hình, đứng hình hoặc thoát về màn hình chính** — Người chơi gặp trên iPhone 17 Pro Max. Đã giảm bộ nhớ đồ họa cho bản đồ, nội thất và các vùng phố khuất. Khi hạ xuống mức Thấp, game giải phóng bộ đệm hậu kỳ. Chưa có nhật ký hệ thống của iPhone để kết luận nguyên nhân thoát ứng dụng.
- **PHO-04 · Khôi phục khi bị gián đoạn** — Bản trước ghi tiến trình sau 20 giây mô phỏng và thiếu vị trí ngoài ô lưu thủ công. Đã thử tự lưu mỗi 8 giây, ẩn trang, rời trang, tạm dừng và mô phỏng mất WebGL bằng Chromium cảm ứng 956 × 440. Tải lại khôi phục được tiền và vị trí, hạ đồ họa và giữ nguyên ô lưu. Chưa kiểm tra khi iOS buộc đóng tiến trình thật.

## Máy tính · Đang theo dõi

- **PHO-05 · Bài thử gương báo hỏng hai mục** — `node test/guong.js` báo xe đỏ phía sau chiếm ít điểm ảnh trong gương hơn mức bài thử đòi: 2310 so với 4000 ở gương giữa, 646 so với 1500 ở gương trái. Bản `61be134` cũng ra gần như cùng số này (chạy ngày 31/12/2026, RTX 3050). Xe vẫn hiện đúng bên trong gương. Chưa rõ mức của bài thử đã cũ hay ảnh trong gương bị nhỏ đi.

- **PHO-06 · Đoàn xe đàn em hay kẹt** — Ngồi xe có hai xe đàn em đi trước và chặn hậu, ghim điểm trên bản đồ. Trước đây khoảng một nửa số lượt chạy `test/convoy.js` không ổn: xe kẹt cạnh tường, đoàn không tới nơi trong 120 giây. Đã sửa ngày 31/12/2026. Xe kẹt thì tính trước đường lùi rồi mới lùi. Xe anh đi theo vệt bánh xe trước. Người giao việc không bật hộp thoại khi đoàn chạy ngang. Chạy 20 bộ xúc xắc (`SEED=1` đến `20`): cả 20 lượt tới nơi, lâu nhất 64 giây, không có cú va giữa ba xe. Còn lại: 7 trong 20 lượt vẫn báo hỏng một vài mục về tốc độ trung bình hoặc thứ tự xe, thường gặp khi đoàn nhường người đi bộ hoặc gặp xe chắn.
- **PHO-07 · Đồng đội cầm súng trường có lúc không bắn** — Có xe đỗ chắn giữa, đồng đội đi thẳng vào chiếc xe rồi đẩy tới đẩy lui, không bắn. Thấy ở `test/mates.js` với `SEED=2` và `SEED=9`. Đã sửa ngày 31/12/2026: đồng đội chọn chỗ đứng gần nhất bắn trúng được rồi đi vòng qua đó. `test/mates.js` có thêm mục xe chắn giữa.
- **PHO-08 · Băng đứng trong cửa hàng** — Nhóm băng đang ở giữa đường được dời về vỉa hè gần nhất, có lúc chỗ đó nằm trong tiệm nên họ chen người chơi ở cửa. Thấy ở GYM ĐẦU PHỐ. Đã sửa ngày 31/12/2026: `offRoadNear` và `gangSpot` bỏ qua điểm nằm trong nhà. Chạy lại `test/places.js` sáu lượt, không còn kẹt cửa.
- **PHO-09 · Đạn bắn xuyên tường** — Tường cửa hàng, nhà mở cửa vào được chỉ dày 0,1 đến 0,4 mét. Máy dò điểm đạn cách nhau 1 mét một lần nên bỏ sót. `test/dan-tuong.js` bắn 734 phát qua tường mỏng thì 372 phát xuyên, và địch nhìn thấy người qua tường 440 lần. Đã sửa ngày 31/12/2026: `solidRay` (`1-core.js`) tính đúng điểm đạn chạm tường, dùng cho cả đạn, tầm nhìn, tên lửa và lựu đạn. Chạy lại 752 phát, không phát nào xuyên. Vách kính salon xe cũng chặn đạn.
- **PHO-10 · Bài thử ride hỏng ở vài lượt** — `SEED=8` báo đàn em không bắn từ xe, `SEED=9` báo xe hộ tống không vượt lên trước. Bản `96c53c7` cũng hỏng như vậy. `SEED=7` xe đàn em lại gần được 39 đơn vị, bài thử đòi 40. Chưa sửa.
- **PHO-11 · Bài thử ben-drive báo góc máy không xoay** — `node test/ben-drive.js` dừng ở mục "orbit follows a stationary car": xe đứng yên nhưng góc nhìn chưa xoay đủ. Bản `96c53c7` cũng hỏng như vậy. Chưa sửa.
- **PHO-12 · Bài thử arena lúc đạt lúc không** — Chạy tám hạt giống ngày 01/01/2027: bản mới hỏng 3 lượt, bản `96c53c7` hỏng 5 lượt. Hay gặp hai chuyện: công an, quân đội xuống xe chưa đúng góc thứ tư; một Trẻ Trâu đánh xong không tìm được xe để đi tiếp vì cả tốp đã chạy xa. Chưa sửa.
- **PHO-13 · Đoàn xe ôm cua quá đà ở ngã tư** — `test/convoy.js` chạy 12 hạt giống ngày 01/01/2027: bản "Thật Việt Nam" hỏng 3 lượt (1, 2, 12), mốc `4af1dc0` hỏng 1 lượt (3). Xe anh lao lên vỉa hè ở góc phố, quay lại mất 10 đến 20 giây nên tốc độ trung bình tụt. Chỗ xe chậm không có xe đỗ hay tường mới, chỉ có thêm một cọc biển tên đường. Chưa rõ cọc có làm hỏng thêm không. Chưa sửa.

## Phố Việt · Quan sát trên bản 5ffc9c3

Chụp từ Chromium, mức LAPTOP FHD, khung 1200 × 675. Các tọa độ dưới đây là vị trí quán hoặc nhóm người trên bản đồ. Chưa sửa đồ họa.

- **PHO-14 · Số nhà không khớp** — Quán phở gần (1153, 2147), 10 giờ. Biển Cà phê phin ghi số 88, tấm biển xanh dưới mái ghi 2. Dòng địa chỉ trong `3b-scene.js` và số trong `tvHouse` được chọn độc lập.
- **PHO-15 · Đồ vỉa hè chồng lên khách** — Quán bia gần (1373, 4126) trong khu chợ đêm, 20 giờ. Bảng giá xuất hiện giữa ghế và người ngồi. Ở cà phê cóc (4666, 2253), 15 giờ, lá từ chậu cây che kín đầu khách. Cần đối chiếu chỗ đặt đạo cụ với chỗ ngồi.
- **PHO-16 · Trang phục người gặt** — Ruộng gần (-616, 4084), 8 giờ. Người gặt đeo ba lô, có nón cách đỉnh đầu một khoảng rõ rệt. Cần kiểm tra mẫu người được chọn và điểm gắn nón khi đang làm việc.
