# So sánh với các game cùng thể loại

Ngày: 11/12/2026 · Lần thứ hai (lần trước: 10/12/2026).

Mốc so sánh là các tính năng phổ biến của từng thể loại, không chép riêng game nào. "Có" nghĩa là đã thấy trong code, có ghi tên hàm hoặc file làm bằng chứng.

## Đã làm thêm từ lần trước (20 commit)

- Gara độ xe: sơn, mâm, động cơ, lốp, nitro; cất tối đa nhiều xe; xe hỏng theo từng bộ phận (`6d-cars.js`, `partDamage`).
- Kỷ lục mỗi đường đua và xe bóng mờ (`RACE`, `drawGhost3`).
- Đêm Zombie sâu hơn: tiếng súng kéo zombie, thùng tiếp tế thả dù, rào chắn (`6e-zombies.js`). Đêm Zombie gộp vào chế độ thường.
- Âm thanh: nghe trái/phải, vọng phố, nhạc hành động tự bật (`spat`, `AU.score`).
- Máu, vỏ đạn, vết cháy, người ngã từ từ.
- Băng đảng có địa bàn, trụ sở, gia nhập băng, đàn em, xe tuần, Đại chiến băng đảng.
- NPC biết núp, né đạn, ló ra bắn trả (`useCover`, `coverFight`).
- Căn cứ quân đội, trụ sở công an, cảnh sát và quân đội lái xe tới dẹp loạn.
- Lưu game 5 ô (`6g-saves.js`), màn hình THÔNG TIN GAME, chế độ ẩn.
- Bản đồ lớn phóng to/thu nhỏ.
- Bộ xe và 8 bộ đồ theo ảnh anh gửi (xuất FBX), nút TRANG PHỤC.
- Pô độ nổ "bùm bùm" có lửa và tia lửa; xe AI nhường người đi bộ; lái trên điện thoại mượt hơn.

## Hành động thế giới mở trong thành phố

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Nhiệm vụ | Một phần | Vẫn 4 loại lặp lại (`MINFO`). Chưa có cốt truyện nối các nhiệm vụ. Tab "Bối cảnh" trong THÔNG TIN GAME chỉ là phần giới thiệu |
| Hoạt động bên lề | Có | Lì xì, đua, kỷ lục đua, Đêm Zombie, Đại chiến băng đảng |
| Tiêu tiền, mua bán | Một phần | Có chỗ tiêu ở gara độ xe (`pay`) và trụ sở băng (hồi máu, đạn, thuê đàn em). Chưa mua được xe, nhà, súng; quần áo đổi miễn phí |
| Nâng cấp nhân vật | Chưa | Máu cố định 200 (`PLAYER_HP`), chưa có kỹ năng tăng dần |
| Truy nã nhiều cấp | Có | 5 sao, trực thăng, cảnh sát đột kích băng đảng |
| Chốt chặn đường | Chưa | Cảnh sát chỉ đuổi theo |
| Người dân có cảm xúc, phản ứng | Có | `pedMind`; xe AI nhường người đi bộ (`obstacleAhead`) |
| Băng đảng, địa bàn | Có | 3 băng, trụ sở, gia nhập băng (`6c-gangs.js`, `6f-hq.js`) |
| Lịch sinh hoạt theo giờ | Chưa | Phố đông như nhau sáng hay tối, chỉ khác zombie ban đêm |
| Radio | Có | `STATIONS` |
| Điện thoại trong game | Chưa | |
| Vào được nhà, có nội thất | Chưa | Nhà là khối đặc |
| Thuyền, máy bay | Chưa | Có trực thăng cảnh sát nhưng người chơi không lái được |

## Lái xe và đua xe

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Cảm giác lái, drift, treo, trọng tâm | Có | `playerVehStep`, 3 mức hỗ trợ lái, cần lái điện thoại mới (`joyDrive3`) |
| Nhiều loại xe | Có | Thêm 4 ô tô và 5 xe máy theo ảnh anh gửi |
| Hư hỏng xe theo bộ phận | Có | Móp, kính nứt, đèn hỏng, cản rơi (`partDamage`, `crumpleGeo`) |
| Độ xe | Có | Sơn, mâm, động cơ, lốp, nitro (`applyTune`) |
| Garage cất xe | Có | `G.garage`, tối đa `GARAGE_MAX` |
| Pô độ, nổ pô | Có | `exhaustFx`, `sfxBackfire` |
| Giải đua | Có | Đua đêm, đường đua `RACE_TRACKS`, đua online |
| Bảng kỷ lục | Có | Lưu `pkn-race` mỗi đường đua |
| Bóng ma kỷ lục | Có | `drawGhost3` |
| Phát lại (replay) | Chưa | |

## Bắn súng góc nhìn thứ ba

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Nhiều vũ khí | Có | 4 súng, kiếm, thương, đao (`WEAP`) |
| Ngắm sát vai, góc nhìn thứ nhất | Có | `gunAiming`, `CAM.mode 3` |
| Giật súng | Chưa | Chỉ có độ tản đạn |
| Lựu đạn | Chưa | |
| Người chơi nấp sau vật cản | Chưa | NPC đã biết núp (`useCover`), người chơi thì chưa |
| Trúng đầu gây thêm sát thương | Chưa | |
| Hiệu ứng trúng đạn | Một phần | Có tia máu, vết máu, vỏ đạn. Chưa có vết đạn trên tường |
| Kẻ địch thông minh | Có | Núp, né, ló ra bắn, rút lui, gọi xe (`coverFight`, `callTroops`) |

