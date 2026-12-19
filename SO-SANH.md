# So sánh với các game cùng thể loại

Ngày: 19/12/2026 · Lần thứ ba (lần trước: 11/12/2026).

Mốc so sánh là các tính năng phổ biến của từng thể loại, không chép riêng game nào. "Có" nghĩa là đã thấy trong code, có ghi tên hàm hoặc file làm bằng chứng.

## Đã làm thêm từ lần trước (84 commit)

- **Cốt truyện chính đủ 12 nhiệm vụ, 3 hồi**, có lựa chọn và 2 kết thúc, nút chơi liền mạch tự chạy tới cuối (`6y-story.js`, `6zd-story2.js`).
- Bản đồ thành **một hòn đảo**: bờ biển tự nhiên, núi, đường vành đai, cầu vịnh Hạ Long, cung đường xuyên miền, miền bắc (6 kiểu địa hình), miền nam (10 cảnh đẹp), Gia Lâm thật (`1h-island.js`, `1g-belt.js`, `1e-north.js`, `1d-south.js`).
- Người giao việc ở mọi miền (`6zc-regjobs.js`), việc từ đại ca, cấp bậc, cơ sở làm ăn (`6v`, `6w`, `6x`).
- Sao truy nã kiểu GTA có chốt chặn đường (`6o-wanted.js`), người chơi núp sau tường/xe (`6p-cover.js`), cửa hàng súng và xe (`6q-shops.js`).
- Mùa, lịch sinh hoạt người dân (`6r-seasons.js`); khói lửa cháy nổ (`6s-fire.js`); đèn xe chiếu sáng (`6t-lamps.js`).
- Gọi điện cho băng (`6u-phone.js`), Trẻ Trâu (bãi xe, gia nhập, bốc đầu), CSGT xe máy, băng chiếm bãi.
- Người 3D có khung xương và động tác thật, dáng khối vuông; nhà phố Việt Nam, xe và nhà mô hình 3D.

## Hành động thế giới mở trong thành phố

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Cốt truyện, nhiệm vụ chính | Có | 12 nhiệm vụ, lựa chọn, 2 kết thúc, chơi liền mạch (`STORY_NV`, `storyPlayAll`) |
| Nhiệm vụ phụ | Có | 4 việc cũ + 7 người giao việc ở các miền, việc từ đại ca |
| Hoạt động bên lề | Có | Đua, Đêm Zombie, Đại chiến, phá hang, zombie tấn công, chiếm bãi |
| Mua bán | Một phần | Mua súng, xe (`SHOPS`), cơ sở làm ăn (`BIZ`). Chưa mua nhà an toàn, quần áo vẫn miễn phí |
| Nâng cấp nhân vật | Một phần | Cấp bậc trong băng có quyền lợi (`RANKS`). Người chơi chưa có kỹ năng tăng dần (máu cố định `PLAYER_HP` 300) |
| Truy nã nhiều cấp | Có | Độ nóng, vòng lùng, chốt chặn từ 4 sao (`wantedRoadblocks`). Chưa có gai lốp |
| Lịch sinh hoạt theo giờ | Có | `SCHED_HOURS`, mùa `SEASONS` |
| Radio | Có | `STATIONS` |
| Điện thoại trong game | Một phần | Gọi băng (phím L). Chưa có danh bạ gọi người giao việc, tin nhắn |
| Vào nhà có nội thất | Chưa | Nhà là khối đặc |
| Thuyền, máy bay | Chưa | Thuyền chỉ để trang trí (`BOATS`) |

## Lái xe và đua xe

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Cảm giác lái, drift, treo | Có | `playerVehStep`, 3 mức hỗ trợ lái |
| Hư hỏng theo bộ phận | Có | `partDamage`, `crumpleGeo` |
| Độ xe, garage cất xe | Có | `applyTune`, `G.garage`, gara căn cứ trong truyện |
| Giải đua, kỷ lục, bóng ma | Có | `RACE_TRACKS`, `drawGhost3`, đua Bé Na trong truyện |
| Đường dài qua nhiều địa hình | Có | Cung đường xuyên miền, đường vành đai đảo |
| Phát lại (replay) | Chưa | |

## Bắn súng góc nhìn thứ ba

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Nhiều vũ khí | Có | Súng, đao kiếm, thương, dao phóng lợn, chai bia (`WEAP`) |
| Ngắm theo chuột, góc nhìn thứ nhất | Có | `aimTrace`, `CAM.mode 3` |
| Người chơi nấp | Có | `coverFind`, `coverMove` |
| Giật súng | Chưa | Chỉ có độ tản đạn |
| Lựu đạn | Chưa | Chỉ có chai bia ném |
| Trúng đầu gây thêm sát thương | Chưa | |
| Vết đạn trên tường | Chưa | Có tia máu, vết máu, vỏ đạn, dấu trúng (`hitMark`) |
| Kẻ địch thông minh | Có | Núp, né, đánh sườn, gọi xe viện binh, đầu hàng (`coverFight`, `brawlTac`, `gangYield`) |

