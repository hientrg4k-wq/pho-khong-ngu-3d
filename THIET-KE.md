# Thiết kế Phố Không Ngủ 3D

## Trải nghiệm chính

Minh đi bộ hoặc lái xe trong thành phố, gặp người dân, làm nhiệm vụ, kiếm tiền, chiến đấu và đối phó với truy nã. Trò chơi chạy trong trình duyệt WebGL2 trên máy tính và điện thoại. Máy tính dùng bàn phím và chuột. Điện thoại dùng các vùng chạm khi xoay ngang.

- Cảnh mở đầu ở bãi xe nối tiếp trận đánh và cuộc truy đuổi. Các nhiệm vụ có điều kiện thắng, thua và phần thưởng riêng. Xem [Hướng dẫn](HUONG-DAN.md) và [Cốt truyện](COT-TRUYEN.md).
- Tiền, kinh nghiệm và điểm của từng chế độ được tính riêng. Khi Minh gục ở chế độ thường, trò chơi xử lý thất bại và hồi sinh. Đêm Zombie có vòng chơi và kỷ lục riêng.
- Bản chính dùng tiến trình và các ô lưu. Đường dẫn `?ben=1` mở Bến 07 để thử cảnh. Các lượt thử không được ghi vào tiến trình chính.
- Nâng cấp hình ảnh giữ nguyên luật chơi, hướng điều khiển, kích thước va chạm và cách lưu. Khi chưa rõ thay đổi nào ảnh hưởng đến luật chơi, hỏi chủ dự án.

## Cấu hình dùng chung

`src/0-config.js` nạp trước mã mô phỏng. Các bảng `MOVE`, `FOOT_K` và `PLAYER_HP` quy định vận tốc và máu nhân vật. `VDEF` và `MODEL_DEF` quy định xe cơ bản. `WEAP`, `ZK` và `WAVE_REWARD` quản lý vũ khí, chỉ số zombie và thưởng theo đợt. `ECO`, `SKILLS` và `XP_RULES` quản lý kinh tế, kỹ năng và kinh nghiệm.

Khi thêm thông số cân bằng, đặt giá trị vào tệp này. Giữ logic tính toán trong mô-đun sử dụng. Các giá trị riêng của nhiệm vụ và chế độ cũ còn ở mô-đun tương ứng.

## Kỹ thuật

- Trên bản đồ, tọa độ là x, y. Trong cảnh 3D, mặt đất dùng x, z và trục đứng là Y. Mười đơn vị trong game tương ứng một mét.
- Mã mô phỏng trong `src/1-core.js`, `src/2-game.js` và các mô-đun nhiệm vụ cấp trạng thái cho bộ vẽ. Tra [cấu trúc](docs/ghi-chu/cau-truc.md) và [quy ước](docs/ghi-chu/quy-uoc.md) theo tính năng trước khi sửa.
- Tôn trọng các mức đồ họa, chế độ giảm chuyển động và ngân sách điểm ảnh điện thoại. Bản chơi tự chứa tài nguyên, dùng được cả khi mở cục bộ.
- Dùng `node build.js` để tạo lại hai bản trong `dist/`. Không sửa trực tiếp HTML đã ghép. Với thay đổi mã, chạy trò chơi và kiểm thử theo [quy tắc dự án](AGENTS.md).
