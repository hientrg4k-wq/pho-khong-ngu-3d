# Phố Không Ngủ 3D

Game thế giới mở 3D góc nhìn thứ ba chạy trong trình duyệt: đi bộ, lái xe, băng đảng, cảnh sát, zombie, cốt truyện, chơi online. Toàn bộ là **HTML tự chứa**: engine WebGL2 tự viết, không thư viện, không CDN (chỉ có stylesheet Google Fonts là tải ngoài).

Người dùng là người mới học lập trình. Trả lời bằng tiếng Việt, ngắn gọn, dễ hiểu. Mọi chữ hiện trong game cũng viết bằng tiếng Việt.

**Làm nhanh, ít token (người dùng yêu cầu):** đọc đúng đoạn cần (grep/sed, không đọc cả file), gộp nhiều lệnh độc lập vào một lần gọi, sửa bằng script khi nhiều chỗ, sửa nhỏ thì **chỉ chạy các bài test liên quan** (khoảng 10–15 bài, có `smoke`), cả bộ chỉ khi sửa lớn (lái xe, đánh nhau, bản đồ) hoặc trước khi gộp vào `main`, không hỏi lại khi việc đã rõ, báo cáo ngắn.

**Sau mỗi phần làm xong (người dùng yêu cầu):** cuối câu trả lời đề xuất 2–3 việc nâng cấp tiếp theo, mỗi việc một dòng kèm độ khó (Dễ/Vừa/Khó). Ưu tiên việc nối tiếp phần vừa làm, rồi đến `SO-SANH.md`. Chỉ đề xuất, chờ anh chọn rồi mới làm.

## Ghi chú chi tiết: tra trước khi sửa, đừng đọc cả file

File này cố ý ngắn vì được đọc lại ở mọi bước. Chi tiết nằm ở `docs/ghi-chu/`:

- `cau-truc.md`: mỗi file trong `src/` một dòng (biến, hàm, luật riêng, điều người dùng đã yêu cầu, tên bài test). **Trước khi sửa file nào thì tra dòng của nó**: `grep "6n-bikers" docs/ghi-chu/cau-truc.md`. Có cả lệnh đầy đủ, `make-code-book.js`, xuất FBX.
- `quy-uoc.md`: luật theo chủ đề, mỗi chủ đề một dòng (ngắm bắn, camera, đồ họa, thời tiết, lái xe, AI lái xe, băng đảng, vũ khí, âm thanh, phím, điện thoại, đất liền, online, việc còn để ngỏ). Tra bằng từ khóa: `grep -i "ngắm bắn" docs/ghi-chu/quy-uoc.md`.

**Khi thêm hay đổi tính năng:** viết chi tiết vào hai file đó. Ở `CLAUDE.md` chỉ thêm tên file mới vào danh sách bên dưới (vài chữ), không viết dài.

## Lệnh

```bash
npm run build      # ghép src/ thành dist/ (index.html + data/*.js, và bản một file pho-khong-ngu-3d.html), kiểm tra cú pháp
npm install && npx playwright install chromium   # lần đầu, để chạy test
npm test           # build + cả bộ test
node test/x.js     # một bài (SEED=7 node test/x.js: bộ số khác)
node tools/make-code-book.js   # làm lại docs/*.html (sách code); in ra mục còn thiếu chú thích
node tools/pages.js --push     # cập nhật GitHub Pages
```

- Chỉ sửa trong `src/`, không sửa `dist/` bằng tay; build lại sau mỗi lần sửa. Các file dữ liệu (`*data.js`, `3g-tex*`, `3k-rig`, `3m-kit`, `3o*`, `3p-vnhouse`, `1a-*`) do `tools/make-*` sinh ra, không sửa tay.
- Test dừng vòng lặp thật rồi tự bước game bằng `update(dt, rdt)` và `updateCamera(dt)` (`test/lib.js`), đừng chờ theo thời gian thực. Đồ họa ghim ở THẤP, `Math.random` gieo theo `SEED`. `drive.js` đo tốc độ nên phải chạy một mình.
- File `src/` mới: thêm vào thứ tự ghép trong `build.js`, chú thích trong `tools/make-code-book.js`.