## Sinh tồn zombie

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Nhiều loại zombie, zombie chúa | Có | Thường, chạy, to, chúa (`ZK`, `KING`) |
| Đợt tấn công, phòng thủ, rào | Có | `ZEV_WAVES`, `BARS`, sự kiện `HORDE` |
| Tiếng động thu hút | Có | `zombieHear` |
| Đồ tiếp tế | Có | `DROPS` |
| Ngày/đêm khác nhau | Có | `isNightClock`, căn cứ là chỗ trú |
| Chế tạo đồ | Chưa | |

## Chơi online

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Thấy nhau, bắn nhau, đua với nhau | Có | `5-net.js`, `joinOnlineRace` |
| Nói chuyện | Một phần | 5 câu nói nhanh (`EMOTES`) |
| Làm nhiệm vụ cùng nhau | Không làm được | `room` chỉ chia sẻ vị trí, không có máy chủ giữ nhiệm vụ chung |
| Bảng xếp hạng toàn cầu | Không làm được | Không có máy chủ riêng |
| Lưu tiến trình | Có | `save()`, 5 ô lưu, tiến độ truyện riêng |

## Đồ họa, âm thanh, hiệu năng

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Bóng đổ, HDR, bloom, phản chiếu đường ướt | Có | `shadowPass`, `POST`, `wetReflections` |
| Thời tiết, mùa, tuyết rơi | Có | 6 kiểu thời tiết, `SEASONS`, `NFX.snow` |
| Cháy nổ, khói, đèn xe | Có | `explodeFx`, `gatherSpots` |
| Người có khung xương, động tác thật | Có | `RIG`, `personRig` |
| Ngã mềm theo vật lý (ragdoll) | Chưa | Ngã theo động tác `Death01` |
| Âm thanh 3D, nhạc theo tình huống | Có | `spat`, `AU.score` |
| Mức đồ họa, FPS cao | Có | `GFX_LV`, `FPSM` |

## Giao diện và tiện ích

| Tính năng | Game mình | Ghi chú |
| --- | --- | --- |
| Bản đồ vệ tinh, phóng to, GPS | Có | `islandImg`, `MAPV`, `gpsUpdate` |
| Hướng dẫn, phụ đề lời thoại | Có | `G.tut`, `#subs` |
| Nút cảm ứng điện thoại | Có | Tách GA/PHANH/tấm lái |
| Nhiều bản lưu | Có | `SLOT_N` = 5 |
| Tay cầm chơi game | Chưa | Chưa dùng `getGamepads` |
| Đổi phím | Chưa | |
| Thành tích | Chưa | Đã có sẵn nhiều bộ đếm (`G.storyWins`, `POPS.n`, `G.bkWheelies`...) để làm |

## Việc nên làm tiếp (xếp theo mức đáng làm)

1. **Bắn súng đã tay hơn**: giật súng (tâm ngắm nảy lên), trúng đầu x2 sát thương, vết đạn trên tường, lựu đạn (ném như chai bia, nổ như `blastAt`). Đánh nhau là việc làm nhiều nhất trong game. Độ khó: **Dễ–Vừa**.
2. **Thành tích**: khoảng 25 huy hiệu (xong cốt truyện, kết thúc trọn vẹn, nổ pô 100 lần, bốc đầu, qua 5 đợt zombie, hạ zombie chúa...), có thông báo và màn hình xem. Các bộ đếm đã có sẵn. Độ khó: **Dễ**.
3. **Điện thoại đầy đủ**: một màn hình điện thoại (danh bạ người giao việc, gọi taxi đưa tới điểm ghim, gọi gara mang xe tới, tin nhắn cốt truyện). Đảo bây giờ rất to, đi lại nhanh hơn. Độ khó: **Vừa**.
4. **Cảnh dựng ngắn cho cốt truyện**: camera đặt sẵn ở mở đầu và kết mỗi hồi, viền đen điện ảnh, nhân vật quay về phía nhau khi nói. Truyện có cảm giác phim hơn. Độ khó: **Vừa**.
5. **Tay cầm chơi game**: lái, bắn, đổi vũ khí bằng tay cầm, rung khi đâm hoặc nổ pô. Độ khó: **Dễ–Vừa**.
6. **Nhà an toàn mua được ở mỗi miền**: lưu game, cất xe, hồi máu, đổi quần áo mất tiền. Hợp với bản đồ đảo to. Độ khó: **Vừa**.
7. **Lái thuyền / mô tô nước**: chạy quanh đảo, qua vịnh Hạ Long. Đảo có nhiều biển mà chưa dùng tới. Độ khó: **Khó**.
8. **Đổi phím**: màn hình cho anh đặt lại phím, lưu lại. Độ khó: **Dễ–Vừa**.

Những việc không làm được hoặc rất khó vì giới hạn của game:
- Làm nhiệm vụ online cùng nhau và bảng xếp hạng toàn cầu: `room` chỉ chia sẻ vị trí, không có máy chủ riêng.
- Gõ chat tự do: khó làm an toàn, vẫn dùng câu nói nhanh.
- Vào nhà có nội thất, phát lại (replay), ragdoll: làm được nhưng **Khó**, nặng máy điện thoại, nên để sau.
