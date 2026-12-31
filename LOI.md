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

- **PHO-05 · Trang bị trình duyệt đóng đột ngột** — Gặp ngày 31/12/2026 trên laptop RTX 3050 khi chạy bài đo tự động, ở cả bản `61be134` và bản sau. Mã lỗi `c0000005`. Tệp ghi sập cho thấy bốn tiến trình con của Chromium dừng cùng một giây, trong đó có tiến trình phụ không chạy game. Lệnh cuối là ghi cố ý vào địa chỉ 0. Đã thử tắt âm thanh, tắt bộ tăng tốc JavaScript, dọn rác một luồng và bỏ cờ của Playwright: vẫn gặp. Trang trống tính toán liên tục 24 giây thì không gặp. Mở game bằng Chrome cài sẵn, không qua Playwright: năm lượt, mỗi lượt khoảng 25 giây, không gặp. Edge do Playwright điều khiển thì gặp. Chưa tìm ra nguyên nhân kích hoạt.