## Cấu trúc

Mọi file JS dùng chung **một phạm vi toàn cục** (`'use strict'`). Thứ tự ghép trong `build.js` quan trọng: code chạy lúc tải trang cần những gì file trước đã định nghĩa.

Biến hay dùng: `G` (trạng thái), `P` (người chơi), `vehicles`, `peds`, `cops`, `zombies`, `mates`, `soldiers`, `gangers`, `raiders`, `CAM`, `IN`, `R3` (renderer), `NET`.

- **Khung, nền tảng**: `head.html` CSS · `body.html` DOM, `BOOT`/`LAZY` · `1-core` tiện ích, sinh thành phố, vật lý, người đi đường · `2-game` giờ, AI lái xe, người chơi, nhiệm vụ, `update()` · `4-ui` âm thanh, điều khiển, HUD, vòng lặp, `boot()` · `5-net` online · `6g-saves` ô lưu · `6g2-chuyenluu` chuyển, gộp bản lưu · `6g3-luumay`, `sw` lưu trong máy · `6h-info` thông tin, mã ẩn
- **Bản đồ, địa hình**: `1a-gialam` độ cao · `1a-towns` thị trấn thật · `1b-land` đất liền Gia Lâm · `1c-east` khu đông · `1d-south` Miền Cảnh Đẹp · `1e-north` Miền Thiên Nhiên · `1f-merge` bản đồ một khối · `1g-belt` cung đường xuyên miền · `1g2-tutien` đảo tu tiên, đại lộ 10 làn · `1h-island` đảo, đường vành đai · `1i-elev` tầng đường, cầu, đèo · `1j-hill` đi trên núi · `1m-tocdo` tốc độ người thật, nhảy, hụt hơi
- **Khu phố mẫu** — `3y6-ben` giới hạn khu Bến 07, bãi xe và quầy cà phê.
- **Vẽ cảnh**: `3a-gl` engine, shader · `3a2-hieuung` nước, tia nắng · `3a3-troi` bầu trời · `3a4-trangdata` · `3b-scene` thành phố · `3c-dyn` xe, người, hạt · `3d-view` camera, `render()` · `3e-maps` bản đồ · `3f-land`, `3i-south`, `3j-north`, `3q-merge`, `3r-island`, `3s-elev` mesh từng miền · `3v-streets` phố · `3x-plants` cây cỏ · `3y-props` đồ ngoài phố · `3y5-baixe` bãi xe, tranh tường · `3g-texdata`, `3g-texhd` ảnh bề mặt · `3z6-tutien` cảnh, áo tu tiên · `3z4-chieudata`, `3z5-chieu` hiệu ứng Eteru VFX
- **Nhà, nội thất**: `3n-kitmesh` nhà theo bản sao · `3m-kit`, `3p-vnhouse` mẫu nhà · `3p2-nhamoi` 8 kiểu nhà · `3y3-noithat` bút vẽ nội thất · `3y4-tranhnha` tranh · `3u5-guongnha` gương phòng · `3u4-camnha` camera trong nhà · `6zzz4-dodac`, `6zzz5-noithatnha` đồ đạc
- **Người**: `3l-body`, `3k-rig` khung xương · `3w-people`, `3o-people`, `3o2-matdata`, `3o3-aohd` người quét · `3w2-gait` dáng đi · `3w3-kieudi` kiểu đi riêng · `3w2-phukien` phụ kiện · `3w3-zombie`, `3o4-zomdata` zombie · `3y-toc9x` tóc Trẻ Trâu · `6zzr-maunguoi` máu trên người · `6zzu-quanao` quần áo
- **Xe**: `3h-vehicles2`, `3h2-xemoi` mẫu xe · `3z-xedata`, `3z2-xethat` xe thật · `3u-cockpit` buồng lái · `3u2-guong` gương xe · `3u3-mat` góc nhìn thứ nhất · `6d-cars` gara, đua · `6m-doors` cửa, ghế phụ · `6zzg-lenxe` lên xuống xe · `6t-lamps` đèn · `6zzh-tiengpo` tiếng máy · `6zz-thuyen` thuyền · `6zzj-tauhoa` tàu hỏa · `6zzn-bautroi` khinh khí cầu, dù lượn, cáp treo
- **Đánh nhau**: `6-combat` vũ khí, ngắm, bắn · `6b-allies` đồng đội, lính · `6zzq-dasung` cảm giác súng · `6zzo-vukhi`, `6zzo2-dangvukhi` vũ khí thêm · `6zzs-vothuat` tay không · `6zi-fightphys` vật lý đòn đánh · `6p-cover` núp · `6s-fire` cháy nổ · `6zzv-leotreo` leo trèo · `6za-carshot` bắn người trong xe
- **Công an, quân đội**: `6o-wanted` sao truy nã · `6zb-csgt` CSGT · `6zv-quandoi` thao trường · `6zx-nhapngu` nhập ngũ · `6zz8-duyetbinh` duyệt binh
- **Băng đảng**: `6c-gangs` · `6f-hq` trụ sở · `6j-turf` địa bàn · `6i-brawl` đại chiến · `6k-ride` đoàn xe đàn em · `6n-bikers` Trẻ Trâu · `6u-phone` gọi băng · `6v-bossjobs` việc đại ca · `6w-ranks` cấp bậc · `6x-biz` cơ sở làm ăn · `6z-capture` chiếm bãi · `6zf-gangworld` băng tự sống · `6zg-owngang` băng riêng · `6zzf-cancu`, `6zzi-trongcancu` căn cứ · `6zzf2-bangviet` nét riêng từng băng · `6zzb-tongchien` tổng chiến
- **Zombie, sự kiện**: `6e-zombies` ban đêm · `6zzt-zombiedem` · `6l-horde` Núi Xác Sống · `6zzc-daidich` đại dịch · `6zz7-sukien` sự kiện phố · `6zz9-cuutro` cứu trợ lũ · `6zza-duadem` đua đêm · `6zzk-lehoi` lễ hội, khung trò chơi `MGM` · `6zzz6-thienvan` thiên văn · `6zzz7-thanthu`, `3z3-thanthudata` thần thú · `6zzz8-phivu` cướp tiệm vàng · `6zzp-chuyenma` chuyện ma · `6zzz9-tutien` pháp thuật, ba tông môn, hiệu ứng trong phố · `6zzza-giaothoa` hai cõi đánh nhau, buôn bán
- **Cốt truyện, tiến trình**: `6y-story` Hồi 1 · `6zd-story2` Hồi 2–3 · `6zh-story3` Hồi 4 · `6zz3-story5` Hồi 5, phim · `6zzx-modau` mở màn · `6zzy-hanhtrinh` hành trình, `ECO` mọi hệ số giá · `6zzz-kethu` kẻ thù nhớ mặt · `6zr-tiendo` thanh tiến độ · `6zs-capdo` cấp độ · `6zt-hangngay` việc hằng ngày
- **Việc làm, cửa hàng, nhà ở**: `6q-shops` tiệm súng, salon · `6zm-places`, `6zm2-tiem` cửa hàng vào được · `6zl-homes` nhà mở cửa · `6zw-bietthu`, `6zy-noithat` biệt thự · `6zzz2-phongtro` phòng trọ · `6zc-regjobs` người giao việc · `6zq-vieclam` việc làm thêm · `6zzz1-bienco` biến cố · `6zzw-chedo` chế đồ · `6zz2-dienthoai` điện thoại · `6zz2b-bangtin` bảng tin
- **Đời sống**: `6zj-citylife` quán, chợ · `6zk-hangout` vào quán · `6zze-phochoi` phố ăn chơi · `6zzz3-xomlang` hàng xóm · `6zn-phoviet`, `6zo-nguoiviet`, `6zp-tet` phố Việt, người Việt, Tết · `3y7-nhaviet` nhà phố, biển hiệu · `6zo2-viahe` quán vỉa hè · `6zo3-bansac` nét riêng bảy khu · `6r-seasons` mùa · `6zz5-phohon` lá, thú cưng · `6zz6-sontuong` sơn tường · `6zu-khumoi` khu mới · `6zz4-chuthich` chú thích bản đồ · `6zzd-rung` rừng · `6zzl-hangdong` hang · `6zzm-chonoi` chợ nổi · `6ze-voice`, `3t-voicedata` giọng nói

