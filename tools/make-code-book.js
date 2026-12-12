// Sổ tay code: gom toàn bộ code game (src/) vào một file HTML để đọc, có chú thích tiếng Việt cho từng file và từng mục.
// Chạy: node tools/make-code-book.js   →   docs/toan-bo-code.html
// Mục = một đoạn code mở đầu bằng dòng chú thích kiểu  /* ---------- tên mục ---------- */  (hoặc /* ===== ... */ ở đầu file).
// Khi thêm file hay mục mới, thêm chú thích vào FILE_VN / SEC_VN bên dưới rồi chạy lại.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'docs', 'toan-bo-code.html');

// thứ tự ghép file (giống build.js), head/body đứng đầu
const buildSrc = fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8');
const ORDER = JSON.parse(buildSrc.match(/const ORDER = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const FILES = ['head.html', 'body.html', ...ORDER];
// file dữ liệu tự sinh: chỉ hiện vài trăm ký tự đầu mỗi dòng
const DATA = new Set(['1a-gialam.js', '1a-towns.js', '3g-texdata.js']);

/* ---------- chú thích tiếng Việt cho từng file ---------- */
const FILE_VN = {
  'head.html': ['Phần đầu trang', 'Tiêu đề trang, font chữ và toàn bộ CSS: kiểu chữ HUD, menu, các màn hình (gara, cửa hàng, lưu game...), nút cảm ứng trên điện thoại và cách chúng ẩn/hiện theo lúc đi bộ hay lái xe.'],
  'body.html': ['Khung trang (DOM)', 'Các phần tử HTML của game: canvas 3D #game, lớp vẽ 2D #ovl phía trên, HUD (tiền, sao truy nã, đồng hồ, bản đồ nhỏ), màn hình chính, menu tạm dừng, gara, cửa hàng, ô lưu game, thông tin game, và các nút bấm cảm ứng.'],
  '1-core.js': ['Lõi thế giới', 'Hàm tiện ích chung, sinh thành phố (đường, khu, nhà) bằng số ngẫu nhiên cố định, lưới va chạm, đồ thị đường cho xe và GPS, tạo xe và vật lý lái xe, hỏng xe từng phần, lật xe, người đi đường và cảm xúc của họ, hạt hiệu ứng (khói, lửa, máu), vết trên đất.'],
  '1a-gialam.js': ['Dữ liệu độ cao Gia Lâm', 'Bảng độ cao thật của Gia Lâm (sông Đuống, bãi, đê), nén thành chuỗi base64. Tự sinh bằng tools/make-gialam.py, không sửa tay.'],
  '1a-towns.js': ['Dữ liệu thị trấn thật', 'Đường và nhà của Trâu Quỳ, Bát Tràng lấy từ OpenStreetMap (© OpenStreetMap contributors). Tự sinh bằng tools/make-towns.py, không sửa tay.'],
  '1b-land.js': ['Đất liền phía tây (Gia Lâm)', 'Đường đất liền, đại lộ Đông Tây, thị trấn thật, ổ zombie, căn cứ quân đội, trụ sở công an, bãi tranh chấp, bãi xe Trẻ Trâu, địa hình, làng, ruộng, cây, va chạm núi/sông, nối đường đất liền vào đồ thị để xe AI chạy được.'],
  '1c-east.js': ['Khu đô thị mới phía đông', 'Lưới đường riêng, tòa tháp kính, siêu thị, cảng container, 2 cầu. Sinh sau thành phố cũ bằng bộ số ngẫu nhiên riêng để thành phố cũ không đổi.'],
  '2-game.js': ['Luật chơi chính', 'Đồng hồ ngày đêm, AI lái xe (bám xe trước, nhường đường, ngã tư, vượt, tay lái lụa, tìm đường khi kẹt), người chơi đi bộ và lái xe, truy nã, sinh xe/người, nhiệm vụ, tương tác, lưu game, thời tiết, và hàm update() chạy mỗi khung hình.'],
  '3a-gl.js': ['Engine WebGL2', 'Bộ máy vẽ 3D tự viết: toán ma trận, dựng hình học, shader (ánh sáng, bóng đổ, đường ướt, đèn rọi), vẽ hàng loạt (instancing), hậu kỳ (bloom, chỉnh màu), ảnh bề mặt thật.'],
  '3g-texdata.js': ['Dữ liệu ảnh bề mặt', '9 ảnh texture CC0 của Poly Haven (nhựa đường, gạch, cỏ...) nhúng dạng WebP. Tự sinh bằng tools/make-textures.py, không sửa tay.'],
  '3b-scene.js': ['Cảnh tĩnh', 'Texture mặt tiền nhà, atlas hình nhỏ (khói, lửa, vòng...), biển hiệu, dựng toàn bộ nhà cửa đường xá thành từng khối (chunk) để chỉ vẽ phần nhìn thấy, cây cối.'],
  '3f-land.js': ['Mesh đất liền', 'Dựng hình 3D cho đất liền: địa hình, sông, đê, ruộng, đường, cầu, nhà làng, căn cứ quân đội, trụ sở công an, nhà phố thị trấn thật, bãi tranh chấp, ổ zombie.'],
  '3c-dyn.js': ['Model động', 'Dựng xe (thân cong, kính, đèn, bánh), xe hỏng, cửa xe, người (thân, tay chân, mặt, quần áo, cảm xúc), vật phẩm; mỗi khung hình gom xe, người, hạt hiệu ứng, đánh dấu để vẽ.'],
  '3h-vehicles2.js': ['Xe theo ảnh anh gửi', '4 ô tô (GT đen, siêu xe đỏ, siêu xe tím, sedan trắng độ) và 5 xe máy dựng đúng kích thước thật, không logo; chỗ ngồi người lái/người sau.'],
  '3d-view.js': ['Camera và khung hình', 'Camera (gần, xa, trên cao, thứ nhất), ánh sáng theo giờ, bóng mặt trời, mưa, phản chiếu đường ướt, đèn động, hậu kỳ, hàm render() vẽ một khung hình, lớp 2D (nhãn, tâm ngắm), khởi động renderer.'],
  '3e-maps.js': ['Bản đồ', 'Bản đồ nhỏ xoay theo hướng nhìn và bản đồ lớn phóng to/kéo được (đường, nhà, địa bàn băng, cửa hàng, vòng truy nã...).'],
  '5-net.js': ['Chơi online', 'Chơi cùng bạn qua phòng của Claude artifact: thấy nhau, bắn nhau, đua xe online.'],
  '6-combat.js': ['Chiến đấu', 'Vũ khí (súng, đao kiếm, chai bia), nhặt đồ, ngắm theo chuột, bắn, ném chai, đi bộ tìm đường cho NPC, cảnh sát đi bộ, zombie, Đêm Zombie.'],
  '6b-allies.js': ['Đồng đội và lính', 'Kho vũ khí, rủ đồng đội, "bộ não" quyết định việc làm (đánh, theo, hồi máu, lấy súng), núp và né đạn, ngồi xe cùng người chơi, lính căn cứ quân đội.'],
  '6c-gangs.js': ['Băng đảng', 'Ba băng (Hắc Long, Rắn Lục, Hổ Vàng): sinh nhóm, ai đánh ai, bị trúng đạn/chém, cảnh sát đột kích, xe tuần của băng, vẽ.'],
  '6d-cars.js': ['Gara và đua xe', 'Gara sơn, mâm, độ máy, cất xe; đường đua đêm, kỷ lục, xe bóng mờ lần chạy tốt nhất.'],
  '6e-zombies.js': ['Zombie ban đêm', 'Zombie xuất hiện 19:00–5:00, nghe tiếng súng; thùng tiếp tế thả dù và rào chắn của Đêm Zombie.'],
  '6f-hq.js': ['Trụ sở băng', 'Trụ sở trên bản đồ, gia nhập/rời băng, thuê đàn em, bạn/thù, người canh trụ sở, lưu.'],
  '6g-saves.js': ['Ô lưu game', '5 ô lưu riêng như GTA: lưu và tải game.'],
  '6h-info.js': ['Thông tin game và mã bí mật', 'Màn hình THÔNG TIN GAME (bối cảnh, nhân vật, cách chơi) và các chế độ ẩn gõ mã.'],
  '6i-brawl.js': ['Đại chiến băng đảng', 'Sự kiện 3 băng đánh nhau ở bãi tranh chấp: lái xe tới, chiến thuật (giữ hỏa lực, đánh sườn, xung kích, rút lui), tiếp viện, quân đội và công an dẹp loạn, ai giữ góc nào.'],
  '6j-turf.js': ['Địa bàn băng', 'Đại ca ở trụ sở, viện binh bằng xe, bắn từ xe, khu địa bàn (chiếm khu, tiền bảo kê, bị chiếm lại).'],
  '6k-ride.js': ['Đánh từ xe, xe đàn em', 'Người chơi bắn/chém từ xe, ra lệnh cho xe đàn em (bám theo, đi trước, tấn công), đàn em có xe riêng chạy theo.'],
  '6l-horde.js': ['Núi Xác Sống', 'Ổ zombie, zombie chúa, sự kiện zombie tấn công thành phố, nhiệm vụ đặt thuốc nổ phá hang, tổ lính trạm gác đi cùng.'],
  '6m-doors.js': ['Cửa xe, lên xuống xe', 'Cửa ô tô mở/đóng, người xuống xe lần lượt (van 16 chỗ cửa lùa), người chơi bước vào/ra, ngồi ghế phụ cho đàn em lái.'],
  '6n-bikers.js': ['Băng Trẻ Trâu', 'Băng xe máy: tốp xe chạy theo vết, quấy rối, ném chai, bãi xe ở Gia Lâm, đánh nhau với băng khác, gia nhập Trẻ Trâu, khiêu khích quanh đại chiến, bốc đầu, lạng lách.'],
  '6o-wanted.js': ['Sao truy nã kiểu GTA', 'Độ nóng theo tội, sao, người dân báo công an, vòng tìm kiếm, cắt đuôi, chốt chặn đường từ 4 sao.'],
  '6p-cover.js': ['Núp', 'Người chơi núp sau tường hoặc xe, trượt dọc, ló ra bắn, giảm sát thương khi núp.'],
  '6q-shops.js': ['Cửa hàng', 'Tiệm súng và salon xe: danh sách hàng, mua súng/đạn/giáp, mua xe giao ngay tại cửa, vẽ biển và biểu tượng bản đồ.'],
  '6r-seasons.js': ['Mùa và lịch sinh hoạt', 'Bốn mùa (thời tiết, nhiệt độ, quần áo, nồm ẩm, gió mùa) và nhịp phố trong ngày (giờ cao điểm, đêm vắng).'],
  '6s-fire.js': ['Khói lửa cháy nổ', 'Vụ nổ (chớp sáng, quả cầu lửa, khói theo gió, tàn lửa, mảnh vỡ cháy), xe cháy trước khi nổ, xác xe cháy tiếp rồi âm ỉ, ánh lửa chập chờn.'],
  '6t-lamps.js': ['Đèn xe', 'Đèn pha chiếu sáng mặt đường và tường ban đêm (xe mình và xe NPC gần), chùm sáng trong sương mưa, đèn phanh, đèn lùi.'],
  '4-ui.js': ['Giao diện, âm thanh, vòng lặp', 'Âm thanh (tiếng máy, súng, nổ, nhạc, tiếng phố), HUD, điều khiển bàn phím/chuột/cảm ứng, toàn màn hình, các màn hình menu, màn SỰ KIỆN, vòng lặp chính và khởi động game.'],
};

/* ---------- chú thích tiếng Việt cho từng mục: [file, một đoạn chữ trong dòng tiêu đề mục, chú thích] ---------- */
const SEC_VN = [
  ['1-core.js', 'world layout', 'Bố cục thế giới: kích thước ô phố, đường, vỉa hè, ranh giới thành phố, đất liền, eo nước và cầu.'],
  ['1-core.js', 'static collision grid', 'Lưới va chạm: nhà, tường, cột đèn, cây được chia vào ô lưới để kiểm tra va chạm nhanh.'],
  ['1-core.js', 'content generation', 'Sinh nội dung thành phố: từng khu (nhà, công viên, cây xăng, sân vận động...), nhà cửa, biển hiệu, đèn đường.'],
  ['1-core.js', 'graph helpers', 'Đồ thị đường: tìm nút gần nhất, tìm đường A* cho GPS và xe AI.'],
  ['1-core.js', '------- vehicles', 'Xe: tạo xe, thông số từng loại, vật lý chung cho mọi xe, va chạm xe với tường và với nhau.'],
  ['1-core.js', "handling of the player's car", 'Cảm giác lái xe của người chơi: bám đường, drift, hỗ trợ lái, trọng tâm, nhón bánh.'],
  ['1-core.js', 'damage by part', 'Hỏng xe từng phần (trước, sau, trái, phải), xe cháy rồi nổ, vụ nổ đẩy xe và người.'],
  ['1-core.js', 'rolling over', 'Lật xe: xe lộn vòng hoặc nằm ngửa rồi bốc cháy.'],
  ['1-core.js', 'pedestrians', 'Người đi đường: đi trên vỉa hè, qua đường, né xe, bị xe tông ngã.'],
  ['1-core.js', 'moods', 'Cảm xúc người đi đường: tính cách, sợ, giận, vui, buồn, gọi điện, nói chuyện, phản ứng với súng và tai nạn.'],
  ['1-core.js', 'particles', 'Hạt hiệu ứng (khói, lửa, tia lửa, máu), vết bánh xe, chữ bay, vết máu và vết cháy trên đất.'],
  ['1b-land.js', 'roads (axis', 'Đường đất liền (thẳng theo trục), đại lộ Đông Tây xuyên bản đồ.'],
  ['1b-land.js', 'TRÂU QUỲ and BÁT', 'Giải mã dữ liệu thị trấn thật: phố, nhà (vật cản hộp xoay), cây, đèn, nối vào đồ thị đường.'],
  ['1b-land.js', 'NÚI XÁC SỐNG', 'Ổ zombie trong thung lũng núi phía tây: hang, đống lửa.'],
  ['1b-land.js', 'military base', 'Căn cứ quân đội: tường rào, cổng, tháp canh, chòi gác.'],
  ['1b-land.js', 'police headquarters', 'Trụ sở công an trong nội thành: tường, cổng, hàng xe.'],
  ['1b-land.js', 'disputed ground', 'Bãi tranh chấp hình vuông: 4 góc, ụ bao cát, container, xác xe để núp, cổng ra vào; bãi xe Trẻ Trâu.'],
  ['1b-land.js', 'terrain height', 'Độ cao địa hình: Gia Lâm thật, đồi rìa, mặt phẳng ở thị trấn và bãi tranh chấp.'],
  ['1b-land.js', 'villages', 'Làng: nhà làng rải theo đường.'],
  ['1b-land.js', 'rice fields', 'Ruộng lúa.'],
  ['1b-land.js', 'trees, bamboo', 'Cây, tre, đèn đường ở đất liền.'],
  ['1b-land.js', 'collision: hills', 'Va chạm: đồi, núi, sông, đê là tường, xe không leo được.'],
  ['1b-land.js', 'mainland traffic', 'Nối đường đất liền vào đồ thị để xe AI, cảnh sát, GPS chạy ra đất liền; dân làng đi quanh nhà.'],
  ['2-game.js', 'route-following drivers', 'Xe AI đi theo đường: chọn hướng ở ngã tư, giữ làn, đèn giao thông.'],
  ['2-game.js', 'smarter NPC drivers', 'AI lái xe thông minh: bám xe trước, nhường người đi bộ, ngã tư không đèn, vượt xe đỗ, tấp vào lề khi có còi cảnh sát, tay lái lụa của xe đàn em/băng, tìm đường khác khi kẹt.'],
  ['2-game.js', 'the player', 'Người chơi: đi bộ, chạy, nhảy, ngồi, lên/xuống xe, cướp xe, lái xe, pô nổ.'],
  ['2-game.js', 'wanted level', 'Truy nã: tính tội, xe cảnh sát đuổi, trực thăng, cắt đuôi.'],
  ['2-game.js', 'spawning', 'Sinh xe và người quanh camera, xóa cái ở xa, số lượng theo mức đồ họa, đất liền, giờ trong ngày.'],
  ['2-game.js', 'missions', 'Nhiệm vụ: giao hàng, xe ôm, đua đêm, truy đuổi, sơn xe.'],
  ['2-game.js', 'world interactions', 'Tương tác: nhặt tiền, sửa xe, mua bán, nói chuyện với người giao việc.'],
  ['2-game.js', '------- save', 'Lưu game tự động vào trình duyệt.'],
  ['2-game.js', 'main simulation step', 'Bước mô phỏng chính update(): chạy mọi thứ mỗi khung hình theo bước thời gian cố định.'],
  ['2-game.js', 'weather: rain at night', 'Ghi chú về mưa đêm và đường ướt.'],
  ['2-game.js', '---- weather ----', 'Thời tiết: 6 kiểu, chuyển dần, sấm chớp, gió giật, đường ướt khô dần.'],
  ['3a-gl.js', 'small math', 'Toán nhỏ: vector, ma trận 4×4.'],
  ['3a-gl.js', 'geometry builder', 'Bộ dựng hình học: hộp, ống, khối cong, mặt phẳng... ghi vào mảng đỉnh tự lớn dần.'],
  ['3a-gl.js', 'GL plumbing', 'Ống nối WebGL: shader (ánh sáng, bóng đổ, ướt, đèn điểm, đèn rọi), chương trình, mesh, vẽ hàng loạt.'],
  ['3a-gl.js', 'post-processing', 'Hậu kỳ: vẽ vào bộ đệm HDR, bloom, nén vùng sáng, chỉnh màu, làm nét.'],
  ['3a-gl.js', 'photo materials', 'Ảnh bề mặt thật: nạp 9 texture vào mảng texture, vật liệu theo màu đỉnh.'],
  ['3a-gl.js', 'per-frame state', 'Trạng thái mỗi khung hình: gửi ánh sáng, đèn, đèn rọi, bóng đổ vào shader.'],
  ['3b-scene.js', 'facade textures', 'Texture mặt tiền nhà: cửa sổ, cửa cuốn, tầng trệt.'],
  ['3b-scene.js', 'sprite atlas', 'Atlas hình nhỏ cho decal/billboard: khói, lửa, tia lửa, vòng, vệt đèn, vết máu...'],
  ['3b-scene.js', 'sign atlas', 'Atlas biển hiệu cửa hàng và chữ công trình.'],
  ['3b-scene.js', 'city geometry', 'Dựng hình học thành phố theo khối (chunk): đường, vỉa hè, nhà, mái, cột đèn, cầu.'],
  ['3b-scene.js', 'trees', 'Cây: cây đường phố, phượng, cây tầng, dừa.'],
  ['3c-dyn.js', 'detailed body styles', 'Dáng xe chi tiết: siêu xe, GT, xe tay ga cao cấp.'],
  ['3c-dyn.js', 'everyday cars', 'Xe thường: sedan, taxi, cảnh sát, hatchback, SUV, xe van 16 chỗ, xe buýt.'],
  ['3c-dyn.js', 'damage meshes', 'Lưới hỏng: thân móp, kính nứt.'],
  ['3c-dyn.js', 'doors that open', 'Lưới cửa xe mở được.'],
  ['3c-dyn.js', 'articulated people', 'Người có khớp: thân, đầu, mặt, tóc, tay chân, quần áo, bộ đồ theo ảnh, zombie, hàm person() vẽ một người.'],
  ['3c-dyn.js', 'small pickups', 'Vật phẩm nhỏ: súng, hộp cứu thương, giáp, lì xì, chai bia...'],
  ['3c-dyn.js', 'quad batches', 'Gom các hình phẳng (decal, billboard, tia) để vẽ một lần.'],
  ['3c-dyn.js', 'open doors and the people inside', 'Vẽ cửa đang mở và người ngồi trong xe.'],
  ['3c-dyn.js', 'per-frame gathering', 'Gom mỗi khung hình: xe (đèn, xi nhan, còi cảnh sát, vệt đèn trên đường), người, hạt hiệu ứng, đánh dấu, vật phẩm, tia đạn.'],
  ['3d-view.js', 'camera', 'Camera: 4 chế độ, bám theo, nhìn quanh, không xuyên tường, góc nhìn thứ nhất.'],
  ['3d-view.js', 'time of day', 'Giờ trong ngày: màu trời, nắng, sương, đêm.'],
  ['3d-view.js', "sun's shadow map", 'Bóng mặt trời: vẽ độ sâu từ phía mặt trời.'],
  ['3d-view.js', 'rain and wet-road', 'Mưa và phản chiếu đường ướt; gom đèn động (lửa, nổ, còi cảnh sát) và đèn xe.'],
  ['3d-view.js', 'post-processing (see POST', 'Bật/tắt hậu kỳ mỗi khung hình.'],
  ['3d-view.js', 'the frame', 'Hàm render(): vẽ cả khung hình theo thứ tự nhà → đất → biển → xe/người → trời.'],
  ['3d-view.js', '2D overlay', 'Lớp 2D: nhãn tên, chữ bay, tâm ngắm, mũi tên chỉ hướng.'],
  ['3d-view.js', 'start-up', 'Khởi động renderer.'],
  ['3d-view.js', 'maps (2D canvases)', 'Chuẩn bị canvas cho bản đồ.'],
  ['3f-land.js', 'the real towns', 'Dựng phố và nhà của Trâu Quỳ, Bát Tràng: vỉa hè, nhựa đường, nhà xoay theo phố, cửa hàng sáng đèn, mái ngói, lò gốm.'],
  ['3h-vehicles2.js', 'black wide-body GT', 'Xe GT đen thân rộng.'],
  ['3h-vehicles2.js', 'red mid-engine', 'Siêu xe đỏ động cơ giữa.'],
  ['3h-vehicles2.js', 'purple wedge supercar', 'Siêu xe tím dáng nêm, cánh gió lớn.'],
  ['3h-vehicles2.js', 'white sedan', 'Sedan trắng độ thể thao.'],
  ['3h-vehicles2.js', 'bikes', 'Xe máy: tay ga, côn tay, mô tô thể thao.'],
  ['4-ui.js', 'DOM helpers', 'Hàm hỗ trợ giao diện: thông báo, định dạng tiền, nút giữ.'],
  ['4-ui.js', 'input', 'Điều khiển: bàn phím, chuột, khóa con trỏ, cảm ứng, cần kéo, tấm lái.'],
  ['4-ui.js', 'full screen', 'Toàn màn hình, khóa màn hình ngang, Esc hai lần.'],
  ['4-ui.js', 'screens', 'Các màn hình: chính, tạm dừng, hướng dẫn phím.'],
  ['4-ui.js', 'SỰ KIỆN', 'Màn SỰ KIỆN: gom mọi sự kiện (Đêm Zombie, zombie tấn công, đại chiến, phá hang).'],
  ['4-ui.js', 'loop', 'Vòng lặp chính: đo thời gian, chạy update(), vẽ, tự hạ độ phân giải khi chậm; khởi động game.'],
  ['5-net.js', 'online race', 'Đua xe online giữa bạn bè.'],
  ['5-net.js', 'drawing other players', 'Vẽ người chơi khác.'],
  ['5-net.js', 'online HUD', 'Giao diện online.'],
  ['6-combat.js', 'pickups: guns', 'Vật phẩm nhặt được: súng, máu, giáp.'],
  ['6-combat.js', 'aiming and shooting', 'Ngắm theo chuột và bắn: tia ngắm, trúng người/xe/tường, đạn lạc, máu.'],
  ['6-combat.js', 'thrown beer bottles', 'Chai bia ném: bay vòng cung, vỡ, trúng người.'],
  ['6-combat.js', 'walking AI', 'Đi bộ cho NPC: tìm đường qua cầu, cổng căn cứ, né vật cản.'],
  ['6-combat.js', 'police officers on foot', 'Cảnh sát đi bộ: đuổi, còng, bắn.'],
  ['6-combat.js', '------- zombies', 'Zombie: đi, chạy, cắn, bị bắn.'],
  ['6-combat.js', 'zombie night mode', 'Đêm Zombie: các đợt zombie, thưởng.'],
  ['6-combat.js', 'drawing (3D)', 'Vẽ cảnh sát, zombie.'],
  ['6-combat.js', 'sound', 'Âm thanh chiến đấu.'],
  ['6b-allies.js', 'armories', 'Kho vũ khí: nơi đồng đội và người chơi lấy súng.'],
  ['6b-allies.js', 'making allies', 'Tạo đồng đội/lính.'],
  ['6b-allies.js', 'recruiting', 'Rủ đồng đội bằng phím G (nút ĐỘI).'],
  ['6b-allies.js', 'the brain', 'Bộ não: chấm điểm việc cần làm (hồi máu, lấy súng, đánh, theo, gác).'],
  ['6b-allies.js', 'acting on the decision', 'Làm theo quyết định: di chuyển, đánh, bắn.'],
  ['6b-allies.js', 'cover, dodging', 'Núp, né đạn, ló ra bắn, rút lui khi yếu.'],
  ['6b-allies.js', "riding in the player's car", 'Ngồi xe cùng người chơi, bắn qua cửa sổ.'],
  ['6b-allies.js', 'getting hurt', 'Bị thương, gục, rơi vũ khí.'],
  ['6b-allies.js', '------- per-frame update', 'Cập nhật đồng đội mỗi khung hình.'],
  ['6b-allies.js', 'base garrison', 'Lính căn cứ quân đội và lính tiếp viện Đêm Zombie.'],
  ['6b-allies.js', '------- drawing', 'Vẽ đồng đội, lính, bong bóng lời nói.'],
  ['6c-gangs.js', 'who fights whom', 'Ai đánh ai: băng với zombie, cảnh sát, băng khác, người chơi.'],
  ['6c-gangs.js', 'getting hit', 'Bị trúng đạn và đao kiếm.'],
  ['6c-gangs.js', 'police raid', 'Cảnh sát đột kích nhóm băng.'],
  ['6c-gangs.js', 'per-frame update', 'Cập nhật băng mỗi khung hình: sinh nhóm, đi tuần, xe tuần.'],
  ['6c-gangs.js', 'drawing', 'Vẽ người của băng, nhãn tên băng.'],
  ['6d-cars.js', 'night race records', 'Kỷ lục đua đêm và xe bóng mờ lần chạy tốt nhất.'],
  ['6e-zombies.js', 'Zombie Night extras', 'Thùng tiếp tế thả dù và rào chắn (phím B).'],
  ['6f-hq.js', 'at the HQ', 'Ở trụ sở: màn hình trụ sở, vào băng, thuê đàn em.'],
  ['6f-hq.js', 'each frame: guards', 'Mỗi khung hình: người canh trụ sở, bạn và thù trên phố.'],
  ['6f-hq.js', 'drawing: a ring', 'Vẽ vòng và ngôi sao màu băng ở trụ sở.'],
  ['6f-hq.js', 'saving', 'Lưu trạng thái băng.'],
  ['6i-brawl.js', 'who fights whom in the gang war', 'Ai đánh ai trong đại chiến.'],
  ['6i-brawl.js', 'running for the cars', 'Băng thua chạy ra xe bỏ trốn.'],
  ['6i-brawl.js', 'tactics', 'Chiến thuật: tổ hỏa lực, đánh sườn, xung kích; tiến, lùi, rút kiểu cóc nhảy.'],
  ['6i-brawl.js', 'reinforcements', 'Tiếp viện: băng mất người thì gọi xe van chở thêm người.'],
  ['6i-brawl.js', 'the player calls up', 'Người chơi gọi tiếp viện cho băng mình (phím L).'],
  ['6i-brawl.js', 'per-frame update', 'Cập nhật đại chiến mỗi khung hình.'],
  ['6i-brawl.js', 'who holds each corner', 'Ai đang giữ góc nào của bãi (tô màu trên bản đồ lớn).'],
  ['6j-turf.js', 'the boss at each HQ', 'Đại ca ở mỗi trụ sở: hạ được có thưởng.'],
  ['6j-turf.js', 'backup by car', 'Viện binh bằng xe, bắn từ xe.'],
  ['6j-turf.js', 'taking a zone', 'Chiếm khu địa bàn.'],
  ['6j-turf.js', 'comes back for one', 'Băng quay lại đòi khu của người chơi.'],
  ['6j-turf.js', 'each frame', 'Cập nhật địa bàn mỗi khung hình, tiền bảo kê.'],
  ['6j-turf.js', 'drawing', 'Vẽ khu địa bàn trên bản đồ và trong thế giới.'],
  ['6j-turf.js', 'saving', 'Lưu khu địa bàn.'],
  ['6k-ride.js', 'a spot on a street lane', 'Tìm chỗ trên làn đường để đặt xe.'],
  ['6k-ride.js', 'the player fighting from a vehicle', 'Người chơi bắn/chém từ xe.'],
  ['6k-ride.js', "orders for the team's car", 'Lệnh cho xe đàn em: bám theo, đi trước, tấn công.'],
  ['6k-ride.js', 'teammates in their own car', 'Đàn em có xe riêng chạy theo người chơi.'],
  ['6l-horde.js', 'Zombie King', 'Zombie chúa: gầm gọi đàn, sóng xung kích, dậm chân.'],
  ['6l-horde.js', 'the nest', 'Ổ zombie: sinh zombie ở cửa hang.'],
  ['6l-horde.js', 'ZOMBIE TẤN CÔNG', 'Sự kiện zombie tấn công thành phố: mọi phe hợp sức.'],
  ['6l-horde.js', "drawing: the King", 'Vẽ tên, thanh máu zombie chúa, bản đồ.'],
  ['6l-horde.js', 'PHÁ HANG', 'Nhiệm vụ phá hang: lấy thuốc nổ, đặt 3 điểm, hẹn giờ, nổ sập hang.'],
  ['6l-horde.js', 'checkpoint squad', 'Tổ lính trạm gác đi cùng khi phá hang, nghe lệnh G.'],
  ['6m-doors.js', 'car doors', 'Cửa ô tô: mở, đóng, vị trí cửa.'],
  ['6m-doors.js', 'riders getting out', 'Người trên xe xuống lần lượt.'],
  ['6m-doors.js', 'the player getting in', 'Người chơi bước tới cửa, mở cửa, vào/ra xe.'],
  ['6m-doors.js', 'riding as a passenger', 'Ngồi ghế phụ, đàn em lái tới điểm đã chọn.'],
  ['6n-bikers.js', 'bike lot', 'Bãi xe Trẻ Trâu: xe đỗ, crew dưới mái che, lên xe đi, về đỗ.'],
  ['6n-bikers.js', 'against the other gangs', 'Trẻ Trâu đánh nhau với băng khác trên đường; băng khác đánh bãi xe; giúp giữ bãi.'],
  ['6n-bikers.js', 'the player in Trẻ Trâu', 'Người chơi vào Trẻ Trâu: lán là trụ sở, tốp đàn em xe máy đi theo.'],
  ['6n-bikers.js', 'round the big war', 'Trẻ Trâu phóng xe khiêu khích quanh đại chiến, bị đánh thì đánh lại đúng người đó.'],
  ['6n-bikers.js', 'showing off', 'Bốc đầu và lạng lách.'],
  ['6o-wanted.js', 'wanted level', 'Sao truy nã kiểu GTA: độ nóng, người báo công an, vòng tìm kiếm, cắt đuôi, chốt chặn.'],
  ['6p-cover.js', 'taking cover', 'Núp sau tường/xe: tìm chỗ núp, trượt dọc, ló ra bắn, giảm sát thương.'],
  ['6q-shops.js', 'shops (the user asked', 'Cửa hàng: danh sách súng/xe, mở cửa hàng, mua súng, mua xe.'],
  ['6q-shops.js', 'drawing: a ring and a sign', 'Vẽ vòng, biển ở cửa tiệm và biểu tượng trên bản đồ.'],
  ['6r-seasons.js', 'seasons', 'Bốn mùa: thời tiết, nhiệt độ, quần áo, nồm ẩm, gió mùa.'],
  ['6r-seasons.js', "the day's rhythm", 'Lịch sinh hoạt: giờ cao điểm đông xe, đêm vắng.'],
  ['6s-fire.js', 'fire, smoke and explosions', 'Khói lửa cháy nổ: vụ nổ, xe cháy, xác xe cháy, ánh lửa.'],
  ['6t-lamps.js', 'headlights', 'Đèn xe: chọn đèn rọi cho xe mình và xe gần, vệt sáng, chùm sáng, đèn phanh, đèn lùi.'],
];

/* ---------- làm việc ---------- */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const KW = new Set('function const let var return if else for while do switch case break continue new typeof instanceof in of class extends try catch finally throw async await default this null undefined true false'.split(' '));
// tô màu đơn giản: chú thích, chuỗi, từ khóa, số
function highlight(src) {
  let out = '', i = 0; const n = src.length;
  const wrap = (cls, s) => s.split('\n').map(l => `<span class="${cls}">${esc(l)}</span>`).join('\n');
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { let j = src.indexOf('\n', i); if (j < 0) j = n; out += wrap('c', src.slice(i, j)); i = j; continue; }
    if (c === '/' && d === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; out += wrap('c', src.slice(i, j)); i = j; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1; while (j < n && src[j] !== c) { if (src[j] === '\\') j++; else if (c !== '`' && src[j] === '\n') break; j++; }
      j = Math.min(n, j + 1); out += wrap('s', src.slice(i, j)); i = j; continue;
    }
    if (/[A-Za-z_$]/.test(c)) { let j = i + 1; while (j < n && /[\w$]/.test(src[j])) j++; const w = src.slice(i, j); out += KW.has(w) ? `<span class="k">${w}</span>` : w; i = j; continue; }
    if (/[0-9]/.test(c) && !/[\w$]/.test(src[i - 1] || '')) { let j = i + 1; while (j < n && /[0-9.eE]/.test(src[j])) j++; out += `<span class="n">${src.slice(i, j)}</span>`; i = j; continue; }
    out += esc(c); i++;
  }
  return out;
}
const isHeader = l => /^\s*\/\* *-{3,}|^\/\/ *-{3,}|^\/\* *={3,}/.test(l);
function headerTitle(lines, k) {
  const l = lines[k];
  if (/={3,}/.test(l)) { const nx = (lines[k + 1] || '').trim(); return nx && !/^={3,}/.test(nx) ? nx : 'Đầu file'; }
  return l.replace(/^\s*(\/\*|\/\/)\s*-+\s*/, '').replace(/\s*-+\s*(\*\/)?\s*$/, '').trim() || 'Mục';
}
function sectionNote(file, raw) {
  for (const s of SEC_VN) if (s[0] === file && raw.includes(s[1].replace(/^-+ /, ''))) {
    // '------- x' entries must match the header exactly (to tell "vehicles" from other headers that contain it)
    if (s[1].startsWith('-------') && !new RegExp('-{3,}\\s*' + s[1].replace(/^-+ /, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*-{3,}').test(raw)) continue;
    return s[2];
  }
  return '';
}
const books = [];
let totalLines = 0, totalFns = 0;
FILES.forEach((f, fi) => {
  const p = path.join(SRC, f); if (!fs.existsSync(p)) return;
  let text = fs.readFileSync(p, 'utf8');
  const data = DATA.has(f);
  if (data) text = text.split('\n').map(l => l.length > 300 ? l.slice(0, 300) + ` … [còn ${(l.length - 300).toLocaleString('vi-VN')} ký tự dữ liệu, đã cắt bớt]` : l).join('\n');
  const lines = text.split('\n');
  totalLines += lines.length;
  // chia thành mục
  const starts = [0];
  if (!f.endsWith('.html')) lines.forEach((l, k) => { if (k > 0 && isHeader(l)) starts.push(k); });
  const secs = starts.map((s, si) => {
    const e = si + 1 < starts.length ? starts[si + 1] : lines.length;
    const raw = lines[s];
    const title = f.endsWith('.html') ? FILE_VN[f][0] : (si === 0 && !isHeader(raw) ? 'Đầu file' : headerTitle(lines, s));
    const note = /={3,}/.test(raw) ? 'Phần mở đầu file: chú thích (tiếng Anh) nói file này làm gì, rồi các hằng số và hàm dùng chung của file.' : si === 0 && !isHeader(raw) ? '' : sectionNote(f, raw);
    const body = lines.slice(s, e).join('\n');
    const fns = [];
    lines.slice(s, e).forEach((l, k) => { const m = l.match(/^(?:async )?function\s+([\w$]+)/); if (m) fns.push([m[1], s + k + 1]); });
    totalFns += fns.length;
    return { id: `f${fi}s${si}`, title, note, from: s + 1, to: e, body, fns };
  });
  books.push({ f, fi, vn: FILE_VN[f] || [f, ''], lines: lines.length, secs, data });
});

const css = `
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#14161a;color:#e6e6e6}
a{color:#7cc4ff;text-decoration:none}a:hover{text-decoration:underline}
#side{position:fixed;top:0;left:0;bottom:0;width:300px;overflow:auto;background:#1b1e24;border-right:1px solid #2c313a;padding:12px}
#side h1{font-size:17px;margin:4px 0 8px;color:#ffb23e}#q{width:100%;padding:8px;border-radius:6px;border:1px solid #3a404b;background:#101216;color:#eee;margin-bottom:10px}
#side .fl{display:block;padding:3px 0;font-weight:600}#side .sl{display:block;padding:1px 0 1px 14px;font-size:13px;color:#aab4c0}
#main{margin-left:300px;padding:20px 28px 80px;max-width:1300px}
.intro{background:#1d2129;border:1px solid #2c313a;border-radius:10px;padding:14px 18px;margin-bottom:24px}
.file{margin:34px 0 10px;padding:12px 16px;background:#22303f;border-radius:10px;border-left:5px solid #ffb23e}
.file h2{margin:0;font-size:21px}.file .fn{font-family:ui-monospace,Menlo,Consolas,monospace;color:#ffb23e;font-size:15px}.file p{margin:6px 0 0;color:#d4dbe3}
.sec{margin:16px 0 0 0}.sec h3{margin:0 0 4px;font-size:16px;color:#9fe0a5}.sec .en{font-weight:400;color:#8893a0;font-size:13px}
.note{background:#1f2a22;border-left:3px solid #6fcf7c;padding:6px 10px;border-radius:4px;margin:4px 0;color:#d8f0da}
.fns{font-size:12.5px;color:#9aa6b4;margin:4px 0}.fns code{background:#252a33;padding:1px 5px;border-radius:4px;margin:0 3px 3px 0;display:inline-block;color:#cfd8e3}
details{margin:4px 0}summary{cursor:pointer;color:#7cc4ff;font-size:13.5px}
pre{background:#0f1114;border:1px solid #262b33;border-radius:8px;padding:10px 0;overflow:auto;font:12.5px/1.5 ui-monospace,Menlo,Consolas,monospace;margin:6px 0;white-space:pre-wrap;word-break:break-all;counter-reset:ln var(--start)}
pre .l{display:block;padding:0 12px 0 64px;position:relative}pre .l::before{counter-increment:ln;content:counter(ln);position:absolute;left:0;width:52px;text-align:right;color:#4b5563}
.c{color:#7fb77e}.s{color:#e6b673}.k{color:#c792ea}.n{color:#f78c6c}
.hide{display:none!important}
@media (max-width:800px){#side{position:static;width:auto;max-height:40vh;border-right:0;border-bottom:1px solid #2c313a}#main{margin-left:0;padding:14px}}
`;
const js = `
const q=document.getElementById('q');
const code=s=>s._c||(s._c=s.querySelector('pre').textContent.toLowerCase());
let qT=0;q.addEventListener('input',()=>{clearTimeout(qT);qT=setTimeout(find,250);});
function find(){const t=q.value.trim().toLowerCase();
 document.querySelectorAll('.sec').forEach(s=>{const inK=!t||s.dataset.k.includes(t),inC=!inK&&t.length>2&&code(s).includes(t);s.classList.toggle('hide',!(inK||inC));});
 document.querySelectorAll('.file').forEach(f=>{const any=[...document.querySelectorAll('.sec[data-f="'+f.dataset.f+'"]')].some(s=>!s.classList.contains('hide'));f.classList.toggle('hide',!any&&!!t);});
 document.querySelectorAll('#side .sl').forEach(a=>{const s=document.getElementById(a.getAttribute('href').slice(1));a.classList.toggle('hide',s&&s.classList.contains('hide'));});
}
document.getElementById('openAll').onclick=()=>document.querySelectorAll('details').forEach(d=>d.open=true);
document.getElementById('closeAll').onclick=()=>document.querySelectorAll('details').forEach(d=>d.open=false);
`;
const now = new Date().toISOString().slice(0, 10);
let side = `<h1>Phố Không Ngủ 3D<br><small style="color:#aab4c0;font-weight:400;font-size:13px">Toàn bộ code · ${now}</small></h1><input id="q" placeholder="Tìm (tên hàm, chữ trong code, chú thích...)">`;
let main = `<div class="intro"><h1 style="margin-top:0;color:#ffb23e">Toàn bộ code game Phố Không Ngủ 3D</h1>
<p>File này gom <b>toàn bộ code</b> trong thư mục <code>src/</code> (${books.length} file, ${totalLines.toLocaleString('vi-VN')} dòng, ${totalFns.toLocaleString('vi-VN')} hàm) theo đúng thứ tự <code>build.js</code> ghép thành game.</p>
<ul>
<li><b>Ô màu cam</b>: mỗi file, kèm chú thích tiếng Việt file đó làm gì.</li>
<li><b>Tiêu đề xanh lá</b>: từng mục trong file (một đoạn code cùng một việc). Dòng chữ xám bên cạnh là tên mục gốc trong code; ô xanh là chú thích tiếng Việt.</li>
<li><b>Danh sách hàm</b> dưới mỗi mục: tên hàm và số dòng. Bấm <b>"Xem code"</b> để mở code của mục đó (có đánh số dòng, tô màu: <span class="c">chú thích</span>, <span class="s">chuỗi chữ</span>, <span class="k">từ khóa</span>, <span class="n">số</span>).</li>
<li>Chú thích nhỏ bên trong code (dòng bắt đầu bằng <code>//</code> hoặc <code>/* */</code>) viết bằng tiếng Anh, giải thích từng đoạn chi tiết.</li>
<li>Ô <b>Tìm</b> bên trái lọc theo tên hàm, chú thích, hoặc chữ trong code (gõ từ 3 ký tự).</li>
<li>3 file dữ liệu tự sinh (độ cao Gia Lâm, thị trấn OpenStreetMap, ảnh bề mặt) chỉ hiện phần đầu mỗi dòng vì rất dài.</li>
</ul>
<p><b>Cách game chạy</b>: mọi file JS dùng chung một phạm vi toàn cục. <code>1-*</code> sinh thế giới và vật lý, <code>2-game.js</code> là luật chơi và hàm <code>update()</code> chạy mỗi khung hình, <code>3*</code> là phần vẽ 3D, <code>5-net.js</code> chơi online, <code>6*</code> là các tính năng (chiến đấu, đồng đội, băng đảng, sự kiện...), <code>4-ui.js</code> là giao diện, âm thanh và vòng lặp chính.</p>
<p><b>Biến toàn cục hay gặp</b>: <code>G</code> trạng thái game (tiền, giờ, sao truy nã...), <code>P</code> người chơi, <code>vehicles</code> các xe, <code>peds</code> người đi đường, <code>cops</code> cảnh sát, <code>zombies</code>, <code>mates</code> đồng đội, <code>soldiers</code> lính, <code>gangers</code> người của băng, <code>CAM</code> camera, <code>IN</code> điều khiển, <code>R3</code> trạng thái vẽ.</p>
<p><b>Đơn vị</b>: 1 đơn vị = 10 cm. Bản đồ dùng (x, y); trong 3D là (x, z), trục Y hướng lên.</p>
<p><button id="openAll">Mở hết code</button> <button id="closeAll">Đóng hết</button> (mở hết thì trang sẽ rất dài)</p></div>`;
for (const b of books) {
  side += `<a class="fl" href="#f${b.fi}">${esc(b.f)} · ${esc(b.vn[0])}</a>`;
  main += `<div class="file" id="f${b.fi}" data-f="${b.fi}"><h2><span class="fn">${esc(b.f)}</span> · ${esc(b.vn[0])}</h2><p>${esc(b.vn[1])}</p><p style="color:#8893a0;font-size:13px">${b.lines.toLocaleString('vi-VN')} dòng · ${b.secs.length} mục</p></div>`;
  for (const s of b.secs) {
    if (b.secs.length > 1 || !b.f.endsWith('.html')) side += `<a class="sl" href="#${s.id}">${esc(s.note ? s.note.split(':')[0].split('.')[0].slice(0, 48) : s.title.slice(0, 48))}</a>`;
    const lines = highlight(s.body).split('\n').map(l => `<span class="l">${l || ' '}</span>`).join('');
    const key = (s.title + ' ' + s.note + ' ' + s.fns.map(x => x[0]).join(' ') + ' ' + b.f + ' ' + b.vn[0]).toLowerCase();
    const head = s.note ? `${esc(s.note.split(':')[0].split('.')[0])} <span class="en">(${esc(s.title)})</span>` : esc(s.title);
    main += `<div class="sec" id="${s.id}" data-f="${b.fi}" data-k="${esc(key).replace(/"/g, '&quot;')}">
<h3>${head}</h3>${s.note ? `<div class="note">${esc(s.note)}</div>` : ''}
<div class="fns">Dòng ${s.from}–${s.to}${s.fns.length ? ` · ${s.fns.length} hàm: ` + s.fns.map(x => `<code>${esc(x[0])} <span style="color:#6b7684">:${x[1]}</span></code>`).join('') : ''}</div>
<details><summary>Xem code (${(s.to - s.from + 1).toLocaleString('vi-VN')} dòng)</summary><pre style="--start:${s.from - 1}">${lines}</pre></details></div>`;
  }
}
const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Toàn bộ code · Phố Không Ngủ 3D</title><style>${css}</style></head>
<body><nav id="side">${side}</nav><main id="main">${main}</main><script>${js}</script></body></html>`;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html);
const missing = books.flatMap(b => b.secs.filter((s, si) => !s.note && si > 0).map(s => b.f + ': ' + s.title));
console.log(`OK  ${path.relative(ROOT, OUT)}  ${(html.length / 1024).toFixed(0)} KB · ${books.length} file · ${totalLines} dòng · ${totalFns} hàm`);
if (missing.length) console.log('Mục chưa có chú thích tiếng Việt:\n  ' + missing.join('\n  '));
