# So sánh với các game cùng thể loại

Ngày: 10/12/2026 · Lần đầu so sánh (chưa có bản trước).

Mốc so sánh là các tính năng phổ biến của từng thể loại, không chép riêng game nào. "Có" nghĩa là đã thấy trong code (ghi tên hàm/file làm bằng chứng).

## Hành động thế giới mở trong thành phố

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Nhiệm vụ | Một phần | 4 loại lặp lại: giao gốm, xe ôm, đua đêm, truy đuổi (`MINFO` trong `2-game.js`). Chưa có cốt truyện nối các nhiệm vụ |
| Hoạt động bên lề | Có | Nhặt 24 bao lì xì, đua online, Đêm Zombie |
| Tiêu tiền, mua bán | Một phần | Tiền chỉ dùng để sơn/sửa xe 40.000₫ (`doPaint`) và trả tiền khi nằm viện hoặc bị bắt (`respawn`). Chưa mua được xe, nhà, quần áo, vũ khí |
| Nâng cấp nhân vật | Chưa | Không có máu tối đa, sức bền, kỹ năng bắn tăng dần |
| Truy nã nhiều cấp | Có | 5 sao (`crime`, `setStars`), cảnh sát đi bộ và lái xe, trực thăng từ 3 sao |
| Chốt chặn đường | Chưa | Cảnh sát chỉ đuổi theo, chưa lập rào chắn |
| Người dân có cảm xúc, phản ứng | Có | Mới làm: tính cách, 6 nét mặt, giơ tay, gọi điện, nói chuyện (`pedMind`) |
| Lịch sinh hoạt theo giờ | Chưa | Người dân đi y như nhau sáng hay tối |
| Radio | Có | Nhiều đài, đổi bằng R (`STATIONS` trong `4-ui.js`) |
| Điện thoại trong game | Chưa | |
| Vào được nhà, có nội thất | Chưa | Nhà chỉ là khối đặc |
| Thuyền, máy bay | Chưa | Có biển và sông nhưng chưa đi thuyền được |

## Lái xe và đua xe

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Cảm giác lái, drift, treo, trọng tâm | Có | `playerVehStep`, `suspStep`, 3 mức hỗ trợ lái |
| Nhiều loại xe | Có | Xe máy (3 dáng), sedan, hatchback, SUV, taxi, cảnh sát, siêu xe, GT, xe 16 chỗ, buýt |
| Hư hỏng xe | Một phần | Có máu xe, bốc khói, cháy, nổ, lật. Chưa móp, rơi cản, vỡ kính theo từng bộ phận |
| Độ xe (sơn, mâm, động cơ) | Một phần | Chỉ sơn ngẫu nhiên màu ở tiệm sơn. Chưa chọn màu, mâm, nâng máy |
| Garage cất xe | Chưa | Xe lấy được sẽ mất khi đi xa |
| Giải đua | Có | Đua đêm với 3 xe AI, đua online với bạn bè |
| Bảng kỷ lục | Một phần | Chỉ Đêm Zombie lưu kỷ lục (`ZG.best`). Đua chưa lưu thời gian tốt nhất |
| Bóng ma kỷ lục (ghost) | Chưa | |
| Phát lại (replay) | Chưa | |

## Bắn súng góc nhìn thứ ba

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Nhiều vũ khí | Có | Súng ngắn, tiểu liên, hoa cải, súng trường, kiếm, thương, đao (`WEAP`) |
| Ngắm sát vai, góc nhìn thứ nhất | Có | `gunAiming`, `CAM.mode 3` |
| Giật súng | Chưa | Chỉ có độ tản đạn (`spread`), nòng súng không giật lên |
| Lựu đạn | Chưa | |
| Nấp sau vật cản | Chưa | |
| Trúng đầu gây thêm sát thương | Chưa | |
| Hiệu ứng trúng đạn | Một phần | Có khói bụi (`puff`), người ngã. Chưa có tia máu, vết đạn trên tường |
| Kẻ địch thông minh | Một phần | Đồng đội biết đi vòng (`flank`), lính tiếp viện. Cảnh sát chưa biết vây bắt, gọi thêm người |

## Sinh tồn zombie

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Nhiều loại zombie | Có | Thường, chạy, to (`zk`) |
| Đợt tấn công | Có | `ZG.wave`, lính quân đội tới yểm trợ mỗi đợt |
| Vũ khí, đồ hồi máu rơi ra | Có | Vật phẩm (`takeItem`, `itemsUpdate`) |
| Tiếng động thu hút zombie | Chưa | Bắn súng chưa làm zombie ở xa kéo tới |
| Đồ tiếp tế thả dù | Chưa | |
| Dựng rào chắn, phòng thủ | Chưa | |
| Chế tạo đồ | Chưa | |

