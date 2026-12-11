# Mô hình 3D (FBX) theo ảnh anh gửi

Mỗi file là một mô hình, dựng lại theo ảnh trong `bo_asset_game_da_tach.zip`, đúng kích thước xe thật.

- Định dạng: FBX nhị phân 7.4 (mở được bằng Blender, Unity, Unreal, three.js).
- Đơn vị: **cm**, trục **Y hướng lên**, đầu xe hướng **+Z**. Bánh xe chạm đất ở Y = 0.
- Màu: mỗi màu là một vật liệu (`son` = sơn thân, `kinh` = kính, `den_truoc`, `den_sau` = đèn, `chi_tiet_xx` = chi tiết khác). File cũng có màu đỉnh (vertex color).
- Ô tô: thân xe và 4 bánh là 4 vật thể riêng, tâm bánh nằm ở trục để quay và đánh lái được.
- Không có tên hãng hay logo.

Tạo lại các file (sau khi sửa model trong game): `node tools/export-fbx.js`.
