---
name: so-sanh
description: So sánh game Phố Không Ngủ 3D với các game cùng thể loại (thế giới mở, lái xe, bắn súng, zombie, chơi online) để tìm xem game còn thiếu những gì. Dùng mỗi khi người dùng gõ "so sánh" hoặc /so-sanh.
---

# So sánh với các game cùng thể loại

Người dùng gõ **"so sánh"** (hoặc `/so-sanh`) để biết game còn thiếu gì so với các game cùng chủ đề. Chỉ kiểm tra và báo cáo. **Không sửa code** cho đến khi người dùng chọn việc cần làm.

Trả lời bằng tiếng Việt, gọi người dùng là "anh", viết ngắn gọn, dễ hiểu (người dùng mới học lập trình).

## 1. Kiểm kê game đang có gì (đọc code, không đoán)

- Đọc `CLAUDE.md` (chi tiết từng file: grep trong `docs/ghi-chu/`), `HUONG-DAN.md` và `SO-SANH.md` (kết quả lần trước, nếu có).
- Kiểm tra trong `src/` bằng tìm kiếm cho từng hạng mục bên dưới. Mỗi tính năng ghi là "đã có" chỉ khi thấy trong code. Ghi kèm tên hàm hoặc tên file làm bằng chứng.
- Xem `git log --oneline` kể từ lần so sánh trước để biết đã làm thêm những gì.

## 2. So với các game cùng thể loại

Mốc so sánh là các tính năng **phổ biến của từng thể loại**, không chép riêng game nào và không dùng tên, nhân vật hay tài sản của game khác:

- **Hành động thế giới mở trong thành phố:**
  - cốt truyện và nhiệm vụ chính, nhiệm vụ phụ, hoạt động bên lề
  - mua bán (nhà, xe, quần áo, vũ khí), nâng cấp nhân vật
  - truy nã nhiều cấp, giờ giấc và lịch sinh hoạt của người dân (NPC)
  - radio, điện thoại trong game
  - thế giới có nội thất, vào được nhà
- **Lái xe và đua xe:**
  - cảm giác lái, hư hỏng xe theo từng bộ phận
  - độ xe (sơn, mâm, động cơ), garage cất xe
  - giải đua, bảng xếp hạng, bóng ma kỷ lục (ghost), camera phát lại (replay)
- **Bắn súng góc nhìn thứ ba:**
  - nấp sau vật cản, ngắm và giật súng, nhiều loại vũ khí, ném lựu đạn
  - trí tuệ của kẻ địch (đánh vòng, gọi thêm người)
  - trúng đầu, hiệu ứng trúng đạn
- **Sinh tồn zombie:**
  - nhiều loại zombie, đợt tấn công, phòng thủ, chế tạo, đồ tiếp tế
  - ngày và đêm khác nhau, tiếng động thu hút zombie
- **Chơi online:**
  - chơi cùng nhau làm nhiệm vụ, đua với nhau, chat
  - lưu tiến trình, bảng xếp hạng
- **Đồ họa, âm thanh, hiệu năng:**
  - ánh sáng, bóng, phản chiếu, hạt, thời tiết, hoạt cảnh nhân vật
  - âm thanh 3D, nhạc theo tình huống
  - mức đồ họa, FPS cao
- **Giao diện, điện thoại, tiện ích:**
  - bản đồ, GPS, hướng dẫn chơi lần đầu, cài đặt phím, tay cầm chơi game
  - lưu nhiều bản, thành tích

Có thể tìm trên web để cập nhật các tính năng mới phổ biến của thể loại, nếu công cụ tìm kiếm dùng được.

## 3. Báo cáo

Viết theo đúng thứ tự:

1. **Đã làm thêm từ lần trước**: vài dòng, chỉ khi có `SO-SANH.md` cũ.
2. **Bảng so sánh theo hạng mục**, mỗi hạng mục một bảng có các cột:
   - Tính năng
   - Game mình: Có / Một phần / Chưa
   - Ghi chú ngắn
3. **Top 5–8 việc nên làm tiếp**, xếp theo mức đáng làm nhất (người chơi thấy rõ nhất, công sức vừa phải). Mỗi việc ghi:
   - cái thiếu là gì
   - vì sao đáng làm
   - độ khó: Dễ / Vừa / Khó
4. Hỏi anh muốn làm việc nào: liệt kê số thứ tự để anh chọn, hoặc chọn "làm hết".

Giới hạn của game cần nhớ khi đề xuất:
- Một file HTML, WebGL tự viết, không dùng thư viện hay CDN.
- Chạy được trên điện thoại.
- Đăng dạng Claude artifact. Online chỉ có `room` (biết ai đang ở đâu), không có server riêng.
- Không đề xuất những việc trái với giới hạn này. Nếu một tính năng phổ biến không làm được vì giới hạn, ghi rõ "không làm được vì ...".

## 4. Lưu kết quả

Ghi đè `SO-SANH.md` ở thư mục gốc của repo bằng kết quả lần này:
- ngày
- bảng so sánh
- danh sách việc nên làm

Sau đó commit và push file này (người dùng đã nhờ commit và push sau mỗi thay đổi). Lần sau dùng file này để báo "đã làm thêm từ lần trước".