## Luật phải nhớ

- **Tọa độ**: bản đồ `(x, y)`, trong 3D là `(x, z)`, `+Y` hướng lên. Hướng `a` = `(cos a, sin a)`. Model: `+X` phía trước, `+Z` bên phải. 10 đơn vị = 1 m.
- Phần mô phỏng (`1-core`, `2-game`, `6-*`, `5-net`) không phụ thuộc renderer; renderer chỉ đọc trạng thái để vẽ.
- **Không làm xáo trộn thành phố cũ**: nó sinh bằng `srand` theo đúng thứ tự. Thứ mới phải dùng `withRng(seed, fn)`, `mulberry32` hoặc `hash3` riêng; `test/world.js` có "dấu vân tay".
- Không thêm thư viện hay CDN. `index.html` dưới 16 MB, tổng dưới 64 MB. Không tên hãng, logo thật; tài nguyên ngoài phải có giấy phép và ghi công trong THÔNG TIN.
- **Ngắm bắn (người dùng chốt)**: không tự ngắm, đạn đi vào chỗ chuột chỉ. **Dẫn đường (người dùng chốt)**: chỉ thẳng tới điểm cuối, không bắt đi qua cột mốc.
- **Phím (người dùng chốt)**: mỗi việc một phím, tra `quy-uoc.md` trước khi thêm. Đổi phím, nút, vũ khí, cách lái thì sửa `HUONG-DAN.md` và `fillKeys()` trong `4-ui.js`.
- `WORDER` gửi qua mạng theo chỉ số: vũ khí mới luôn thêm vào **cuối**.
- Thêm nhiệm vụ truyện hay `stage` thì thêm vào `MP_STEPS` (`6zr-tiendo`); biểu tượng bản đồ mới thì thêm vào `LEG.rows`; sự kiện mới thì thêm một ô vào màn hình SỰ KIỆN; giá tiền chỉnh ở `ECO`.
- Tên, lời nói trên phố chỉ vẽ qua `tagPill()`. Menu mở thì HUD ẩn. Thêm nút hay ô chữ thì chạy `test/chumenu.js` và `test/manthap.js`.
- Câu thoại mới có tiếng nói: xem dòng `3t-voicedata` trong `cau-truc.md`; câu `storySay` phải là một chuỗi liền.
- Nội dung quán bar, phố đèn đỏ: không có gì nhạy cảm, nhân vật là người lớn.

## Lệnh "so sánh"

Khi người dùng gõ **"so sánh"** (hoặc `/so-sanh`), làm theo `.claude/skills/so-sanh/SKILL.md`. Chỉ báo cáo vào `SO-SANH.md`, không tự sửa code.

## Cập nhật link chơi

Người dùng muốn Claude **tự cập nhật cả hai link** sau mỗi thay đổi, khi test đã qua và đã commit:

1. **claude.ai**: `publish_files` của claude-artifacts với `dist/index.html` (`as: index.html`) và các file `dist/data/` (`as: data/<tên>`). Gọi `list_files` trước; tên dữ liệu cũ không dùng nữa thì đưa vào `remove`; `base_version` và `shared_live` lấy từ `get_artifact`; quyền `room` tự giữ nguyên. Link đang dùng: https://claude.ai/artifact/ECm8HnsotLECbLrVDPA98d (slug `6aeb2d6e-7a02-41c8-8ece-f2d3643735a2`). Slug cũ `30f6712c…` thuộc tài khoản khác, không dùng.
2. **GitHub Pages** (chơi toàn màn hình trên iPhone, không có online): https://hientrg4k-wq.github.io/pho-khong-ngu-3d/ , chạy `node tools/pages.js --push`.