## Chơi online

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Thấy người chơi khác, bắn nhau | Có | `5-net.js`, `netShot`, `netHit` |
| Đua với nhau | Có | `openOnlineRace`, phím J |
| Nói chuyện | Một phần | 5 câu nói nhanh (`EMOTES`). Chưa gõ chữ tự do |
| Làm nhiệm vụ cùng nhau | Chưa | Khó, vì `room` chỉ chia sẻ vị trí, không có máy chủ giữ nhiệm vụ chung |
| Lưu tiến trình | Có | `save()` lưu tiền, vũ khí, đồng đội, lì xì |
| Bảng xếp hạng toàn cầu | Không làm được | Không có máy chủ riêng, `room` chỉ biết người đang online |

## Đồ họa, âm thanh, hiệu năng

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Ánh sáng, bóng đổ, hậu kỳ HDR | Có | `shadowPass`, `POST`, bloom, MSAA |
| Phản chiếu đường ướt | Có | `wetReflections` |
| Thời tiết, ngày đêm | Có | 6 kiểu thời tiết, sấm chớp |
| Hạt (khói, lửa, bụi) | Có | `addPart` |
| Hoạt cảnh nhân vật | Một phần | Dáng đi, cảm xúc, cử chỉ làm bằng code. Người ngã chưa mềm theo vật lý (ragdoll) |
| Âm thanh 3D | Một phần | To nhỏ theo khoảng cách (`vol`), chưa nghe trái/phải |
| Nhạc theo tình huống | Chưa | Nhạc radio chỉ bật khi ngồi trong xe (`musicUpdate`), chưa đổi nhạc khi bị truy nã hay đánh nhau |
| Mức đồ họa, FPS cao | Có | THẤP/VỪA/CAO, chế độ khung hình CAO NHẤT (`FPSM`) |

## Giao diện và tiện ích

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Bản đồ nhỏ, bản đồ lớn, GPS | Có | `3e-maps.js`, đặt điểm đến bằng M |
| Hướng dẫn lần đầu | Có | `G.tut`, các dòng gợi ý |
| Nút cảm ứng trên điện thoại | Có | |
| Tay cầm chơi game | Chưa | |
| Đổi phím | Chưa | |
| Thành tích | Chưa | |
| Nhiều bản lưu | Chưa | Chỉ 1 bản lưu |

## Việc nên làm tiếp (xếp theo mức đáng làm)

1. **Garage và độ xe**: mua xe, cất xe, chọn màu sơn, mâm, nâng động cơ. Hiện tiền gần như không có chỗ tiêu, nên kiếm tiền chưa có ý nghĩa. Độ khó: **Vừa**.
2. **Cốt truyện ngắn**: 6–8 nhiệm vụ nối nhau với các nhân vật sẵn có (cô Ba, anh Tư, bé Na, chú Sáu), có đoạn hội thoại và phần thưởng mở khóa. Cho người chơi mục tiêu rõ ràng. Độ khó: **Vừa–Khó**.
3. **Bắn súng đã tay hơn**: giật súng, trúng đầu gây thêm sát thương, tia máu và vết đạn trên tường, thêm lựu đạn. Người chơi cảm nhận ngay mỗi lần bắn. Độ khó: **Dễ–Vừa**.
4. **Hư hỏng xe theo bộ phận**: thân móp, cản rơi, kính nứt, đèn vỡ khi đâm. Xe trông thật hơn khi va chạm. Độ khó: **Vừa**.
5. **Cảnh sát thông minh hơn**: lập chốt chặn ở mức 3 sao trở lên, vây bắt, gọi thêm xe. Truy nã sẽ căng thẳng hơn. Độ khó: **Vừa**.
6. **Đêm Zombie sâu hơn**: tiếng súng kéo zombie ở xa tới, thùng tiếp tế thả dù, dựng rào chắn. Độ khó: **Vừa**.
7. **Kỷ lục đua và bóng ma**: lưu thời gian tốt nhất mỗi đường đua, chạy lại cùng "bóng ma" của lần tốt nhất. Độ khó: **Vừa**.
8. **Lịch sinh hoạt người dân**: sáng đi chợ đông, trưa vắng, tối quán xá đông người, khuya ít người. Phố trông sống động hơn. Độ khó: **Vừa**.

Những việc không làm được vì giới hạn của game:
- Làm nhiệm vụ online cùng nhau và bảng xếp hạng toàn cầu: `room` chỉ chia sẻ vị trí, không có máy chủ riêng.
- Gõ chat tự do khó làm an toàn: hiện chỉ dùng 5 câu nói nhanh có sẵn.
