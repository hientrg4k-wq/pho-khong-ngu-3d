# Mô hình 3D (FBX) theo ảnh anh gửi

Mỗi file là một mô hình, dựng lại theo ảnh trong `bo_asset_game_da_tach.zip`, đúng kích thước xe thật và đúng cỡ người trong game.

- Định dạng: FBX nhị phân 7.4 (mở được bằng Blender, Unity, Unreal, three.js).
- Đơn vị: **cm**, trục **Y hướng lên**, đầu xe và mặt người hướng **+Z**. Bánh xe và đế giày chạm đất ở Y = 0.
- Màu: mỗi màu là một vật liệu (`son` = sơn thân, `kinh` = kính, `den_truoc`, `den_sau` = đèn, `chi_tiet_xx` = chi tiết khác). File cũng có màu đỉnh (vertex color).
- Ô tô: thân xe và 4 bánh là 4 vật thể riêng, tâm bánh nằm ở trục để quay và đánh lái được.
- Nhân vật (`nhan_vat_*.fbx`, 8 bộ đồ): người đứng thẳng, một khối lưới, nam cao khoảng 1,90 m, nữ 1,78–1,83 m (tính cả gót giày). Vật liệu theo phần: `da` (da), `ao`, `ao_khoac`, `quan`, `toc`, `giay`, `tat`, `chi_tiet_xx` (mắt, môi, đế giày, kính râm). Chưa có khung xương (rig) nên muốn cử động thì phải gắn xương trong Blender.
- Không có tên hãng, chữ in hay logo.

Tạo lại các file (sau khi sửa model trong game): `node tools/export-fbx.js`.