## Sinh tồn zombie

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Nhiều loại zombie | Có | Thường, chạy, to |
| Đợt tấn công | Có | 5 đợt, có thưởng (`ZEV_WAVES`) |
| Tiếng động thu hút zombie | Có | `zombieHear` |
| Đồ tiếp tế thả dù | Có | `DROPS` |
| Dựng rào chắn, phòng thủ | Có | `BARS`, phím B |
| Ngày và đêm khác nhau | Có | Zombie chỉ 19:00–5:00, căn cứ là chỗ trú ban đêm |
| Chế tạo đồ | Chưa | |

## Chơi online

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Thấy người chơi khác, bắn nhau | Có | `5-net.js` |
| Đua với nhau | Có | `joinOnlineRace` |
| Nói chuyện | Một phần | 5 câu nói nhanh (`EMOTES`) |
| Làm nhiệm vụ cùng nhau | Không làm được | `room` chỉ chia sẻ vị trí, không có máy chủ giữ nhiệm vụ chung |
| Lưu tiến trình | Có | `save()` và 5 ô lưu |
| Bảng xếp hạng toàn cầu | Không làm được | Không có máy chủ riêng |

## Đồ họa, âm thanh, hiệu năng

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Ánh sáng, bóng đổ, hậu kỳ HDR | Có | `shadowPass`, `POST` |
| Phản chiếu đường ướt, thời tiết | Có | 6 kiểu thời tiết |
| Hạt (khói, lửa, máu, tia lửa) | Có | `addPart`, `stains` |
| Hoạt cảnh nhân vật | Một phần | Có cử chỉ, cảm xúc, ngã từ từ. Chưa ngã mềm theo vật lý (ragdoll) |
| Âm thanh 3D | Có | Trái/phải, xa thì đục, vọng phố (`spat`) |
| Nhạc theo tình huống | Có | `AU.score`, `actionLevel()` |
| Mức đồ họa, FPS cao | Có | THẤP/VỪA/CAO, máy mạnh tự chọn VỪA (`PHONE_HI`) |

## Giao diện và tiện ích

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Bản đồ nhỏ, bản đồ lớn phóng to, GPS | Có | `3e-maps.js`, `MAPV` |
| Hướng dẫn lần đầu, màn hình thông tin | Có | `G.tut`, `6h-info.js` |
| Nút cảm ứng trên điện thoại | Có | Cần lái co theo màn hình |
| Nhiều bản lưu | Có | 5 ô (`SLOT_N`) |
| Tay cầm chơi game | Chưa | Chưa dùng `getGamepads` |
| Đổi phím | Chưa | |
| Thành tích | Chưa | |

## Việc nên làm tiếp (xếp theo mức đáng làm)

1. **Bắn súng đã tay hơn**: thêm giật súng, trúng đầu gây thêm sát thương, vết đạn trên tường và lựu đạn. Mỗi lần bắn người chơi đều cảm nhận được. Độ khó: **Dễ–Vừa**.
2. **Cốt truyện ngắn**: 6–8 nhiệm vụ nối nhau với cô Ba, anh Tư, bé Na, chú Sáu và 3 băng đảng, có hội thoại và phần thưởng mở khóa. Cho người chơi mục tiêu rõ ràng. Độ khó: **Vừa–Khó**.
3. **Cảnh sát lập chốt chặn**: từ 3 sao, xe cảnh sát đỗ chắn ngang đường phía trước, có gai lốp, và gọi thêm xe. Bị truy nã sẽ căng thẳng hơn. Độ khó: **Vừa**.
4. **Người chơi nấp sau vật cản**: bấm một nút để dựa vào tường hoặc xe, ló ra bắn. Phần núp của NPC đã có sẵn để dùng lại. Hợp với Đại chiến băng đảng. Độ khó: **Vừa**.
5. **Cửa hàng mua súng, mua xe, mua nhà an toàn**: tiền có thêm chỗ tiêu. Nhà an toàn là chỗ lưu game và cất xe. Độ khó: **Vừa**.
6. **Lịch sinh hoạt người dân**: sáng chợ đông, trưa vắng, tối quán xá đông, khuya ít người, giờ cao điểm kẹt xe. Phố trông sống hơn. Độ khó: **Vừa**.
7. **Thành tích**: khoảng 20 huy hiệu, ví dụ nổ pô 100 lần, drift 10.000 điểm, qua 5 đợt zombie, có thông báo khi đạt được. Độ khó: **Dễ**.
8. **Tay cầm chơi game**: lái và bắn bằng tay cầm cắm vào máy tính hoặc nối với điện thoại, rung khi đâm hoặc nổ pô. Độ khó: **Dễ–Vừa**.

Những việc không làm được hoặc rất khó vì giới hạn của game:
- Làm nhiệm vụ online cùng nhau và bảng xếp hạng toàn cầu: `room` chỉ chia sẻ vị trí, không có máy chủ riêng.
- Gõ chat tự do: khó làm an toàn, nên vẫn dùng câu nói nhanh có sẵn.
- Vào nhà có nội thất, phát lại (replay), lái thuyền: làm được nhưng **Khó** và nặng file, nên để sau.
