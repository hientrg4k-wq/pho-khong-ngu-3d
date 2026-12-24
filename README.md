# Phố Không Ngủ 3D

Game thế giới mở 3D trong trình duyệt: lái xe, chạy xe ôm, đua đêm, đấu súng với cảnh sát, Đêm Zombie và chơi online cùng bạn bè.

- Chơi online (bản đang đăng): https://claude.ai/artifact/73g9HHBV8Bf5DPRyJpaH3J
- Chơi ở máy: mở `dist/index.html` bằng Chrome, Edge, Firefox hoặc Safari bản mới (cần WebGL2). Ở máy thì chỉ chơi một người; online chỉ chạy trên link claude.ai.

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
| Đi / lái | W A S D | Cần gạt bên trái |
| Nhìn xung quanh | Bấm vào màn hình rồi rê chuột, hoặc giữ chuột trái và kéo | Vuốt nửa phải màn hình |
| Bắn | Chuột trái hoặc Space (bắn theo hướng nhân vật) | Nút BẮN (tự ngắm mục tiêu gần) |
| Ngắm sát vai | Giữ chuột phải, rê chuột để xoay nhân vật | Giữ BẮN và vuốt |
| Lên/xuống xe | E | Nút XE |
| Đổi súng | Q hoặc cuộn chuột | Nút ĐỔI |
| Bản đồ | M | Chạm vào bản đồ nhỏ |
| Đổi góc nhìn | V | Nút camera |
| Chạy nhanh · tạm dừng | Shift · P | |
