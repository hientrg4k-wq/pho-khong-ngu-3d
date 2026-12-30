# Phố Không Ngủ 3D

Game thế giới mở 3D trong trình duyệt: lái xe, chạy xe ôm, đua đêm, đấu súng với cảnh sát, Đêm Zombie và chơi online cùng bạn bè.

**[Chơi ngay trên GitHub Pages](https://hientrg4k-wq.github.io/pho-khong-ngu-3d/)** · [Thử Bến 07](https://hientrg4k-wq.github.io/pho-khong-ngu-3d/?ben=1) · [Hướng dẫn chơi](HUONG-DAN.md)

Chơi một người trên GitHub Pages hoặc mở `dist/index.html` bằng trình duyệt hỗ trợ WebGL2. Để chơi cùng bạn bè, mở [bản Claude có phòng chơi chung](https://claude.ai/artifact/73g9HHBV8Bf5DPRyJpaH3J).

## Thử các đòn mới

Khi tay không, giữ chuột trái để đấm liên hoàn. Giữ chuột phải rồi bấm chuột trái để **đấm móc lên**. Chạy thẳng về phía đối thủ bằng **Shift trái + W** rồi bấm đánh khi áp sát để **lên gối**. Trên điện thoại, giữ **ĐỠ** rồi chạm **ĐẤM** bằng ngón khác, hoặc đẩy hết cần về phía đối thủ rồi chạm **ĐẤM**.

Giữ **Tab** hoặc **ĐỔI** để chọn vũ khí đã có. Thử rút súng ngắn, ngắm bằng hai tay, bắn và nạp lại bằng **Y** hoặc **NẠP**. Với shotgun, có thể ngắt lúc nạp để bắn ngay khi đã có đạn.

## Đồ họa trên laptop

Mở **Ⅱ → ĐỒ HỌA** và chọn **CAO** để xem quần áo ở gần, bóng đổ và phản chiếu khi trời mưa. Nếu máy bị giật, chọn **TỰ ĐỘNG**. Khi tốc độ khung hình giảm, game giảm khử răng cưa trước để giữ chi tiết khuôn mặt, biển hiệu và mặt đường.

Từ mức **VỪA**, mặt đường nhựa có vết vá và vết nứt. Trên đường phố trung tâm và khu Đông, vệt bánh xe chạy dọc từng làn và mờ đi ở giao lộ. Khi trời sáng, dãy nhà ở xa nhạt màu dần. Lớp sơn và kính xe phản sáng theo góc nhìn. Đèn và nan mâm cận cảnh của mẫu xe ở Bến 07 cũng hiện khi lái cùng mẫu xe trong bản chính.

## Chơi trên iPhone 17 Pro Max

Mở liên kết GitHub Pages trong Safari, xoay ngang máy và chạm **CHƠI NGAY**. Để có thêm chỗ cho các nút lái xe, chọn **Chia sẻ → Thêm vào Màn hình chính** rồi mở game từ biểu tượng mới.

- **Tự lưu** — Bản chính lưu tiến trình trên thiết bị mỗi 8 giây khi đang chơi, khi tạm dừng và khi trình duyệt báo chuyển ứng dụng hoặc rời trang. Nếu game đóng bất ngờ, mở lại bằng đúng trình duyệt hoặc biểu tượng đã dùng, rồi chọn **CHƠI TIẾP**. Nhân vật trở lại trên bộ ở vị trí an toàn đã lưu. Game giữ tiền, kinh nghiệm, đồ đã mua và nhiệm vụ đã hoàn thành. Nhiệm vụ dở dang, xe đang lái và vòng Đêm Zombie không được phục dựng.
- **Giữ bản lưu** — Các ô lưu thủ công vẫn riêng biệt. Bản thử Bến 07 không ghi vào tiến trình chính. Nếu iOS đóng game ngay, anh có thể mất phần chơi sau lần lưu gần nhất. Xóa dữ liệu trang hoặc dùng chế độ riêng tư có thể làm mất bản lưu.
- **Chơi lâu** — Chạm **Ⅱ**, chọn **ĐỒ HỌA → TỰ ĐỘNG** và **KHUNG HÌNH → CÂN BẰNG**. Game bắt đầu ở mức **VỪA** trên iPhone 17 Pro Max và điều chỉnh độ nét theo tốc độ khung hình.
- **Ngắm phố** — Thử **CAO** hoặc **ULTRA**. Đi sát cửa hàng để nhìn quầy hàng và đèn treo, rồi lái xe dưới mưa để thấy ánh đèn hậu trên mặt đường. Nếu máy nóng hoặc giật, chuyển về **TỰ ĐỘNG** hoặc **THẤP**.

## Làm tiếp với Claude Code

1. Giải nén thư mục này ra máy.
2. Mở bằng Claude Code:
   - Ứng dụng Claude trên máy tính: vào tab **Code**, chọn thư mục `pho-khong-ngu-3d`.
   - Hoặc trong terminal: `cd` vào thư mục `pho-khong-ngu-3d` rồi gõ `claude`.
3. Claude Code tự đọc `CLAUDE.md` (cấu trúc code, cách build, cách test, các luật chính; chi tiết ở `docs/ghi-chu/`), nên bạn chỉ cần nói muốn sửa gì, ví dụ: "thêm một loại xe mới", "cho zombie chạy nhanh hơn".

## Lệnh

| Lệnh | Tác dụng |
| --- | --- |
| `npm run build` | Ghép `src/` thành `dist/index.html` + `dist/data/` (chơi ở máy, đăng lên link claude.ai) và `dist/pho-khong-ngu-3d.html` (cả game trong một file) |
| `npm install` rồi `npx playwright install chromium` | Cài công cụ test (chỉ cần một lần) |
| `npm test` | Build rồi chạy test tự động: chơi thử cả chế độ thường lẫn Đêm Zombie, kiểm tra ngắm bắn |

Code nằm trong `src/`. Sửa xong thì chạy `npm run build` rồi mở lại `dist/index.html`.

## Điều khiển

| | Máy tính | Điện thoại |
| --- | --- | --- |
| Đi bộ | W A S D hoặc phím mũi tên | Kéo cần bên trái |
| Chạy nhanh | Giữ Shift trái khi di chuyển | Kéo cần hết cỡ |
| Lái xe | W A S D hoặc phím mũi tên | TRÁI / PHẢI và GA / PHANH |
| Nhìn xung quanh | Rê chuột khi đã khóa chuột hoặc giữ chuột trái và kéo | Vuốt vùng trống bên phải |
| Tấn công | Chuột trái hoặc Num 0 | BẮN / ĐẤM / CHÉM |
| Ngắm súng khi đi bộ | Giữ chuột phải hoặc Num Del | Vuốt để đặt tâm ngắm giữa màn hình lên mục tiêu |
| Đổi vũ khí · nạp đạn | Tab hoặc cuộn chuột · Y | ĐỔI · NẠP |
| Lên hoặc xuống xe | F | XE |
| Nhảy · phanh tay khi lái xe | Space | NHẢY · DRIFT |
| Bản đồ | M | Chạm bản đồ nhỏ |
| Đổi góc nhìn | V | Nút máy ảnh |
| Tạm dừng | Esc | Nút Ⅱ |

## Khu phố mẫu Bến 07

**[Vào Bến 07](https://hientrg4k-wq.github.io/pho-khong-ngu-3d/?ben=1)** để chơi thử. Chế độ này tách riêng tiến trình, không ghi đè bản lưu. Về màn hình chính để đổi cảnh.

- **Lái xe ven kênh** đưa bạn vào ghế lái lúc 15 giờ 40. Đợi vài giây để xem hai bên thân xe, kéo chuột hoặc vuốt màn hình để tự chọn góc nhìn. Nhấn **W** hoặc giữ **GA** để chạy. Nhấn **V** hoặc chạm biểu tượng máy ảnh để đổi góc nhìn.
- **Dạo phố lúc chiều** đưa bạn đến trước quầy. Đứng sát mặt trước, nhấn **G** hoặc chạm **ĐỘI** để mua cà phê đen hay cà phê sữa đá. Lại gần xe, nhấn **F** hoặc chạm **XE** để lái.
- **Đêm mưa** đưa bạn về cùng vị trí lúc 19 giờ 35 để xem đèn trên kính và mặt đường ướt.
- **Đánh ở bãi xe** bắt đầu ngay trận gặp ba người đòi nợ. Giữ **Tab** hoặc **ĐỔI** để chọn súng ngắn hay shotgun. Sau trận đánh, lên xe để chạy thoát.

Trong [game chính](https://hientrg4k-wq.github.io/pho-khong-ngu-3d/), giờ và thời tiết thay đổi theo game, các ô lưu hoạt động bình thường.

Từ bãi xe mở đầu, nhìn về phía chòi vé và tìm biển xanh **CÀ PHÊ BẾN 07**. Dãy cửa hàng nằm dọc bờ kênh phía tây. Mái hiên, tủ bánh, bàn đứng và hàng cây trong bãi được dựng ngay trong game.

Ở góc nhìn thứ ba trong khu mẫu, thử đi chậm, chạy nước rút rồi đấm, đá và ngắm súng. Vai và hông chuyển theo nhịp chân. Khi ngắm, nhân vật hạ trọng tâm và đưa một chân lên trước.

Chọn mức đồ họa **Vừa** hoặc **Cao** để xem ánh sáng hắt lên mặt tiền, phản chiếu biển hiệu và ánh chiều tà. Bóng sát chân và gợn mưa được giảm trên điện thoại.

Quán cà phê có khách từ 5 giờ 30 đến trước 23 giờ. Xem khách gọi món, trả tiền, nhận ly rồi ra bàn. Bảo vệ trực cả ngày. Dọc bờ kênh có người ăn sáng, quán cơm và thợ ở gara. Người gần va chạm mạnh hoặc trận đánh sẽ tìm chỗ tránh, chờ yên rồi quay lại.
