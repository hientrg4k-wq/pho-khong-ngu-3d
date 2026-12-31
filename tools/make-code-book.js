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
const OUT_GFX = path.join(ROOT, 'docs', 'do-hoa.html');
const OUT_CAST = path.join(ROOT, 'docs', 'xe-va-npc.html');   // code dựng xe và người (người dùng yêu cầu)   // chỉ phần đồ họa (người dùng yêu cầu: tách riêng phần đồ họa)

// thứ tự ghép file (giống build.js), head/body đứng đầu
const buildSrc = fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8');
const ORDER = JSON.parse(buildSrc.match(/const ORDER = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const FILES = ['head.html', 'body.html', ...ORDER];
// file dữ liệu tự sinh: chỉ hiện vài trăm ký tự đầu mỗi dòng
const DATA = new Set(['3w1-mocap.js', '3w0-patterns.js', '3a6-probedata.js', '1a-gialam.js', '1a-towns.js', '3g-texdata.js', '3g-texhd.js']);

/* ---------- phần đồ họa ----------
   GFX_FILES: file chỉ để vẽ (engine WebGL, cảnh, model, camera, bản đồ, đèn xe).
   Trong các file khác, mục có tên chứa "draw" và các hàm vẽ (GFX_FN) cũng thuộc đồ họa. */
const GFX_FILES = new Set(['3w1-mocap.js', '3y6-ben.js', '3w0-patterns.js', '3w1-tailor.js', '3a5-pho.js', '3a7-den.js', '3a8-phanchieu.js', '3a6-probedata.js', '3o4-zomdata.js', '3w3-zombie.js', '3y5-baixe.js', '3a2-hieuung.js', '3z3-thanthudata.js', '3a3-troi.js', '3a4-trangdata.js', '3u2-guong.js', '3u3-mat.js', '3u4-camnha.js', '3u5-guongnha.js', '3y3-noithat.js', '3y3-noithatdata.js', '3y4-tranhnha.js', '3g-texhd.js', '3p2-nhamoi.js', '3h2-xemoi.js', '3w2-phukien.js', '3m-kit.js', '3p-vnhouse.js', '3n-kitmesh.js', '3a-gl.js', '3g-texdata.js', '3b-scene.js', '3f-land.js', '3c-dyn.js', '3h-vehicles2.js', '3d-view.js', '3e-maps.js', '6t-lamps.js', '3i-south.js', '3j-north.js', '3q-merge.js', '3r-island.js', '3k-rig.js', '3l-body.js', '3s-elev.js', '3o-people.js', '3w-people.js', '3y-toc9x.js', '3x-leafdata.js', '3x-plants.js', '3y-propdata.js', '3y-props.js']);
const GFX_SEC = /\bdraw/i;
const GFX_FN = /^(draw[A-Z]\w*|\w+Icon)$/;
const FN_VN = {
  honDraw: 'Vẽ lá, bướm, đom đóm, chó mèo, dấu chân, vết bánh xe và vết đạn', drawPet: 'Vẽ một con chó hoặc mèo', tagDraw: 'Vẽ chữ sơn trên các bức tường',
  arrDraw: 'Vẽ công an và người bị bắt, cả lúc đã ngồi trong xe', ddDraw: 'Vẽ đám đông và vạch xuất phát đua xe đêm', chaoDraw: 'Vẽ chốt chặn và lốp cháy trên phố đang loạn', pcDraw: 'Vẽ khói bếp, đèn neon chạy và đèn của bar ngoài trời', pcBarDraw: 'Vẽ sàn đèn, tường đèn theo nhạc, chùm sáng và người múa lửa', ruDraw: 'Vẽ rừng nguyên sinh: cây, bụi, thú và sinh vật truyền thuyết', ruDrawBeast: 'Vẽ một con thú bốn chân đang đi, chạy hoặc ăn cỏ', ruDrawMyth: 'Vẽ sinh vật truyền thuyết và ánh hào quang', dpDraw: 'Vẽ chốt chống dịch, người dân và thùng vật tư', seDraw: 'Vẽ người và đồ của đám cưới, tan trường, cháy nhà', prDraw: 'Vẽ lễ đài, các khối lính và người xem', cuuDraw: 'Vẽ nhà ngập, người trên nóc, thùng hàng và lều cứu trợ',
  drawStory5: 'Vẽ thuyền và thùng hàng của cốt truyện Hồi 5', drawBoats3: 'Vẽ thuyền của dân chài và rương trên đảo nhỏ', drawBoat3: 'Vẽ một chiếc thuyền cùng người lái',
  drawCarShotTags: 'Vẽ lời la hét của tài xế bị bắn ngay trên xe.',
  drawRemotePeds3: 'Vẽ người chơi khác khi chơi online.',
  drawCombatBodies3: 'Vẽ cảnh sát đi bộ và zombie (dáng, vết thương, ngã).',
  drawAllies3: 'Vẽ đồng đội và lính.',
  drawNoiThat: 'Vẽ tranh, đèn, bể cá, bàn bi-a trong biệt thự.', buildApc: 'Dựng xe chở quân bọc thép: thân vát, 6 bánh, khung chống lật trên nóc.', drawNhapNgu: 'Vẽ vòng sáng ở lều tuyển quân và trên đường đi gác.', btDrawDeco: 'Vẽ tường, sofa, thảm của biệt thự theo màu đã chọn.', drawQuanDoi: 'Vẽ quả bóng chuyền của bộ đội và vòng sáng dẫn đường ở bãi vượt vật cản.', drawBietThu: 'cửa nhà, vòng sáng trước cổng và gara của biệt thự đang bán hoặc đã mua',
  drawAllyTags: 'Vẽ nhãn trên đầu: tên, thanh máu, bong bóng lời nói của đồng đội, lính, người đi đường, Trẻ Trâu.',
  drawGangs3: 'Vẽ người của băng đảng và cảnh sát đột kích.',
  drawGangTags: 'Vẽ tên băng và thanh máu trên đầu người của băng.',
  drawGhost3: 'Vẽ xe bóng mờ của lần đua tốt nhất.',
  drawZombieExtras3: 'Vẽ thùng tiếp tế, dù và rào chắn của Đêm Zombie.',
  drawHQ3: 'Vẽ vòng và ngôi sao màu băng ở trụ sở (và cửa hàng).',
  drawHQTags: 'Vẽ tên trụ sở băng.',
  hqIcon: 'Biểu tượng trụ sở trên bản đồ.',
  drawCornerHold: 'Tô màu 4 góc bãi tranh chấp trên bản đồ lớn theo phe đang giữ.',
  drawTurf3: 'Vẽ khu địa bàn trong thế giới 3D.',
  drawTurfTags: 'Vẽ nhãn khu địa bàn.',
  drawZonesMap: 'Vẽ các khu địa bàn trên bản đồ lớn.',
  drawPhoneMinimap: 'Vẽ chấm vàng xe đàn em đang tới (gọi điện cho băng) trên bản đồ nhỏ.',
  drawPhoneMap: 'Vẽ xe đàn em đang tới trên bản đồ lớn: chấm vàng có vòng tỏa, rê chuột xem còn bao xa.',
  drawBossJob3: 'Vẽ vòng vàng và ngôi sao ở các tiệm chưa thu bảo kê (việc từ đại ca).',
  drawBossJobMini: 'Bản đồ nhỏ: chấm vàng xe anh em đang hộ tống và các tiệm chưa thu bảo kê.',
  drawHordeTags: 'Vẽ tên, thanh máu zombie chúa và thanh tiến độ sự kiện zombie.',
  drawHordeMap: 'Vẽ sự kiện zombie tấn công trên bản đồ.',
  drawBlast3: 'Vẽ thùng thuốc nổ, khối thuốc nổ và dấu đỏ ở cửa hang.',
  drawBlastTags: 'Vẽ nhãn nhiệm vụ phá hang.',
  drawBlastMap: 'Vẽ nhiệm vụ phá hang trên bản đồ.',
  drawWantedCircle: 'Vẽ vòng tìm kiếm truy nã trên bản đồ nhỏ và lớn.',
  drawShops3: 'Vẽ vòng và biển ở cửa tiệm.',
  drawShopTags: 'Vẽ tên cửa tiệm.',
  shopIcon: 'Biểu tượng cửa hàng trên bản đồ.',
  drawShopsMap: 'Vẽ cửa hàng trên bản đồ nhỏ và lớn.',
  // --- dựng xe ---
  extT: 'Đẩy một hình 2D (mặt cắt nghiêng của xe) ra hai bên thành khối 3D.',
  bodyLoft: 'Thân xe cong: nối các mặt cắt bo tròn dọc thân xe (như sườn tàu), làm mượt, bịt hai đầu.',
  wheel2: 'Bánh xe: lốp vai tròn, mâm, nan.',
  carWheel: 'Dựng bánh xe và ghi lại vị trí để vẽ bánh riêng (quay, bẻ lái).',
  sideBox: 'Hộp đặt đối xứng hai bên thân xe (gương, tay nắm...).',
  buildSuperCar: 'Siêu xe dáng nêm.',
  buildGTCar: 'Xe GT.',
  extZ: 'Đẩy hình 2D theo chiều ngang xe (dùng cho xe máy).',
  stripeZ: 'Sọc chỉ trên yếm xe máy.',
  wheelSH: 'Bánh xe tay ga cao cấp (mâm đen chỉ đỏ).',
  buildScooterSH: 'Xe tay ga cao cấp bánh lớn theo ảnh anh gửi: yếm cao, đèn LED, sàn đen, yên hai tầng.',
  wheelArch: 'Vòm bánh xe.',
  buildCar: 'Xe thường: sedan, taxi, cảnh sát, hatchback, SUV (thân cong, kính, mui, đèn, lưới tản nhiệt, biển số, gương).',
  prismZ: 'Khối lăng trụ theo chiều ngang xe.',
  buildMinibus: 'Xe van 16 chỗ mui cao: cabin rỗng có 16 ghế, cửa lùa, cửa sau 2 cánh, kính trong.',
  buildBus: 'Xe buýt: bảng tuyến sáng ban đêm, cửa bên phải, máy lạnh trên nóc.',
  dentNoise: 'Nhiễu để chỗ móp lồi lõm tự nhiên.',
  crumpleGeo: 'Tạo thân xe bị móp cho từng vùng (trước, sau, trái, phải).',
  crackGeo: 'Tạo kính nứt.',
  doorModels: 'Tách cửa xe thành mesh riêng để mở ra được.',
  seeThroughCabin: 'Tách kính để vẽ trong suốt, thêm táp-lô và ghế, tính chỗ ngồi để thấy người trong xe.',
  buildVehicleModels: 'Dựng tất cả model xe lúc khởi động: gọi mọi hàm dựng, chia phần sơn/viền/đèn/kính/bánh/cửa/móp.',
  discX: 'Đĩa tròn (đèn tròn, mâm).',
  poly: 'Đa giác phẳng.',
  cabin: 'Cụm kính cabin (kính trước, kính hông, kính sau).',
  wheelCar: 'Bánh ô tô chi tiết: lốp, mâm nhiều chấu.',
  calipers: 'Cùm phanh sau mâm.',
  buildGTWide: 'Xe GT đen thân rộng (ảnh oto_gtr_den).',
  buildMidEngine: 'Siêu xe đỏ động cơ giữa (ảnh oto_sieu_xe_do).',
  shiftZ: 'Dời phần vừa dựng sang ngang.',
  shiftMark: 'Đánh dấu chỗ bắt đầu phần sẽ dời.',
  buildWedge: 'Siêu xe tím dáng nêm, cánh gió lớn (ảnh oto_sieu_xe_tim).',
  buildSedanRS: 'Sedan trắng độ thể thao (ảnh oto_vios_trang).',
  scaleModel: 'Phóng to/thu nhỏ cả model.',
  wheelBike: 'Bánh xe máy.',
  buildSportBike: 'Mô tô thể thao.',
  buildUnderbone: 'Xe côn tay đen–xanh lá.',
  buildScooter2: 'Xe tay ga mẫu 2.',
  buildLuxSedan: 'Sedan hạng sang (sedan_lux): thân dài thấp, mui kiểu coupe, viền kính crom, lưới tản nhiệt nan dọc crom, đèn LED mảnh, dải đèn hậu ngang đuôi, 2 ống xả crom, gân dập nổi hông, cùm phanh đỏ.',
  buildBigSUV: 'SUV gầm cao (suv_lx): mũi vuông, lưới tổ ong lớn, tấm ốp gầm bạc, đèn LED chữ C, ốp vòm bánh và ốp hông đen, giá nóc, bậc lên xuống, đèn hậu đứng, bánh lớn.',
  buildTayGa: 'Xe tay ga sàn phẳng (moto_tg bánh lớn / moto_vi nhỏ gọn): cốp tròn, yên 2 tầng, tay dắt crom, yếm trước có sống đen, đèn LED chữ V, đèn pha trên đầu lái, kính chắn gió nhỏ, gương, hộp số bên trái, pô bên phải.',
  vehicleBuilders: 'Bảng mọi model xe theo tên (dùng cho game và xuất file FBX).',
  makeVehicle: 'Tạo một chiếc xe trong thế giới: loại, vị trí, hướng, dáng, màu, tài xế, máu, hệ thống treo.',
  carWheels: 'Vẽ 4 bánh xe: quay theo quãng đường, bánh trước bẻ lái, luôn chạm mặt đường khi thân nhún.',
  drawDoors3: 'Vẽ cửa xe đang mở.',
  vanRiders: 'Ai đang ngồi trong xe và ngồi ghế nào (người chơi, đàn em, băng, lính, tài xế).',
  drvLook: 'Diện mạo tài xế NPC: cùng xe luôn cùng người, cảnh sát mặc đồng phục, xe băng mặc màu băng.',
  drawVanRiders3: 'Vẽ người ngồi trong xe nhìn qua kính.',
  drawWorldDynamic: 'Mỗi khung hình vẽ mọi xe (thân nhún theo treo, đèn, phanh, xi nhan, còi, vệt đèn, hỏng) và mọi người (người đi đường, cảnh sát, người chơi...).',
  // --- dựng người ---
  loft: 'Ống tròn nối các vòng: thân, cánh tay, đùi, cẳng chân.',
  blob: 'Khối elip: đầu, cơ bắp, mông, ngực.',
  fitLook: 'Diện mạo theo một bộ đồ trong FITS.',
  buildPeopleModels: 'Dựng mọi bộ phận người lúc khởi động: thân nam/nữ, đầu, 6 nét mặt, mắt, mí, tóc ngắn/dài, tay chân, giày, mũ, nón lá, các bộ đồ, zombie.',
  raiseGun: 'Giơ/hạ súng từ từ.',
  heldWeapon: 'Tư thế cầm từng loại vũ khí.',
  muzzleAt: 'Tính đầu nòng súng ở đâu (để vẽ lửa và tia đạn).',
  partAt: 'Đặt một bộ phận vào đúng chỗ bằng ma trận.',
  limb: 'Vẽ một tay hoặc chân: phần trên, phần dưới, gập gối/khuỷu.',
  lookExtra: 'Chi tiết thêm từ diện mạo: tóc dài/ngắn, màu giày, chiều cao, nhịp chớp mắt.',
  hashStr: 'Băm chữ thành số (để chọn chi tiết cố định cho mỗi người).',
  fallOf: 'Mức ngã của người đang gục (ngã từ từ khoảng nửa giây).',
  person: 'VẼ MỘT NGƯỜI: thân, đầu quay nhìn, mặt theo cảm xúc, tay chân theo dáng (đi, chạy, ngồi xe, cầm súng, ngã), quần áo, mũ, súng.',
  makeLook: 'Diện mạo ngẫu nhiên của người đi đường (áo, quần, da, tóc, mũ; theo mùa nếu bật).',
  seasonLook: 'Diện mạo theo mùa: mùa đông áo khoác, mùa hè áo mỏng.',
  bikerLook: 'Đồ lòe loẹt của băng Trẻ Trâu.',
  gangLookFor: 'Đồng phục của một băng (áo, quần, mũ cùng màu).',
  drawFxPart: 'Vẽ hạt cháy nổ: chớp sáng, quả cầu lửa, cột khói, tàn lửa, ánh lửa dưới đất.',
};
// tìm dòng cuối của một khai báo (hàm, hằng): đếm mọi loại ngoặc, bỏ qua chuỗi và chú thích
function declEnd(lines, k) {
  const src = lines.slice(k).join('\n'); let i = 0, depth = 0, seen = false;
  while (i < src.length) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2) + 2; if (i < 2) break; continue; }
    if (c === '"' || c === "'" || c === '`') { let j = i + 1; while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; } i = j + 1; continue; }
    if ('([{'.includes(c)) { depth++; seen = true; } else if (')]}'.includes(c)) depth--;
    else if (c === '\n' && depth <= 0) return k + src.slice(0, i).split('\n').length - 1;
    i++;
  }
  return lines.length - 1;
}
// tìm dòng cuối của một hàm (đếm ngoặc nhọn, bỏ qua chuỗi và chú thích)
function fnEnd(lines, k) {
  const src = lines.slice(k).join('\n'); let i = src.indexOf('{'), depth = 0;
  while (i < src.length) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2) + 2; if (i < 2) break; continue; }
    if (c === '"' || c === "'" || c === '`') { let j = i + 1; while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; } i = j + 1; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return k + src.slice(0, i).split('\n').length - 1;
    i++;
  }
  return k;
}

/* ---------- chú thích tiếng Việt cho từng file ---------- */
const FILE_VN = {
  '0-config.js': ['Cấu hình chung', 'Các thông số của trò chơi và máy quay.'],
  '3y6-ben.js': ['Khu phố Bến 07', 'Bãi xe, quầy cà phê, tủ trưng bày, mặt đường cũ và biên khu phố mẫu.'],
  'head.html': ['Phần đầu trang', 'Tiêu đề trang, font chữ và toàn bộ CSS: kiểu chữ HUD, menu, các màn hình (gara, cửa hàng, lưu game...), nút cảm ứng trên điện thoại và cách chúng ẩn/hiện theo lúc đi bộ hay lái xe.'],
  'body.html': ['Khung trang (DOM)', 'Các phần tử HTML của game: canvas 3D #game, lớp vẽ 2D #ovl phía trên, HUD (tiền, sao truy nã, đồng hồ, bản đồ nhỏ), màn hình chính, menu tạm dừng, gara, cửa hàng, ô lưu game, thông tin game, và các nút bấm cảm ứng.'],
  '1-core.js': ['Lõi thế giới', 'Hàm tiện ích chung, sinh thành phố (đường, khu, nhà) bằng số ngẫu nhiên cố định, lưới va chạm, đồ thị đường cho xe và GPS, tạo xe và vật lý lái xe, hỏng xe từng phần, lật xe, người đi đường và cảm xúc của họ, hạt hiệu ứng (khói, lửa, máu), vết trên đất.'],
  '1a-gialam.js': ['Dữ liệu độ cao Gia Lâm', 'Bảng độ cao thật của Gia Lâm (sông Đuống, bãi, đê), nén thành chuỗi base64. Tự sinh bằng tools/make-gialam.py, không sửa tay.'],
  '1a-towns.js': ['Dữ liệu thị trấn thật', 'Đường và nhà của Trâu Quỳ, Bát Tràng lấy từ OpenStreetMap (© OpenStreetMap contributors). Tự sinh bằng tools/make-towns.py, không sửa tay.'],
  '1b-land.js': ['Đất liền phía tây (Gia Lâm)', 'Đường đất liền, đại lộ Đông Tây, thị trấn thật, ổ zombie, căn cứ quân đội, trụ sở công an, bãi tranh chấp, bãi xe Trẻ Trâu, địa hình, làng, ruộng, cây, va chạm núi/sông, nối đường đất liền vào đồ thị để xe AI chạy được.'],
  '1c-east.js': ['Khu đô thị mới phía đông', 'Lưới đường riêng, tòa tháp kính, siêu thị, cảng container, 2 cầu. Sinh sau thành phố cũ bằng bộ số ngẫu nhiên riêng để thành phố cũ không đổi.'],
  '2-game.js': ['Luật chơi chính', 'Đồng hồ ngày đêm, AI lái xe (bám xe trước, nhường đường, ngã tư, vượt, tay lái lụa, tìm đường khi kẹt), người chơi đi bộ và lái xe, truy nã, sinh xe/người, nhiệm vụ, tương tác, lưu game, thời tiết, và hàm update() chạy mỗi khung hình.'],
  '3a8-phanchieu.js': ['Ảnh toàn cảnh để phản chiếu', 'Vẽ nhà, cây, cửa sổ và đèn quanh camera thành ảnh nhỏ cho thân xe và kính.'],
  '3a7-den.js': ['Ánh đèn đường', 'Bản đồ ánh đèn quanh người chơi, bóng đổ mềm, cân nắng.'],
  '3a5-pho.js': ['Phản chiếu và tải phố', 'Bộ nhớ mô hình và ảnh phản chiếu lân cận.'],
  '3a6-probedata.js': ['Three.js', 'Bản nén, xem tools/probe/scene.js.'],
  '3a-gl.js': ['Engine WebGL2', 'Bộ máy vẽ 3D tự viết: toán ma trận, dựng hình học, shader (ánh sáng, bóng đổ, đường ướt, đèn rọi), vẽ hàng loạt (instancing), hậu kỳ (bloom, chỉnh màu), ảnh bề mặt thật.'],
  '3a3-troi.js': ['Bầu trời: mây, mặt trời, trăng, sao, sét', 'Mây 3D vẽ dần vào một tấm ảnh cả vòm trời; mặt trời, trăng có ảnh thật và tuần trăng, sao thật, dải Ngân Hà, sét, sao băng, sao chổi, cực quang; bóng mây trên mặt đất.'],
  '3a4-trangdata.js': ['Ảnh mặt trăng thật (NASA)', 'Sinh tự động bằng tools/make-trang.py.'],
  '3a2-hieuung.js': ['Nước, bóng khuất góc, tia nắng', 'Hiệu ứng lớn: nước biển có sóng, phản chiếu, bọt; bóng tối ở góc khuất; tia nắng xuyên qua cây và nhà.'],
  '3g-texhd.js': ['Dữ liệu ảnh bề mặt nét gấp đôi', 'Ảnh Poly Haven 1024 điểm cho mức CAO. Tự sinh bằng tools/make-texhd.py, không sửa tay.'],
  '3p2-nhamoi.js': ['Tám kiểu nhà phố dựng bằng code', 'Nhà kính, tập thể, kiểu Pháp, cấp bốn, khách sạn mini, gạch mộc, tân cổ điển, đang xây.'],
  '3h2-xemoi.js': ['Xe bán tải và xe tải', 'Dựng xe bán tải, ba kiểu xe tải, và tỉ lệ chúng chạy trên phố.'],
  '3w2-phukien.js': ['Phụ kiện người đi phố', 'Khẩu trang, kính, mũ, tai nghe, ba lô, túi: chọn theo từng người, vẽ gắn vào đầu, lưng, tay.'],
  '3g-texdata.js': ['Dữ liệu ảnh bề mặt', '16 ảnh texture CC0 của Poly Haven (nhựa đường, gạch, cỏ, gỗ, cửa cuốn...) nhúng dạng WebP. Tự sinh bằng tools/make-textures.py, không sửa tay.'],
  '3b-scene.js': ['Cảnh tĩnh', 'Texture mặt tiền nhà, atlas hình nhỏ (khói, lửa, vòng...), biển hiệu, dựng toàn bộ nhà cửa đường xá thành từng khối (chunk) để chỉ vẽ phần nhìn thấy, cây cối.'],
  '3f-land.js': ['Mesh đất liền', 'Dựng hình 3D cho đất liền: địa hình, sông, đê, ruộng, đường, cầu, nhà làng, căn cứ quân đội, trụ sở công an, nhà phố thị trấn thật, bãi tranh chấp, ổ zombie.'],
  '6zb-csgt.js': ['Cảnh sát giao thông', 'CSGT đi mô tô trắng (bồ câu) thỉnh thoảng đuổi theo tốp Trẻ Trâu: còi, đèn nháy, hô dừng xe, bắt xe chạy chậm (người giơ tay, rồi bị đưa đi).'],
  '3o4-zomdata.js': ['Dữ liệu zombie chân thực', 'Ba mẫu zombie có da, quần áo và khuôn mặt chi tiết (martinezequielgorno trên Sketchfab, CC BY 4.0) đã đặt lên khung xương của game; sinh tự động bằng tools/make-zombie.js, không sửa tay.'],
  '3o-people.js': ['Dữ liệu người chân thực', '8 người quét 3D thật (Renderpeople, CC BY 4.0) đã đặt lên khung xương của game: lưới, ảnh da và áo quần, mặt nạ để nhuộm màu áo. Sinh tự động bằng tools/make-people.js. Không sửa tay.'],
  '3o2-matdata.js': ['Dữ liệu mặt nét và vân vải', 'Mặt, tóc, tay của 8 người cắt từ ảnh quét 8192 điểm, và ba loại vân vải. Sinh tự động bằng tools/make-people.js. Không sửa tay.'],
  '3o3-aohd.js': ['Dữ liệu quần áo nét gấp đôi', 'Ảnh quần áo 2048 điểm mỗi người, chỉ tải ở mức CAO. Sinh tự động bằng tools/make-people.js. Không sửa tay.'],
  '3w0-patterns.js': ['Rập quần áo', 'Các mặt vải lấy từ từng mẫu quét, tạo bằng tools/make-tailoring.js.'],
  '3w1-tailor.js': ['Lớp trang phục', 'Tách trang phục thân trên và dưới, khâu mép và tính độ rủ theo hoạt động.'],
  '3w-people.js': ['Vẽ người chân thực', 'Vẽ người quét 3D với da mềm theo xương, nhuộm màu áo quần, và cho họ sống động: chuyển dáng mượt, thở, nhìn quanh, uống nước, ăn, hút thuốc, nấu bếp, ngồi chân chạm đất, tay nắm ghi-đông xe máy.'],
  '3y-toc9x.js': ['Tóc nhuộm kiểu 9X', 'Người dùng yêu cầu: băng Trẻ Trâu tạo hình kiểu nhóm nhạc 9X. Đo đúng cái đầu của từng mẫu người rồi mọc tóc nhiều tầng, mái chéo che mắt, gáy dài; thêm khăn cổ, thắt lưng đinh, dây xích.'],
  '3x-leafdata.js': ['Dữ liệu ảnh lá', 'Ảnh lá cây, cỏ, bụi (Poly Haven, CC0), sinh tự động bằng tools/make-foliage.py. Không sửa tay.'],
  '3y-propdata.js': ['Dữ liệu đồ vật ngoài phố', 'Mô hình và ảnh quét từ đồ thật (Poly Haven, CC0), sinh tự động bằng tools/make-props.js. Không sửa tay.'],
  '3y-props.js': ['Đồ vật ngoài phố', 'Đặt và vẽ cục nóng điều hòa, chậu cây, thùng rác, tủ điện, ghế nhựa...; mái hiên, biển hiệu, ống nước, bồn nước trên nhà.'],
  '3x-plants.js': ['Cây cỏ như thật', 'Tán cây bằng thẻ lá ảnh thật, thông, dừa, cỏ mọc quanh chỗ đứng, đung đưa theo gió, nắng xuyên qua lá.'],
  '1j-hill.js': ['Đi trên núi', 'Người dùng yêu cầu: xe leo dốc núi thật. Độ cao mặt núi đúng như đang vẽ, dốc kéo xe lại, dốc quá thì bánh trượt, qua đỉnh nhanh thì xe bay lên.'],
  '6zr-tiendo.js': ['Thanh tiến độ nhiệm vụ', 'Ô ở góc phải: hồi mấy, nhiệm vụ mấy, đang ở bước nào, được bao nhiêu phần trăm. Các ô nhiệm vụ tự thu gọn sau vài giây (gonTick).'],
  '6zs-capdo.js': ['Cấp độ và kỹ năng', 'Làm gì cũng được kinh nghiệm; lên cấp được điểm để học kỹ năng lái xe, đánh nhau, buôn bán.'],
  '6zt-hangngay.js': ['Việc hằng ngày', 'Mỗi ngày 3 việc nhỏ có thưởng tiền, kinh nghiệm và chuỗi ngày liền.'],
  '6zu-khumoi.js': ['Khu biệt thự và khu tâm linh', 'Khu biệt thự Vườn Sao, chùa Tĩnh Tâm: nhà cửa, người, thắp hương, thỉnh chuông, bể bơi'],
  '6zv-quandoi.js': ['Thao trường quân đội', 'Sân duyệt, trường bắn, vượt vật cản, nhà ăn; một ngày của bộ đội; thi bắn bia, chào cờ'],
  '6zw-bietthu.js': ['Biệt thự của anh', 'Mua biệt thự Vườn Sao: các phòng, cửa, gara riêng, tủ súng, đàn em gác cổng, lưu nhà đã mua'],
  '6zx-nhapngu.js': ['Nhập ngũ', 'Lều tuyển quân, quân phục, quân công, quân hàm, đi đều, gác đêm, dẹp băng, lưu'],
  '6zy-noithat.js': ['Đồ bày trong biệt thự', 'Tranh, đèn, bể cá, bàn bi-a: mua, vẽ, trò chơi bi-a (bi lăn, băng, lỗ, đối thủ, tính điểm)'],
  '6zm2-tiem.js': ['Thêm nhà và tiệm vào được', '8 nhà dân nữa, phòng gym, thêm quán net, tiệm tóc, quán phở'],
  '6zz-thuyen.js': ['Đi thuyền', 'Ca nô, thuyền câu, bến tàu, lái trên biển, rương kho báu ngoài đảo nhỏ'],
  '6zz2b-bangtin.js': ['Bảng tin', 'Người dân đăng bài về việc người chơi vừa làm, bình luận, thả tim, trả lời'],
  '6zz2-dienthoai.js': ['Điện thoại', 'Danh bạ, tin nhắn, gọi taxi: xe tới đón, chở đi, trả tiền'],
  '6zz3-story5.js': ['Cảnh quay và cốt truyện Hồi 5', 'Hệ thống cảnh quay như phim; NV17–NV20: đảo nhỏ, đuổi ca nô, sổ hàng ở cảng, trận cuối'],
  '3w1-mocap.js': ['Chuyển động Bến 07', 'Dữ liệu khớp từ năm đoạn ghi hình chuyển động DeepMimic, dùng để đi, chạy và ra đòn.'],
  '3w2-gait.js': ['Dáng đứng, đi, chạy', 'Đứng thẳng hai chân, bước đi, chạy và chạy nhanh theo góc khớp đo từ người thật, bàn chân không trượt'],
  '3w3-zombie.js': ['Vẽ zombie', 'Mỗi con một dáng đi: giơ tay, buông thõng một tay, kéo lê chân; vết thương ướt, mắt đỏ phát sáng ban đêm'],
  '3w3-kieudi.js': ['Kiểu đi riêng', 'Người già còng lưng chống gậy, dân anh chị nghênh ngang, lính đi thẳng, người say loạng choạng, trẻ con nhảy chân sáo'],
  '6zz4-chuthich.js': ['Chú thích bản đồ', 'Bảng ghi tên từng biểu tượng nhỏ trên bản đồ lớn, bấm vào để tới chỗ gần nhất'],
  '6zz5-phohon.js': ['Phố có hồn và dấu vết', 'Lá rơi, bướm, đom đóm, chó mèo, cầu vồng; vết đạn, dấu chân, vết bánh xe, xe dính bùn và rửa xe'],
  '6zz6-sontuong.js': ['Sơn tường giành phố', 'Mỗi khu có 4 bức tường, xịt đủ tên băng lên cả 4 thì khu đó đổi chủ; băng khác quay lại sơn đè'],
  '6zz7-sukien.js': ['Sự kiện trên phố', 'Đám cưới, tan trường, cháy nhà có xe cứu hỏa; người chơi tham gia bằng phím G'],
  '6zz8-duyetbinh.js': ['Lễ duyệt binh', 'Khối lính đi đều, đội cờ, xe bọc thép, xe tăng, trực thăng trên đại lộ, có chế độ xem như phim'],
  '6zz9-cuutro.js': ['Cứu trợ bão lũ', 'Lái xe tải phát hàng ở 3 điểm rồi đi ca nô đón dân trên nóc nhà ngập'],
  '6zza-duadem.js': ['Đua xe đêm và cảnh bắt người', 'Cuộc đua trái phép, công an vây bắt, dẫn từng người lên xe rồi chạy đi khuất'],
  '6zzb-tongchien.js': ['Đại chiến toàn thành phố', 'Ba giai đoạn: chiếm khu, giữ khu, đánh trụ sở; phố có chốt chặn và xe cháy'],
  '6zzd-rung.js': ['Rừng nguyên sinh', 'Cây rừng, thú rừng, tám sinh vật truyền thuyết và sổ tay rừng'],
  '6zze-phochoi.js': ['Phố đèn đỏ, phố ẩm thực, bar ngoài trời', 'Lùi nhà vào trong, vỉa hè rộng bày bàn ghế, quán xá, đèn neon và người trong phố'],
  '6zzc-daidich.js': ['Đại dịch zombie nhiều ngày', 'Ngày cứu dân, nhặt vật tư, dựng rào; đêm giữ chốt; đêm cuối gặp zombie chúa'],
  '3k-rig.js': ['Dữ liệu người 3D', 'Mô hình người có khung xương và các động tác thật (đi, chạy, đứng, ngắm súng, chém, đấm, ngã, ngồi xe...) của bộ Quaternius (CC0), sinh tự động bằng tools/make-rig.js. Không sửa tay.'],
  '3l-body.js': ['Người 3D chuyển động thật', 'Đọc động tác từ 3k-rig.js, trộn các động tác (đi/chạy theo tốc độ, súng/đao ở nửa người trên), tính chỗ từng khúc xương rồi vẽ từng mảnh thân; gắn đầu, mặt, tóc, mũ, súng, đao vào xương.'],
  '3c-dyn.js': ['Model động', 'Dựng xe (thân cong, kính, đèn, bánh), xe hỏng, cửa xe, người (thân, tay chân, mặt, quần áo, cảm xúc), vật phẩm; mỗi khung hình gom xe, người, hạt hiệu ứng, đánh dấu để vẽ.'],
  '3h-vehicles2.js': ['Xe theo ảnh anh gửi', '4 ô tô (GT đen, siêu xe đỏ, siêu xe tím, sedan trắng độ) và 5 xe máy dựng đúng kích thước thật, không logo; thêm sedan hạng sang, SUV gầm cao, 2 xe tay ga theo code anh gửi; chỗ ngồi người lái/người sau.'],
  '3d-view.js': ['Camera và khung hình', 'Camera (gần, xa, trên cao, thứ nhất), ánh sáng theo giờ, bóng mặt trời, mưa, phản chiếu đường ướt, đèn động, hậu kỳ, hàm render() vẽ một khung hình, lớp 2D (nhãn, tâm ngắm), khởi động renderer.'],
  '3e-maps.js': ['Bản đồ', 'Bản đồ nhỏ xoay theo hướng nhìn và bản đồ lớn phóng to/kéo được (đường, nhà, địa bàn băng, cửa hàng, vòng truy nã...).'],
  '5-net.js': ['Chơi online', 'Chơi cùng bạn qua phòng của Claude artifact: thấy nhau, bắn nhau, đua xe online.'],
  '6-combat.js': ['Chiến đấu', 'Vũ khí (súng, đao kiếm, chai bia), nhặt đồ, ngắm theo chuột, bắn, ném chai, đi bộ tìm đường cho NPC, cảnh sát đi bộ, zombie, Đêm Zombie.'],
  '6b-allies.js': ['Đồng đội và lính', 'Kho vũ khí, rủ đồng đội, "bộ não" quyết định việc làm (đánh, theo, hồi máu, lấy súng), núp và né đạn, ngồi xe cùng người chơi, lính căn cứ quân đội.'],
  '6c-gangs.js': ['Băng đảng', 'Ba băng (Hắc Long, Rắn Lục, Hổ Vàng): sinh nhóm, ai đánh ai, bị trúng đạn/chém, cảnh sát đột kích, xe tuần của băng, vẽ.'],
  '6d-cars.js': ['Gara và đua xe', 'Gara sơn, mâm, độ máy, cất xe; đường đua đêm, kỷ lục, xe bóng mờ lần chạy tốt nhất.'],
  '6e-zombies.js': ['Zombie ban đêm', 'Zombie xuất hiện 19:00–5:00, nghe tiếng súng; thùng tiếp tế thả dù và rào chắn của Đêm Zombie.'],
  '6f-hq.js': ['Trụ sở băng', 'Trụ sở trên bản đồ, gia nhập/rời băng, thuê đàn em, bạn/thù, người canh trụ sở, lưu.'],
  '6g2-chuyenluu.js': ['Chuyển bản lưu', 'Đóng bản lưu thành mã để mang sang máy khác, đọc mã, gộp hai bản lưu'],
  '6g3-luumay.js': ['Lưu trong máy', 'Cất game vào máy để lần sau mở nhanh, mất mạng vẫn chơi được'],
  '6g-saves.js': ['Ô lưu game', '5 ô lưu riêng như GTA: lưu và tải game.'],
  '6h-info.js': ['Thông tin game và mã bí mật', 'Màn hình THÔNG TIN GAME (bối cảnh, nhân vật, cách chơi) và các chế độ ẩn gõ mã.'],
  '6i-brawl.js': ['Đại chiến băng đảng', 'Sự kiện 3 băng đánh nhau ở bãi tranh chấp: lái xe tới, chiến thuật (giữ hỏa lực, đánh sườn, xung kích, rút lui), tiếp viện, quân đội và công an dẹp loạn, ai giữ góc nào.'],
  '6j-turf.js': ['Địa bàn băng', 'Đại ca ở trụ sở, viện binh bằng xe, bắn từ xe, khu địa bàn (chiếm khu, tiền bảo kê, bị chiếm lại).'],
  '6k-ride.js': ['Đánh từ xe, xe đàn em', 'Người chơi bắn/chém từ xe; đoàn 3 xe đàn em: 1 người lái hộ xe người chơi, 2 xe đi trước/chặn hậu, ghim điểm thì xe trước dẫn đường; lệnh hộ tống, bám sau, tấn công.'],
  '6l-horde.js': ['Núi Xác Sống', 'Ổ zombie, zombie chúa, sự kiện zombie tấn công thành phố, nhiệm vụ đặt thuốc nổ phá hang, tổ lính trạm gác đi cùng.'],
  '6m-doors.js': ['Cửa xe, lên xuống xe', 'Cửa ô tô mở/đóng, người xuống xe lần lượt (van 16 chỗ cửa lùa), người chơi bước vào/ra, ngồi ghế phụ cho đàn em lái.'],
  '6n-bikers.js': ['Băng Trẻ Trâu', 'Băng xe máy: tốp xe chạy theo vết, quấy rối, ném chai, bãi xe ở Gia Lâm, đánh nhau với băng khác, gia nhập Trẻ Trâu, khiêu khích quanh đại chiến, bốc đầu, lạng lách.'],
  '6o-wanted.js': ['Sao truy nã kiểu GTA', 'Độ nóng theo tội, sao, người dân báo công an, vòng tìm kiếm, cắt đuôi, chốt chặn đường từ 4 sao.'],
  '6p-cover.js': ['Núp', 'Người chơi núp sau tường hoặc xe, trượt dọc, ló ra bắn, giảm sát thương khi núp.'],
  '6q-shops.js': ['Cửa hàng', 'Tiệm súng và salon xe: danh sách hàng, mua súng/đạn/giáp, mua xe giao ngay tại cửa, vẽ biển và biểu tượng bản đồ.'],
  '6r-seasons.js': ['Mùa và lịch sinh hoạt', 'Bốn mùa (thời tiết, nhiệt độ, quần áo, nồm ẩm, gió mùa) và nhịp phố trong ngày (giờ cao điểm, đêm vắng).'],
  '6s-fire.js': ['Khói lửa cháy nổ', 'Vụ nổ (chớp sáng, quả cầu lửa, khói theo gió, tàn lửa, mảnh vỡ cháy), xe cháy trước khi nổ, xác xe cháy tiếp rồi âm ỉ, ánh lửa chập chờn.'],
  '6v-bossjobs.js': ['Việc từ đại ca', 'Ở trụ sở băng mình nhận việc đại ca giao: chở hàng, đánh úp, hộ tống, thu bảo kê; xong được tiền và uy tín.'],
  '6w-ranks.js': ['Cấp bậc trong băng', 'Uy tín kiếm được trong băng cho cấp bậc từ Đàn em tới Phó đại ca; cấp càng cao càng nhiều quyền lợi; rời băng là mất hết.'],
  '1d-south.js': ['Miền Cảnh Đẹp phía nam', 'Vùng đất mới phía nam thành phố, nối bằng 2 cầu vượt biển: lưới đường riêng, 10 cảnh đẹp Việt Nam và thế giới (ruộng bậc thang, Hồ Gươm, Chùa Một Cột, Cầu Vàng, Hạ Long, kim tự tháp, tháp sắt, đấu trường, tháp đồng hồ, tượng nữ thần), quảng trường cho khách du lịch, bãi biển, đảo đá, thuyền buồm.'],
  '1e-north.js': ['Miền Thiên Nhiên phía bắc', 'Vùng đất mới phía bắc thành phố, nối bằng 2 cầu vượt biển: lưới đường riêng và 6 kiểu địa hình (đầm lầy rừng ngập mặn, rừng tre có thác nước, hẻm núi đá đỏ, rừng thông quanh hồ, núi tuyết, núi lửa có dung nham), mỗi vùng một quảng trường ngắm cảnh; tuyết trơn, nhiệt độ theo vùng.'],
  '1f-merge.js': ['Gộp bản đồ thành một khối', 'Người dùng yêu cầu: thành phố, Gia Lâm, khu đông, miền nam, miền bắc liền nhau thành một khối đất. Lấp các eo biển cũ bằng đất cỏ, làm đường khung chạy vòng quanh thành phố, nối mọi đầu đường của các vùng vào đường khung; cầu cũ thành đường thường; sông thành phố chảy tiếp qua đất mới, có 2 cầu nhỏ.'],
  '1g-belt.js': ['Cung đường xuyên miền', 'Người dùng yêu cầu: mở cung đường xuyên map qua nhiều loại địa hình như video lái xe. Dải đất mới phía đông, một con đường uốn lượn từ bắc xuống nam qua đèo tuyết, rừng thông, hẻm núi đỏ, đồi xanh, sa mạc, đường ven biển; mọi đường phía đông có nhánh nối vào.'],
  '3z-xedata.js': ['Dữ liệu 36 mẫu xe thật', 'Sinh bằng tools/make-xe.py từ mẫu Sketchfab (CC BY): thân, kính, đèn, bánh, cửa, nội thất, ảnh sơn'],
  '3z2-xethat.js': ['Xe thật và khoang lái', 'Dựng 36 mẫu xe, cửa mở, bánh lăn, đèn sáng; ghế ngồi, vô-lăng, đồng hồ, trần xe, mắt nhìn theo từng ghế'],
  '3u5-guongnha.js': ['Gương trong phòng', 'Gương ở phòng trọ, tiệm tóc, phòng tập, tiệm áo soi thấy cả phòng và chính người chơi.'],
  '3y3-noithat.js': ['Bút vẽ nội thất', 'Vẽ đồ đạc bo tròn, tranh, vải, đồ quét từ đồ thật; dựng phòng khi người chơi tới gần.'],
  '3y3-noithatdata.js': ['Dữ liệu đồ nội thất quét', 'Đồ quét 3D của Poly Haven (CC0) kèm ảnh. Sinh tự động bằng tools/make-noithat.js. Không sửa tay.'],
  '3y4-tranhnha.js': ['Tranh và hoa văn trong nhà', 'Tranh, lịch, báo cũ, thảm, sàn gỗ, nhãn hộp... tự vẽ bằng code.'],
  '3y5-baixe.js': ['Bãi đỗ xe và tranh tường', 'Bãi xe có bồn cây, đèn hai nhánh, mái tôn, chòi vé, rào chắn; tường hông nhà ngoài phố có quảng cáo sơn tay và tranh tường'],
  '6zzz4-dodac.js': ['Đồ đạc trong nhà', 'Giường, sofa, bếp, bàn thờ, quầy, kệ hàng, máy tập, dàn máy net...'],
  '6zzz6-thienvan.js': ['Hiện tượng trên trời', 'Lịch và diễn biến của 10 hiện tượng: mưa sao băng, sao chổi, nhật thực, nguyệt thực, siêu trăng, cực quang...; sổ ngắm trời, người đi đường dừng lại xem.'],
  '3z3-thanthudata.js': ['Dữ liệu hình mười loài thần thú', 'Sinh tự động bằng tools/make-thanthu.js: rồng, phượng, chim Lạc, kỳ lân, ngựa sắt, hổ, voi, cá chép nặn bằng code; cá voi, rùa từ Sketchfab (CC BY). Không sửa tay.'],
  '1g2-tutien.js': ['Cõi Tu Tiên: đất và đường', 'Hòn đảo tu tiên ngoài biển và Đại lộ Thông Thiên 5 làn mỗi chiều: bờ biển, đường, nhà, cây, đá, tường chắn.'],
  '3z4-chieudata.js': ['Thư viện hiệu ứng Eteru VFX', 'Sinh tự động bằng tools/make-chieu.js: 5.064 hiệu ứng pháp thuật (Apache 2.0) kèm Three.js. Chỉ tải khi cần.'],
  '3z5-chieu.js': ['Phát hiệu ứng pháp thuật', 'Cầu nối giữa game và thư viện: phát, dừng, dựng sẵn, giới hạn số hiệu ứng cùng lúc.'],
  '3z6-tutien.js': ['Vẽ Cõi Tu Tiên', 'Nhà mái cong, tháp chín tầng, núi đá, đảo bay, thác, vườn đào; áo tu tiên; người cưỡi kiếm, đạn phép, cột linh mạch.'],
  '6zzz9-tutien.js': ['Pháp thuật và ba tông môn', 'Thi pháp, học 5.064 chiêu, ba phái tranh linh mạch, gia nhập và lên chức, sáu nhà trên đảo; cờ pháo hoa, sét, nổ trong thành phố.'],
  '6zzza-giaothoa.js': ['Hai cõi gặp nhau', 'Tông môn đánh vào phố, băng đảng đánh ra đảo; chợ hai cõi, linh thạch, đột phá; môn đồ đi dạo trong phố.'],
  '6zzz8-phivu.js': ['Phi vụ tiệm vàng', 'Do thám, chọn người, cướp, chạy trốn, chia tiền'],
  '6zzz7-thanthu.js': ['Thần thú đêm giông', 'Mười loài bay giữa sấm chớp, hiện ngẫu nhiên từng đợt, hoặc cả mười loài cùng ra một lúc và chơi với nhau trên trời.'],
  '6zzz5-noithatnha.js': ['Bày đồ cho từng loại nhà', 'Nhà dân, tiệm, quán cà phê, salon xe, phòng trọ, biệt thự, căn cứ băng.'],
  '3u4-camnha.js': ['Camera trong nhà', 'Camera bám sát sau lưng khi ở trong phòng, không chui qua tường, tự nhìn cao lên khi sát tường'],
  '3u3-mat.js': ['Mắt thật', 'Góc nhìn thứ nhất đặt ở đúng đầu nhân vật, tay cầm súng, vô lăng, ghi-đông thật'],
  '3u2-guong.js': ['Gương chiếu hậu', 'Tìm mặt gương trong từng mẫu xe, vẽ lại cảnh phía sau bằng camera thứ hai rồi dán lên gương'],
  '6zzj-tauhoa.js': ['Tàu hỏa', 'Đường ray vòng quanh thành phố, bốn ga, gác chắn, hầm, cầu sắt, phố đường tàu; ngồi tàu, leo nóc, lái tàu'],
  '6zzk-lehoi.js': ['Lễ hội Việt', 'Sân đình và lịch lễ hội: hội làng, chọi trâu, rước đèn Trung thu, đấu vật, đua thuyền rồng; khung trò chơi nhỏ dùng chung'],
  '6zzl-hangdong.js': ['Hang Thần Kim Quy', 'Núi đá vôi khổng lồ đi thẳng vào trong: thạch nhũ, sông ngầm, hang dơi pha lê, đền cổ, câu đố bốn linh vật, bẫy và báu vật'],
  '6zzm-chonoi.js': ['Chợ nổi và làng chài', 'Cầu gỗ ra sàn chợ trên vịnh: ghe trái cây, bún, cà phê, nhà bè, lồng cá, vựa cá, nhà hàng bè, trò câu cá và sổ cá'],
  '6zzn-bautroi.js': ['Bầu trời', 'Khinh khí cầu, dù lượn (8 vòng mây, bia đáp), cáp treo qua vịnh lên Đỉnh Ngọc, album 10 cảnh nhìn từ trên cao, nhìn xa hơn khi bay cao'],
  '6zzo2-dangvukhi.js': ['Dáng vũ khí', 'Mọi vũ khí vẽ đúng cỡ đời thật, hai tay cầm đúng chỗ'],
  '6zzo-vukhi.js': ['Kho vũ khí', '24 vũ khí mới (súng, đồ cầm tay, đồ ném, hạng nặng), kính ngắm, lửa, khói, túi vũ khí'],
  '6zzr-maunguoi.js': ['Máu trên người', 'Trúng đạn thì máu thấm áo, chảy thành vệt, nhỏ giọt theo đường chạy'],
  '6zzs-vothuat.js': ['Võ tay không', 'Chuỗi đấm đá, đỡ đòn, đỡ đúng nhịp thì quật ngã; địch cũng biết lấy đà và đỡ'],
  '6zzt-zombiedem.js': ['Zombie đêm', 'Càng khuya càng mạnh; loại săn đêm nhảy vồ, loại hú gọi bầy; đèn pha làm chói; đêm trăng máu'],
  '6zzu-quanao.js': ['Quần áo và ngoại hình', 'Tiệm quần áo, tiệm tóc: mặc thử, mua, đồ khóa phải làm được việc mới mở, thay đồ để cắt đuôi công an.'],
  '6zzv-leotreo.js': ['Leo trèo', 'Leo tường lên mái nhà, chạy nhảy qua các mái, leo xuống, nhảy rào, rơi thì đau, thùng đồ trên mái.'],
  '6zzw-chedo.js': ['Chế đồ', 'Nhặt vải, sắt vụn, cồn, linh kiện rồi chế băng gạc, bom xăng, bẫy đinh, loa nhử zombie.'],
  '6zzx-modau.js': ['Mở đầu', 'Cảnh mở màn: phim, đánh người đòi nợ, rượt đuổi, tiệm Chú Sáu.'],
  '6zzy-hanhtrinh.js': ['Hành trình', '5 chặng mục tiêu, món nợ, mở khóa cửa hàng và bảng giá của cả game (ECO).'],
  '6zzz-kethu.js': ['Kẻ thù nhớ mặt', 'Bốn kẻ thù có tên nhớ từng lần đụng độ, quay lại mạnh hơn, trận cuối thì thu phục hoặc đuổi đi.'],
  '6zzz1-bienco.js': ['Việc làm có biến cố', 'Bảy chuyện bất ngờ giữa lúc làm việc, mỗi chuyện vài cách xử lý.'],
  '6zzz2-phongtro.js': ['Phòng trọ đầu đời', 'Phòng trọ của người chơi: ngủ, nấu mì, thay đồ và sửa dần qua 5 kiểu.'],
  '6zzz3-xomlang.js': ['Tình làng nghĩa xóm', 'Hàng xóm quanh phòng trọ nhớ anh tốt hay xấu: giúp việc, được cơm, được báo tin, quậy thì bị đóng cửa.'],
  '6zzq-dasung.js': ['Bắn súng đã tay', 'Súng giật, băng đạn và nạp đạn, trúng đầu, trúng chân, chớp lửa, khói nòng, tiếng súng nhiều lớp'],
  '6zzp-chuyenma.js': ['Chuyện ma Xóm Cũ', 'Xóm hoang ở rìa nam: năm bí ẩn ban đêm (nến trong nhà hoang, đốm lửa nghĩa địa, cây đa gọi tên, người xin đi nhờ, chuyến xe số 0), đoạn kết ở giếng, sổ tay trong điện thoại'],
  '6zzi-trongcancu.js': ['Trong nhà căn cứ băng', 'Sảnh, quầy bar, phòng bài, kho súng, phòng đại ca; người trong nhà, phá két, đánh ba cây'],
  '6zzf-cancu.js': ['Căn cứ các băng', 'Bốn tòa nhà căn cứ có sân, tường, cổng, đàn em tụ tập; bãi xe Trẻ Trâu mở rộng'],
  '6zzg-lenxe.js': ['Lên xe, xuống xe, cướp xe', 'Từng bước như thật: nắm cửa, bước vào, ngồi xuống, đóng cửa; vắt chân qua yên, đội mũ bảo hiểm; kéo tài xế ra'],
  '6zzh-tiengpo.js': ['Tiếng máy từng loại xe', 'Số máy, vòng tua, độ rè, tiếng rít của từng loại xe, tất cả tạo bằng code'],
  '1m-tocdo.js': ['Tốc độ người thật', 'Đi 6 km/giờ, chạy 25 km/giờ, có lấy đà và hãm lại, chạy lâu thì mệt và thở dốc, nhảy cao nửa mét, trèo qua nắp capo xe'],
  '1h-island.js': ['Đảo', 'Người dùng yêu cầu: bản đồ là một hòn đảo như các game thế giới mở lớn, bờ biển tự nhiên, các vùng hòa vào nhau. Một đường bờ biển cong lượn bao quanh mọi vùng (mũi đất, vịnh, đảo nhỏ, vịnh Hạ Long), đất mới quanh các vùng: dãy núi Gia Lâm chạy tiếp ra góc tây bắc và bán đảo tây nam, thấp dần về đất bằng, bãi cát sát biển; tường biển theo bờ, rừng thông trên sườn núi.'],
  '3s-elev.js': ['Mesh tầng đường', 'Dựng hình cầu vượt thành phố (mặt đường nhựa có vạch, lan can, tường dốc hai đầu, mặt dưới tối, trụ và xà đỡ) và đường đèo lên núi với đài ngắm cảnh.'],
  '1i-elev.js': ['Tầng đường', 'Người dùng yêu cầu: phân tầng đường đi, lên cầu xuống cầu, đường đèo lên núi. Vật lý vẫn phẳng, mỗi xe và người mang thêm độ cao mặt đường dưới chân (ez). Đường trên cao là các dải điểm có độ cao; ai đứng được trên dải cao nhất có thể bước lên, dưới gầm thì vẫn ở mặt đất; trên cao có lan can giữ lại, dưới chân dốc là tường. Cầu vịnh Hạ Long dốc lên, nhịp giữa cao vượt biển, 2 tháp dây văng.'],
  '3r-island.js': ['Vẽ đảo', 'Dựng hình 3D đất mới của đảo từ lưới độ cao: bãi cát dốc xuống biển, cỏ, núi (rừng, đá, tuyết trên đỉnh cao), ô 80 ở chỗ trống và ô 40 chỗ giáp Gia Lâm cho khớp; cây thông đứng trên sườn núi.'],
  '3q-merge.js': ['Vẽ đất gộp', 'Dựng hình 3D phần đất lấp eo biển: cỏ, bờ kè đá sông, bờ biển ngoài, đường khung (nhựa, vạch giữa, vạch mép, cả đường chéo), ngã ba ngã tư, 2 cầu nhỏ qua sông. Và cung đường xuyên miền: nền từng cảnh, bờ biển, đường uốn lượn liền một dải, lan can thép, cồn cát, hồ.'],
  '3j-north.js': ['Vẽ Miền Thiên Nhiên', 'Dựng hình 3D miền bắc: nền theo từng vùng, đường, cầu, quảng trường, cây đước, nhà sàn, tre, vách đá và thác, núi đỏ, vòm đá, xương rồng, hồ, cầu gỗ, nhà gỗ, núi tuyết, núi lửa, dòng dung nham; tuyết rơi, khói núi lửa, bụi nước ở thác.'],
  '3i-south.js': ['Vẽ Miền Cảnh Đẹp', 'Dựng hình 3D miền nam: nền cỏ, bãi cát, sa mạc, đường, cầu vượt biển dây văng, quảng trường có biển tên, và từng công trình cảnh đẹp.'],
  '6zc-regjobs.js': ['Người giao việc ở mọi miền, cảnh đẹp rải khắp bản đồ', '7 người giao việc ở miền nam, miền bắc, khu đông, Gia Lâm (chở khách tham quan, kỳ quan kịp giờ, tiếp tế trạm rừng, cứu hộ, giao hàng cảng, chở gốm, chở rau), mỗi việc là các điểm dừng có giờ; thêm tháp chuông, đình làng cây đa, vòng quay.'],
  '3p-vnhouse.js': ['Dữ liệu nhà phố Việt Nam (tự sinh)', '15 mẫu nhà ống Việt Nam low-poly của rimichama (Sketchfab, CC BY 4.0): vật liệu màu, đỉnh, tam giác. Sinh bằng tools/make-vnhouse.py, không sửa tay.'],
  '3m-kit.js': ['Dữ liệu mô hình xe và nhà (tự sinh)', 'Các mô hình 3D CC0 của bộ Low Poly City Kit: vị trí đỉnh, vật liệu, tam giác, mã hóa base64. Sinh bằng tools/make-kit.js, không sửa tay.'],
  '3n-kitmesh.js': ['Dựng xe và nhà từ mô hình CC0', 'Giải mã mô hình, đặt vào game: xe thường (thân nhuộm màu, kính trong, đèn), nhà phố, tháp, nhà thị trấn, nhà làng theo lô và hướng mặt tiền; cửa sổ sáng ban đêm.'],
  '6za-carshot.js': ['NPC trong xe bị bắn', 'Tài xế ô tô hay người lái xe máy ngoài đường bị bắn trúng xe thì phản ứng ngẫu nhiên: phóng đi, lạng lách, cúi rạp, giơ tay, nhảy ra chạy, xuống xe giận dữ, hoặc văng khỏi xe máy.'],
  '6z-capture.js': ['Băng đảng chiếm điểm cảnh đẹp', 'Mỗi cảnh đẹp là một điểm chiếm. Thỉnh thoảng một băng kéo đoàn 2–3 xe từ trụ sở xuống chiếm điểm; ở gần thì đánh thật với người canh, ở xa thì tự phân thắng thua. Người chơi trong băng đứng giữ điểm 6 giây để chiếm, điểm của băng có tiền định kỳ, bị đánh thì có 90 giây để tới giữ.'],
  '6y-story.js': ['Cốt truyện: khung + Hồi 1', 'Khung cốt truyện (chuỗi nhiệm vụ, chơi liền mạch tự chơi lại khi thua, lời kết mỗi hồi, giờ và thời tiết riêng) và bốn nhiệm vụ Hồi 1: taxi chở Thảo, giữ tiệm Chú Sáu, chiếm gara làm căn cứ, xe van cứu người ở bệnh viện. Phụ đề lời thoại, lưu tiến độ.'],
  '6zd-story2.js': ['Cốt truyện Hồi 2 và Hồi 3', 'Tám nhiệm vụ trải khắp đảo: SUV ở bãi xe khu đông, đua Bé Na trên cung đường xuyên miền, xe thuốc từ núi tuyết, chọn băng đồng minh, bãi xe Trẻ Trâu và Tùng, giữ trụ sở công an, xe thép ở cảng với zombie chúa, xe buýt chạy qua cả đảo ra bãi biển. Màn lựa chọn, hai kết thúc.'],
  '6x-biz.js': ['Cơ sở làm ăn của băng', 'Quán karaoke, xưởng độ xe, kho hàng, tiệm cầm đồ: mua theo cấp bậc, tự làm ra tiền vào két, nâng cấp; băng khác tới phá thì phải giữ.'],
  '6u-phone.js': ['Gọi điện cho băng', 'Đã vào băng thì bấm L: một xe đàn em của băng lái tới, đi cùng anh, đánh băng khác đang đuổi anh, hết giờ thì về.'],
  '6t-lamps.js': ['Đèn xe', 'Đèn pha chiếu sáng mặt đường và tường ban đêm (xe mình và xe NPC gần), chùm sáng trong sương mưa, đèn phanh, đèn lùi.'],
  '4-ui.js': ['Giao diện, âm thanh, vòng lặp', 'Âm thanh (tiếng máy, súng, nổ, nhạc, tiếng phố), HUD, điều khiển bàn phím/chuột/cảm ứng, toàn màn hình, các màn hình menu, màn SỰ KIỆN, vòng lặp chính và khởi động game.'],
};

/* ---------- chú thích tiếng Việt cho từng mục: [file, một đoạn chữ trong dòng tiêu đề mục, chú thích] ---------- */
const SEC_VN = [
  ['3w1-tailor.js','Separate skinned tops and bottoms','Áo và quần có lưới riêng cùng bám theo bộ xương.'],
  ['3a8-phanchieu.js', 'Ảnh toàn cảnh cho phản chiếu', 'Vẽ từng cột ảnh từ khối nhà, cây và đèn quanh camera. Thân xe, kính và đường ướt đọc ảnh này nên không cần bộ vẽ thứ hai.'],
  ['3a7-den.js', 'Ánh đèn đường và cân sáng', 'Tính trước đèn đường chiếu xuống từng chỗ quanh camera để người, xe và tường đều sáng. Kèm công thức bóng đổ mềm và cân nắng với trời.'],
  ['3a5-pho.js', 'Chi tiết gần và phản chiếu môi trường', 'Giữ trên GPU những khu phố đang hiện trong cảnh, bóng và gương. Vẽ ảnh phản chiếu từ bốn hướng khi bật tùy chọn tương ứng.'],
  ['6g2-chuyenluu.js', 'packing', 'Đóng gói: gom bản lưu thành một đoạn mã ngắn, và đọc mã trở lại (lọc bỏ dữ liệu lạ).'],
  ['6g2-chuyenluu.js', 'merging', 'Gộp hai bản: mỗi phần giữ cái hơn: tiền lớn hơn, đủ xe, đủ truyện đã chơi.'],
  ['6g2-chuyenluu.js', 'putting a save in place', 'Thay bản lưu: cất bản cũ trước rồi mới ghi bản mới.'],
  ['6g2-chuyenluu.js', 'the screen', 'Màn hình chuyển bản lưu: sao chép mã, dán mã, so hai bản cạnh nhau.'],
  ['6g3-luumay.js', 'in a frame: IndexedDB', 'Trong khung claude.ai: cất file lớn vào kho của trình duyệt.'],
  ['6g3-luumay.js', 'on a page of our own: the service worker', 'Trên trang riêng: nhờ sw.js cất cả game, mất mạng vẫn mở được.'],
  ['6g3-luumay.js', 'what the player sees', 'Nút LƯU TRONG MÁY: cho biết đã cất được bao nhiêu.'],
  ['6zz2b-bangtin.js', 'noticing', 'Nhận ra chuyện mới: mỗi giây xem người chơi vừa làm gì để đăng bài.'],
  ['6zz2b-bangtin.js', 'the tab', 'Ngăn BẢNG TIN: vẽ bài đăng, bình luận, nút thích.'],
  ['6zz2b-bangtin.js', 'save', 'Lưu bảng tin: giữ lại các bài gần đây và lòng người trong phố.'],
  ['3z5-chieu.js', 'the state of the graphics card', 'Giữ nguyên trạng thái card đồ họa của game khi thư viện vẽ xen vào.'],
  ['3z5-chieu.js', 'one effect', 'Một hiệu ứng: tạo, phát, dừng, trả chỗ.'],
  ['3z5-chieu.js', 'every frame', 'Mỗi khung hình: thời gian, vị trí, ánh sáng, rồi vẽ.'],
  ['3z6-tutien.js', 'signs', 'Biển hiệu chữ vàng.'],
  ['3z6-tutien.js', 'houses', 'Nhà mái cong và tháp chín tầng.'],
  ['3z6-tutien.js', 'nature', 'Núi đá, cây đào, tùng, trúc.'],
  ['3z6-tutien.js', 'the avenue', 'Đại lộ 10 làn.'],
  ['3z6-tutien.js', 'the island', 'Hòn đảo.'],
  ['3z6-tutien.js', 'falling water', 'Thác nước và mây quanh núi.'],
  ['3z6-tutien.js', 'robes', 'Áo tu tiên: váy, áo choàng, tay áo rộng, tóc dài.'],
  ['3z6-tutien.js', 'the people of the island', 'Người trên đảo, kiếm bay, đạn phép, cột linh mạch.'],
  ['6zzz9-tutien.js', 'robes', 'Tám bộ áo.'],
  ['6zzz9-tutien.js', 'spells', 'Pháp thuật: bảng chiêu, tên tiếng Việt cho 5.064 chiêu, thi pháp, đòn trúng.'],
  ['6zzz9-tutien.js', 'the three sects', 'Ba tông môn: môn đồ, đánh nhau, tranh linh mạch, công trạng.'],
  ['6zzz9-tutien.js', 'the folk of the island', 'Dân trên đảo (chỉ để vẽ).'],
  ['6zzz9-tutien.js', 'every step', 'Mỗi bước: bậc thang, linh lực, áo, trận đánh.'],
  ['6zzz9-tutien.js', 'houses and leaders', 'Sáu nhà và ba chưởng môn: bảng mua bán, gia nhập.'],
  ['6zzz9-tutien.js', 'trying a spell', 'Xem thử chiêu trong Tàng Kinh Các.'],
  ['6zzz9-tutien.js', 'map, names', 'Bản đồ, tới thẳng đảo, lưu.'],
  ['6zzz9-tutien.js', 'effects of the library', 'Hiệu ứng trong thành phố.'],
  ['6zzza-giaothoa.js', 'the stall', 'Quầy chợ hai cõi: tìm chỗ đặt, giá cả, mua bán, đột phá.'],
  ['6zzza-giaothoa.js', 'the raids', 'Trận giữa hai cõi: kéo quân, công an tới, thắng thua, trả công, dọn dẹp.'],
  ['6zzza-giaothoa.js', 'map, saving', 'Bản đồ, nút trong SỰ KIỆN, lưu.'],
  ['6zzz8-phivu.js', 'the shops', 'Hai tiệm vàng: chỗ đặt tiệm, tủ kính, két sắt, camera.'],
  ['6zzz8-phivu.js', 'the people inside', 'Người trong tiệm: người bán, bảo vệ, khách: giơ tay, nằm xuống, chống cự.'],
  ['6zzz8-phivu.js', 'starting', 'Nhận phi vụ: từ tiệm hoặc gọi Tư Kính.'],
  ['6zzz8-phivu.js', 'the crew', 'Chọn người: tài xế, người canh cửa, người mở két và phần chia của họ.'],
  ['6zzz8-phivu.js', 'the robbery', 'Ra tay: vơ tủ kính, mở két, đồng hồ công an.'],
  ['6zzz8-phivu.js', 'the split', 'Chia tiền: chia đúng, thưởng thêm, hoặc ôm hết.'],
  ['6zzz8-phivu.js', 'save', 'Lưu phi vụ: nhớ số vụ đã làm và ai còn giận.'],
  ['3l-body.js', 'rig data', 'Dữ liệu khung xương: tên xương, phần nửa người trên, cách xoay thêm một xương (cử chỉ giơ tay, vẫy, gọi điện).'],
  ['3l-body.js', 'sampling and blending clips', 'Lấy tư thế của một động tác ở một thời điểm (nội suy giữa hai khung) và trộn nhiều động tác theo trọng số.'],
  ['3l-body.js', 'bones in place', 'Tính chỗ và hướng từng xương từ xương cha xuống, rồi đổi sang trục của game.'],
  ['6zb-csgt.js', 'drawing: flashing lights, what they shout', 'Vẽ đèn nháy đỏ/xanh của xe CSGT và câu hô "Dừng xe!" trên đầu xe.'],
  ['6zc-regjobs.js', 'landmarks spread over the map', 'Cảnh đẹp mới rải khắp bản đồ: tháp chuông 7 tầng, đình làng có cây đa ở Gia Lâm, vòng quay ở khu đông; tìm chỗ trống bên đường, đặt vật cản, dựng mesh.'],
  ['1h-island.js', 'the ring road', 'Đường vành đai quanh đảo: điểm khống chế nối thành đường cong mượt, từ đầu bắc đường xuyên miền qua chân núi phía bắc, đèo tây bắc, hẻm núi bờ tây, bán đảo, cầu vượt vịnh Hạ Long sang miền nam; nhánh tới cuối đại lộ và các cột đường miền bắc; đo khoảng cách tới đường để gọt núi, dựng nút và cạnh cho xe chạy, đèn đường.'],
  ['1i-elev.js', 'tầng đường', 'Lõi tầng đường: thêm đường trên cao (elevAdd), dò quanh một điểm (elevProbe), độ cao cao nhất/thấp nhất ở một chỗ, di chuyển theo đường (elevMove: lan can, tường dưới dốc, đứng hoặc rơi), xe trên dốc (elevVeh: dốc kéo lại, thân chúi theo đường), mọi người đi bộ mỗi khung hình (elevUpdate).'],
  ['1i-elev.js', 'cầu vượt thành phố', 'Hai cầu vượt bắc–nam đè lên Đại lộ Đông Tây ở 2 ngã tư lớn: đường ngang nối thẳng qua cầu (bỏ ngã tư và đèn giao thông bên dưới), đại lộ chui dưới gầm.'],
  ['1i-elev.js', 'đường đèo', 'Đường đèo: 5 khúc cua tay áo bo tròn leo dãy núi phía bắc từ đường vành đai lên đài ngắm cảnh trên đỉnh; độ cao theo độ dốc 12%; gọt/đắp mặt núi theo đường, bỏ cây trên đường, đèn đường; cắt tường núi trong dải đường; nút và cạnh đồ thị để xe NPC, đàn em và GPS đi lên đỉnh.'],
  ['3s-elev.js', 'đường đèo: mesh', 'Vẽ đường đèo (mặt nhựa, vạch, vai đường, lan can thép) và đài ngắm cảnh (sàn tròn, tường đá, chòi mái ngói, ghế, ống nhòm).'],
  ['3s-elev.js', 'cầu vượt: mesh', 'Vẽ từng đoạn cầu vượt theo độ cao: mặt đường, vạch, lan can, tường dốc, gầm cầu, trụ.'],
  ['1i-elev.js', 'cầu vịnh có dốc', 'Cầu vịnh của đường vành đai: dốc lên từ bờ tây, mặt cầu cao trên biển, đỉnh cầu giữa 2 tháp, dốc xuống bờ miền nam; độ cao gắn vào nút đường cho phần vẽ.'],
  ['1g-belt.js', 'the cross-map road', 'Sinh cung đường xuyên miền: 6 cảnh theo chiều bắc–nam, đường uốn lượn (cua to nhỏ theo từng cảnh, chuyển mượt), nút và cạnh cho xe chạy, nhánh nối từ các vùng, rải núi tuyết, thông, núi đỏ, xương rồng, đá, tre, dừa, cây, cồn cát, hồ tránh xa mặt đường.'],
  ['3q-merge.js', 'cross-map road mesh', 'Vẽ cung đường xuyên miền: nền từng cảnh, bờ biển ngoài, bãi cát, đường một dải liền có góc vát ở khúc cua, vạch kẻ, lan can thép, nhánh rẽ, cồn cát, hồ nước.'],
  ['3q-merge.js', 'merged land mesh', 'Vẽ đất lấp eo biển: nền cỏ từng ô, bờ kè đá dọc sông, bờ biển ngoài, đường và vạch kẻ theo từng đoạn, ngã tư, 2 cầu nhỏ qua sông.'],
  ['3l-body.js', 'box people (khối vuông)', 'Người dáng khối vuông (người dùng yêu cầu): đầu khối lập phương có mặt, tóc, mũ; thân 1 hộp; mỗi tay, mỗi chân 1 hộp gắn vào vai/hông nên vẫn đi, chạy, ngồi, ngắm, ngã theo khung xương.'],
  ['3l-body.js', 'models and calibration', 'Dựng mảnh thân cho từng xương và đo sẵn chỗ gắn đầu, súng, đao, váy; tìm lúc chém, lúc đấm, lúc ngã chạm đất trong động tác.'],
  ['3l-body.js', 'a person', 'Vẽ một người: chọn và trộn động tác theo dáng (đi, chạy, đứng, ngồi xe, ngã, cầm súng/đao), tô màu theo bộ đồ, gắn đầu, tóc, mũ, vũ khí.'],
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
  ['3h-vehicles2.js', "the user's three street vehicles", '3 dòng xe phố Việt Nam theo code Three.js anh gửi, dựng lại bằng engine game (không cần Three.js): sedan hạng sang, SUV gầm cao, xe tay ga bánh lớn và xe tay ga nhỏ.'],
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
  ['6k-ride.js', "orders for the team's cars", 'Lệnh cho xe đàn em: hộ tống, bám sau, tấn công.'],
  ['6k-ride.js', 'teammates in their own car', 'Đàn em có xe riêng chạy theo người chơi.'],
  ['6k-ride.js', 'the column: tracks, gaps', 'Đoàn xe: ghi vết bánh xe, đi theo vết, khoảng cách an toàn, quãng đường còn lại tới điểm ghim, xe dẫn đường và xe người chơi do đàn em lái.'],
  ['6k-ride.js', "the team's cars", 'Hai xe của đoàn: lên xe, chạy theo lệnh (hộ tống, bám sau, tấn công), độ xe, lập đoàn khi người chơi lên xe, xuống xe khi người chơi xuống.'],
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
  ['6v-bossjobs.js', 'việc từ đại ca', 'Việc từ đại ca: 4 việc (chở hàng, đánh úp, hộ tống, thu bảo kê), nút ở trụ sở, uy tín, vẽ tiệm và xe VIP.'],
  ['6w-ranks.js', 'cấp bậc trong băng', 'Cấp bậc: bảng cấp, tính cấp theo uy tín, quyền lợi từng cấp, cộng uy tín, lên cấp, chào theo cấp.'],
  ['3e-maps.js', 'the race track', 'Vẽ cả đường đua trên bản đồ: đoạn đã qua mờ, đoạn còn lại màu xanh, cột mốc đánh số.'],
  ['6l-horde.js', 'comes in from one side', 'Zombie tấn công đi vào từ một phía của thành phố: chọn phía, lối vào khuất tầm nhìn, nhóm zombie đi bộ vào.'],
  ['1e-north.js', 'the lookout squares', 'Sáu quảng trường ngắm cảnh bên đường, mỗi vùng địa hình một cái, khách du lịch đi dạo quanh.'],
  ['3j-north.js', 'each landscape', 'Dựng từng vùng: đầm lầy, rừng tre và thác, hẻm núi đỏ, rừng thông và hồ, núi tuyết, núi lửa.'],
  ['1d-south.js', 'a guarded car park beside a square (người dùng yêu cầu: bãi trông coi trước mỗi khu)', 'Bãi trông coi cạnh quảng trường: dài 200 dọc đường, sâu bằng quảng trường, đặt bên nào còn trống; ghi phía có đường (face).'],
  ['6z-capture.js', 'the car parks (người dùng yêu cầu: bãi trông coi trước mỗi khu, chia đều quanh bản đồ)', 'Các bãi trông coi khắp 4 phía bản đồ: cạnh quảng trường miền nam/bắc, tìm thêm ở khu đông và Gia Lâm; chòi gác, ô đỗ, xe của khách.'],
  ['3j-north.js', 'live effects: snowfall amount, the volcano\'s smoke, spray at the waterfall', 'Hiệu ứng sống: tuyết rơi ở núi tuyết, khói núi lửa, tàn lửa dung nham, bụi nước ở chân thác.'],
  ['1d-south.js', 'the sights', 'Danh sách 10 cảnh đẹp: tên, chỗ đứng, quảng trường bên đường, khối va chạm.'],
  ['3n-kitmesh.js', 'decoding', 'Giải mã dữ liệu mô hình và hàm thêm tam giác vào lưới của game (pháp tuyến theo từng tam giác).'],
  ['3n-kitmesh.js', 'cars', 'Xe thường từ mô hình CC0: thân nhuộm màu theo xe, kính trong để thấy người, đèn trước/sau, nóc xe cho đèn công an.'],
  ['3n-kitmesh.js', 'buildings', 'Nhà từ mô hình CC0: chọn mẫu theo tỉ lệ cao/rộng, đặt vừa lô theo hướng mặt tiền, đổi màu tường và mái, cửa sổ sáng ban đêm.'],
  ['6za-carshot.js', 'reactions', 'Các kiểu phản ứng và trọng số (ô tô / xe máy), lời thoại, bốc kiểu ngẫu nhiên, phản ứng khi xe bị bắn, cho tài xế xuống xe, người văng khỏi xe máy.'],
  ['6za-carshot.js', 'driving while reacting', 'Lái khi đang phản ứng: lạng lách, phanh dừng, cúi/giơ tay rồi phóng đi hoặc chạy tiếp, xuống xe; dựng xe máy đổ; vẽ lời thoại trên xe.'],
  ['6z-capture.js', 'a spot on a lane (city, east side or the south roads), out of sight', 'Tìm chỗ trên làn đường (cả đường miền nam) khuất tầm nhìn để đặt xe.'],
  ['6z-capture.js', 'a convoy: 2–3 cars of one gang driving to a point', 'Tạo đoàn xe của băng chở người đi chiếm điểm; chọn băng và điểm tiếp theo.'],
  ['6z-capture.js', 'the point changes hands', 'Điểm đổi chủ: thưởng tiền, uy tín, thông báo; người thắng ở lại canh.'],
  ['6z-capture.js', 'the guards on a held point (only near the camera)', 'Người canh điểm: chỉ sinh khi camera ở gần, đi xa thì biến mất.'],
  ['6z-capture.js', 'each frame', 'Mỗi khung hình: gửi đoàn xe mới, xe chạy, kẹt thì nhảy tới, tới nơi thì xuống đánh, phân thắng thua, tiền định kỳ, giờ giữ điểm.'],
  ['6z-capture.js', 'the player takes a point for their gang', 'Người chơi đứng giữ điểm 6 giây để chiếm cho băng mình; dòng mục tiêu.'],
  ['6z-capture.js', 'drawing', 'Vẽ vòng điểm chiếm và ngôi sao màu băng (3D), tên trên đầu, đoàn xe trên bản đồ nhỏ và lớn.'],
  ['6ze-voice.js', 'ai giọng gì', 'Chọn chất giọng cho từng người: nam, nữ, già, trẻ, dân anh chị, công an, Trẻ Trâu; mỗi người cao thấp khác nhau một chút.'],
  ['6ze-voice.js', 'mở gói tiếng: Opus → WebM (mọi trình duyệt, iPhone), không được thì Ogg', 'Gói tiếng nén sẵn trong file dữ liệu được bọc lại thành file WebM hoặc Ogg để trình duyệt giải nén.'],
  ['6ze-voice.js', 'lượt nói', 'Đông người thì nói theo lượt: ai được nói, ai phải im, tiếng nào nhỏ lại; phát tiếng, chỉnh trái phải và to nhỏ theo khoảng cách.'],
  ['6ze-voice.js', 'ai nói gì', 'Câu thoại trên đầu người, kêu đau, lời cốt truyện, bầy Trẻ Trâu thay nhau hú.'],
  ['6zd-story2.js', 'helpers of Hồi 2–3', 'Hàm chung: chỗ đặt xe trên đường, đưa về gara, SUV gia cố, zombie ở mọi ngã tư khuất tầm nhìn, đàn zombie trên đường, zombie chúa, tới nơi, người đi theo, xe AI, các đợt zombie.'],
  ['6zd-story2.js', 'a choice', 'Màn lựa chọn (nút hoặc phím 1–4) cho NV8 và NV9.'],
  ['6zd-story2.js', 'NV5', 'NV5: bãi xe siêu thị khu đông, ngồi trong SUV nối dây 8 giây, lái về gara gia cố.'],
  ['6zd-story2.js', 'NV6', 'NV6: đua Bé Na trên cung đường xuyên miền, mốc vòng vàng, đàn zombie trên đường.'],
  ['6zd-story2.js', 'NV7', 'NV7: trạm y tế núi tuyết, xe van chở thuốc, Trẻ Trâu đuổi đánh, tên trộm giật thùng thuốc.'],
  ['6zd-story2.js', 'NV8', 'NV8: gặp đại ca 3 trụ sở, chọn băng đồng minh, băng bị từ chối tới đánh gara.'],
  ['6zd-story2.js', 'NV9', 'NV9: đánh bãi xe Trẻ Trâu ở Gia Lâm, Tùng Bốc Đầu đầu hàng, tha hay hạ.'],
  ['6zd-story2.js', 'NV10', 'NV10: trụ sở công an không bị truy nã, giữ 3 đợt zombie cùng Đại úy Khánh.'],
  ['6zd-story2.js', 'NV11', 'NV11: siêu xe tới cảng, giữ vòng quanh xe thép 12 giây, zombie chúa, chở huyết thanh về.'],
  ['6zd-story2.js', 'NV12', 'NV12: xe buýt chạy qua cả đảo theo các mốc (đại lộ, Gia Lâm, ven biển tây, cầu vịnh, bãi biển), sự kiện theo lựa chọn.'],
  ['6zd-story2.js', 'the endings', 'Hai kết thúc: trọn vẹn (đủ người, có Bé Na, tha Tùng) hoặc thường.'],
  ['6y-story.js', 'state, people, places', 'Trạng thái truyện, ngoại hình nhân vật, chỗ gara Chú Sáu (số ngẫu nhiên riêng), căn cứ.'],
  ['6y-story.js', 'subtitle box', 'Hộp phụ đề: xếp hàng các câu thoại, hiện từng câu.'],
  ['6y-story.js', 'people and zombies', 'Tạo người của truyện (lính có cờ story), zombie của truyện, chỗ zombie xuất hiện khuất tầm nhìn, xe, dọn dẹp.'],
  ['6y-story.js', 'start, update, win', 'Bắt đầu nhiệm vụ (khóa đêm), cập nhật, thắng (tự sang nhiệm vụ sau), thua, phần kết Hồi 1.'],
  ['6y-story.js', 'NV1', 'NV1: taxi chở Thảo từ cảng, thanh bình tĩnh, 2 chốt công an, zombie đầu tiên trên đường.'],
  ['6y-story.js', 'NV2', 'NV2: Thảo bị cắn, Chú Sáu cầm súng, dựng 4 rào, giữ tiệm qua 3 đợt zombie.'],
  ['6y-story.js', 'NV3', 'NV3: lái xe Chú Sáu tới gara rìa thành phố, dọn zombie, dựng rào 4 chỗ: thành căn cứ.'],
  ['6y-story.js', 'NV4', 'NV4: xe van tới bệnh viện, 12 người chạy ra lên xe, chở về gara, hết Hồi 1.'],
  ['6y-story.js', 'story screen', 'Màn hình CỐT TRUYỆN trong menu tạm dừng: nút chơi liền mạch, danh sách nhiệm vụ theo hồi, khóa/mở, chơi, bỏ.'],
  ['6y-story.js', 'drawing', 'Vẽ: vòng chỗ dựng rào, vòng và nhãn căn cứ, biểu tượng ngôi nhà trên bản đồ, chấm trên bản đồ nhỏ.'],
  ['6x-biz.js', 'cơ sở làm ăn', '4 cơ sở và chỗ đặt (số ngẫu nhiên riêng), mua, thu tiền, nâng cấp, lưu, mất khi rời băng.'],
  ['6x-biz.js', 'the screen', 'Màn hình cơ sở: mở, đóng, dựng nút mua / thu tiền / nâng cấp.'],
  ['6x-biz.js', 'each frame', 'Mỗi khung hình: tiền vào két, băng khác tới phá cơ sở, thắng thua, dòng mục tiêu.'],
  ['6x-biz.js', 'drawing', 'Vẽ: vòng và sao trước cửa, nhãn tên và tiền trong két, biểu tượng $ trên bản đồ.'],
  ['6u-phone.js', 'gọi điện cho băng', 'Gọi điện cho băng: lý do không gọi được, gọi xe đàn em, đàn em đi theo rồi về, dòng mục tiêu, nút menu, bản đồ.'],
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
    return { id: `f${fi}s${si}`, title, note, from: s + 1, to: e, body, fns, gfx: GFX_FILES.has(f) || (si > 0 && GFX_SEC.test(title)) };
  });
  // hàm vẽ nằm ngoài mục vẽ (file không phải file đồ họa): tách riêng cho file đồ họa
  const extra = [];
  if (!GFX_FILES.has(f) && !f.endsWith('.html')) for (const sc of secs) if (!sc.gfx) for (const [name, ln] of sc.fns) if (GFX_FN.test(name)) {
    const e = fnEnd(lines, ln - 1);
    extra.push({ id: `f${fi}x${ln}`, title: 'function ' + name, note: FN_VN[name] || '', from: ln, to: e + 1, body: lines.slice(ln - 1, e + 1).join('\n'), fns: [[name, ln]], gfx: true });
  }
  books.push({ f, fi, vn: FILE_VN[f] || [f, ''], lines: lines.length, secs, data, extra, raw: lines });
});

const css = `
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#14161a;color:#e6e6e6}
a{color:#7cc4ff;text-decoration:none}a:hover{text-decoration:underline}
#side{position:fixed;top:0;left:0;bottom:0;width:300px;overflow:auto;background:#1b1e24;border-right:1px solid #2c313a;padding:12px}
#side h1{font-size:17px;margin:4px 0 8px;color:#ffb23e}#q{width:100%;padding:8px;border-radius:6px;border:1px solid #3a404b;background:#101216;color:#eee;margin-bottom:10px}
#side .fl{display:block;padding:3px 0;font-weight:600}#side .sl{display:block;padding:1px 0 1px 14px;font-size:13px;color:#aab4c0}
#main{margin-left:300px;padding:20px 28px 80px;max-width:1300px}
.intro{background:#1d2129;border:1px solid #2c313a;border-radius:10px;padding:14px 18px;margin-bottom:24px}
.part{margin:46px 0 6px;padding:16px 20px;background:#3a2a10;border-radius:12px;border:2px solid #ffb23e}.part h2{margin:0;color:#ffb23e;font-size:24px}.part p{margin:6px 0 0}
.fnv{margin:4px 0 6px;padding-left:20px;font-size:14px;color:#dfe6ee}.fnv li{margin:2px 0}.fnv code{color:#ffd28a;background:#2a2418;padding:0 5px;border-radius:4px;margin-right:4px}
.tag{display:inline-block;background:#6d3bd1;color:#fff;font-size:11px;padding:1px 7px;border-radius:9px;vertical-align:middle;margin-left:6px}
#side .pl{display:block;margin:12px 0 4px;padding:6px 8px;background:#3a2a10;border-radius:6px;color:#ffb23e;font-weight:700;font-size:13.5px}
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
const INTRO_COMMON = `<ul>
<li><b>Ô màu cam</b>: mỗi file, kèm chú thích tiếng Việt file đó làm gì.</li>
<li><b>Tiêu đề xanh lá</b>: từng mục trong file (một đoạn code cùng một việc). Dòng chữ xám bên cạnh là tên mục gốc trong code; ô xanh là chú thích tiếng Việt. Mục có nhãn <span class="tag">ĐỒ HỌA</span> là phần vẽ hình.</li>
<li><b>Danh sách hàm</b> dưới mỗi mục: tên hàm và số dòng. Bấm <b>"Xem code"</b> để mở code của mục đó (có đánh số dòng, tô màu: <span class="c">chú thích</span>, <span class="s">chuỗi chữ</span>, <span class="k">từ khóa</span>, <span class="n">số</span>).</li>
<li>Chú thích nhỏ bên trong code (dòng bắt đầu bằng <code>//</code> hoặc <code>/* */</code>) viết bằng tiếng Anh, giải thích từng đoạn chi tiết.</li>
<li>Ô <b>Tìm</b> bên trái lọc theo tên hàm, chú thích, hoặc chữ trong code (gõ từ 3 ký tự).</li>
</ul>
<p><b>Đơn vị</b>: 1 đơn vị = 10 cm. Bản đồ dùng (x, y); trong 3D là (x, z), trục Y hướng lên.</p>
<p><button id="openAll">Mở hết code</button> <button id="closeAll">Đóng hết</button> (mở hết thì trang sẽ rất dài)</p>`;
// parts: [{ name, note, files: [{ b, secs }] }]
function renderBook(out, title, introHtml, parts) {
  let side = `<h1>Phố Không Ngủ 3D<br><small style="color:#aab4c0;font-weight:400;font-size:13px">${esc(title)} · ${now}</small></h1><input id="q" placeholder="Tìm (tên hàm, chữ trong code, chú thích...)">`;
  let main = `<div class="intro">${introHtml}</div>`;
  let nf = 0, nl = 0, nfn = 0;
  let gi = 0;
  parts.forEach((pt, pi) => {
    side += `<a class="pl" href="#p${pi}">${esc(pt.name)}</a>`;
    main += `<div class="part" id="p${pi}"><h2>${esc(pt.name)}</h2><p>${pt.note}</p></div>`;
    for (const { b, secs, sub } of pt.files) {
      if (!secs.length) continue;
      nf++; const fid = `${out.key}f${b.fi}_${gi++}`;
      side += `<a class="fl" href="#${fid}">${esc(b.f)} · ${esc(b.vn[0])}</a>`;
      main += `<div class="file" id="${fid}" data-f="${b.fi}"><h2><span class="fn">${esc(b.f)}</span> · ${esc(b.vn[0])}</h2><p>${esc(sub || b.vn[1])}</p><p style="color:#8893a0;font-size:13px">${b.lines.toLocaleString('vi-VN')} dòng cả file · ${secs.length} mục ở đây</p></div>`;
      for (const s of secs) {
        nl += s.to - s.from + 1; nfn += s.fns.length;
        if (secs.length > 1 || !b.f.endsWith('.html')) side += `<a class="sl" href="#${s.id}">${esc(s.note ? s.note.split(':')[0].split('.')[0].slice(0, 48) : s.title.slice(0, 48))}</a>`;
        const lines = highlight(s.body).split('\n').map(l => `<span class="l">${l || ' '}</span>`).join('');
        const key = (s.title + ' ' + s.note + ' ' + s.fns.map(x => x[0]).join(' ') + ' ' + b.f + ' ' + b.vn[0] + (s.gfx ? ' đồ họa' : '')).toLowerCase();
        const head = s.note ? `${esc(s.note.split(':')[0].split('.')[0])} <span class="en">(${esc(s.title)})</span>` : esc(s.title);
        const tag = s.gfx && out.tagGfx ? ' <span class="tag">ĐỒ HỌA</span>' : '';
        main += `<div class="sec" id="${s.id}" data-f="${b.fi}" data-k="${esc(key).replace(/"/g, '&quot;')}">
<h3>${head}${tag}</h3>${s.note ? `<div class="note">${esc(s.note)}</div>` : ''}
${s.fns.some(x => FN_VN[x[0]]) && out.fnNotes ? `<ul class="fnv">${s.fns.filter(x => FN_VN[x[0]]).map(x => `<li><code>${esc(x[0])}</code> ${esc(FN_VN[x[0]])}</li>`).join('')}</ul>` : ''}
<div class="fns">Dòng ${s.from}–${s.to}${s.fns.length ? ` · ${s.fns.length} hàm: ` + s.fns.map(x => `<code>${esc(x[0])} <span style="color:#6b7684">:${x[1]}</span></code>`).join('') : ''}</div>
<details><summary>Xem code (${(s.to - s.from + 1).toLocaleString('vi-VN')} dòng)</summary><pre style="--start:${s.from - 1}">${lines}</pre></details></div>`;
      }
    }
  });
  main = main.replace('{{STATS}}', `${nf} file, ${nl.toLocaleString('vi-VN')} dòng, ${nfn.toLocaleString('vi-VN')} hàm`);
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Phố Không Ngủ 3D</title><style>${css}</style></head>
<body><nav id="side">${side}</nav><main id="main">${main}</main><script>${js}</script></body></html>`;
  fs.mkdirSync(path.dirname(out.path), { recursive: true });
  fs.writeFileSync(out.path, html);
  console.log(`OK  ${path.relative(ROOT, out.path)}  ${(html.length / 1024).toFixed(0)} KB · ${nf} file · ${nl} dòng · ${nfn} hàm`);
}
const gfxBooks = books.filter(b => GFX_FILES.has(b.f)), logicBooks = books.filter(b => !GFX_FILES.has(b.f));
const PART_GFX = 'Phần 1 · ĐỒ HỌA (vẽ hình 3D, bản đồ, hiệu ứng)';
const PART_LOGIC = 'Phần 2 · LOGIC GAME (thế giới, luật chơi, AI, vật lý, âm thanh, giao diện)';
const GFX_NOTE = 'Engine WebGL2 tự viết, texture, nhà cửa đường xá, model xe và người, camera, ánh sáng, bóng đổ, mưa, hậu kỳ, bản đồ, đèn xe. Phần này chỉ <b>đọc</b> trạng thái game để vẽ, không thay đổi luật chơi.';
const LOGIC_NOTE = 'Sinh thế giới, vật lý, AI, người chơi, chiến đấu, băng đảng, sự kiện, âm thanh, giao diện và vòng lặp. Mục có nhãn <span class="tag">ĐỒ HỌA</span> trong phần này là đoạn vẽ nằm chung file (cũng có trong file đồ họa riêng).';
// 1) toàn bộ code, chia 2 phần
renderBook({ path: OUT, key: 'a', tagGfx: true }, 'Toàn bộ code',
  `<h1 style="margin-top:0;color:#ffb23e">Toàn bộ code game Phố Không Ngủ 3D</h1>
<p>File này gom <b>toàn bộ code</b> trong thư mục <code>src/</code> ({{STATS}}), chia làm 2 phần: <b>${esc(PART_GFX)}</b> và <b>${esc(PART_LOGIC)}</b>. Trong mỗi phần, file xếp theo thứ tự <code>build.js</code> ghép thành game. Phần đồ họa cũng có file riêng: <code>docs/do-hoa.html</code>.</p>${INTRO_COMMON}
<p><b>Cách game chạy</b>: mọi file JS dùng chung một phạm vi toàn cục. Mỗi khung hình, <code>update()</code> (2-game.js) chạy luật chơi, rồi <code>render()</code> (3d-view.js) vẽ hình. <code>1-*</code> sinh thế giới và vật lý, <code>3*</code> là phần vẽ 3D, <code>5-net.js</code> chơi online, <code>6*</code> là các tính năng, <code>4-ui.js</code> là giao diện, âm thanh và vòng lặp chính.</p>
<p><b>Biến toàn cục hay gặp</b>: <code>G</code> trạng thái game, <code>P</code> người chơi, <code>vehicles</code> các xe, <code>peds</code> người đi đường, <code>cops</code> cảnh sát, <code>zombies</code>, <code>mates</code> đồng đội, <code>soldiers</code> lính, <code>gangers</code> người của băng, <code>CAM</code> camera, <code>IN</code> điều khiển, <code>R3</code> trạng thái vẽ.</p>`,
  [{ name: PART_GFX, note: GFX_NOTE, files: gfxBooks.map(b => ({ b, secs: b.secs })) },
   { name: PART_LOGIC, note: LOGIC_NOTE, files: logicBooks.map(b => ({ b, secs: b.secs })) }]);
// 2) chỉ phần đồ họa
renderBook({ path: OUT_GFX, key: 'g', tagGfx: false }, 'Phần đồ họa',
  `<h1 style="margin-top:0;color:#ffb23e">Phần đồ họa của Phố Không Ngủ 3D</h1>
<p>File này tách riêng <b>code đồ họa</b> ({{STATS}}): mọi thứ dùng để <b>vẽ hình</b> lên màn hình. Code luật chơi xem ở <code>docs/toan-bo-code.html</code>.</p>
<p><b>Đồ họa chạy thế nào</b>: mỗi khung hình, <code>render()</code> (3d-view.js) đặt camera và ánh sáng theo giờ, gom đèn động (lửa, nổ, còi cảnh sát, đèn xe), vẽ bóng mặt trời, rồi vẽ theo thứ tự: nhà cửa → mặt đất → biển hiệu → xe, người, hạt hiệu ứng → bầu trời → kính xe trong suốt → mưa → hậu kỳ (bloom, chỉnh màu) → lớp 2D (nhãn, tâm ngắm, bản đồ). Engine tự viết bằng WebGL2, không dùng thư viện.</p>
<p><b>Thứ tự đọc gợi ý</b>: 3a-gl.js (engine, shader) → 3b-scene.js (texture, thành phố) → 3c-dyn.js (xe, người, hạt) → 3d-view.js (camera, khung hình) → 3e-maps.js (bản đồ). <b>Biến hay gặp</b>: <code>R3</code> trạng thái vẽ (ma trận, ánh sáng, đèn), <code>VM</code> model xe, <code>PM</code> model người, <code>QB</code> các lô hình phẳng (decal, billboard, tia), <code>AT</code> ô trong atlas hình nhỏ, <code>GFX</code> mức đồ họa.</p>${INTRO_COMMON}`,
  [{ name: '1 · Các file đồ họa', note: GFX_NOTE, files: gfxBooks.map(b => ({ b, secs: b.secs })) },
   { name: '2 · Phần vẽ nằm trong các file khác', note: 'Những mục vẽ và hàm vẽ nằm chung file với luật chơi (người, băng đảng, sự kiện, cửa hàng, bản đồ...), tách ra đây để đọc liền một mạch.',
     files: logicBooks.map(b => ({ b, secs: [...b.secs.filter((s, si) => si > 0 && s.gfx), ...b.extra], sub: 'Phần vẽ trong file này. ' + b.vn[1] })) }]);
const missing = books.flatMap(b => b.secs.filter((s, si) => !s.note && si > 0).map(s => b.f + ': ' + s.title)).concat(books.flatMap(b => b.extra.filter(x => !x.note).map(x => b.f + ': ' + x.title)));
if (missing.length) console.log('Mục chưa có chú thích tiếng Việt:\n  ' + missing.join('\n  '));

// 3) code dựng xe và NPC (người dùng yêu cầu)
function pickItems(list) {
  // list: [file, 'sec' | 'decl', tên mục (một đoạn chữ) hoặc tên khai báo, chú thích (cho decl)]
  const groups = [];
  for (const [f, kind, key, note] of list) {
    const b = books.find(x => x.f === f); if (!b) continue;
    let sec = null;
    if (kind === 'head') sec = b.secs[0];
    else if (kind === 'sec') sec = b.secs.find((x, si) => si > 0 && x.title.includes(key));
    else {
      const k = b.raw.findIndex(l => new RegExp('^(?:const|let|function)\\s+' + key + '\\b').test(l)); if (k < 0) { console.log('không thấy', f, key); continue; }
      const e = declEnd(b.raw, k), body = b.raw.slice(k, e + 1).join('\n'), fns = [];
      b.raw.slice(k, e + 1).forEach((l, j) => { const m = l.match(/^(?:async )?function\s+([\w$]+)/); if (m) fns.push([m[1], k + j + 1]); });
      sec = { id: `c${b.fi}d${k}`, title: (/^function/.test(b.raw[k]) ? 'function ' : 'const ') + key, note: note || FN_VN[key] || '', from: k + 1, to: e + 1, body, fns };
    }
    if (!sec) { console.log('không thấy mục', f, key); continue; }
    if (kind === 'sec' || kind === 'head') sec = Object.assign({}, sec, { id: 'c' + sec.id, note: note || sec.note });
    const last = groups[groups.length - 1];
    if (last && last.b === b) last.secs.push(sec); else groups.push({ b, secs: [sec], sub: ' ' });
  }
  return groups;
}
renderBook({ path: OUT_CAST, key: 'c', tagGfx: false, fnNotes: true }, 'Code dựng xe và NPC',
  `<h1 style="margin-top:0;color:#ffb23e">Code dựng xe và NPC</h1>
<p>File này gom code <b>dựng hình xe</b> và <b>dựng người (NPC, người chơi, zombie)</b> ({{STATS}}). Mọi model đều dựng bằng code (không có file 3D bên ngoài): ghép các khối hộp, ống, mặt cắt cong, rồi tô màu. Dưới mỗi mục có danh sách <b>hàm chính kèm chú thích tiếng Việt</b>.</p>
<p><b>Xe được dựng thế nào</b>: lúc khởi động, <code>buildVehicleModels()</code> gọi từng hàm dựng (<code>buildCar</code>, <code>buildMinibus</code>, <code>vehicleBuilders</code>...). Mỗi hàm vẽ vào 4 lớp: <code>P</code> sơn (nhuộm theo màu xe), <code>T</code> viền/chi tiết, <code>LF</code> đèn trước, <code>LR</code> đèn sau; bánh xe riêng. Thân xe cong là các <b>mặt cắt</b> <code>[x, y dưới, y trên, nửa bề ngang, bo góc...]</code> nối dọc thân (<code>bodyLoft</code>). Trong game, <code>makeVehicle()</code> tạo một chiếc xe và chọn dáng theo <code>VMODELS</code>; mỗi khung hình <code>drawWorldDynamic()</code> vẽ nó.</p>
<p><b>Người được dựng thế nào</b>: <code>buildPeopleModels()</code> dựng sẵn từng bộ phận trắng (thân, đầu, tay, chân, tóc, giày, mặt...) bằng <code>loft</code> (ống tròn) và <code>blob</code> (khối elip). Mỗi khung hình, <code>person(look, x, z, góc, dáng, ...)</code> đặt các bộ phận vào đúng chỗ theo dáng đi/chạy/ngồi/ngã và nhuộm màu theo <code>look</code> (áo, quần, da, tóc). Người cao khoảng 18,7 đơn vị (1 đơn vị = 10 cm).</p>
<p><b>Tọa độ trong model</b>: trục +X là phía trước, +Y lên trên, +Z bên phải.</p>${INTRO_COMMON}`,
  [{ name: 'Phần 1 · Công cụ dựng hình dùng chung', note: 'Bộ dựng hình học trong engine: hộp, tam giác, ống, mặt phẳng... Mọi model xe và người đều dùng.', files: pickItems([
      ['3a-gl.js', 'sec', 'geometry builder', 'Bộ dựng hình học (Geo): hộp, tam giác, tứ giác, ống, mặt phẳng, ghi vào mảng đỉnh tự lớn dần.'],
    ]) },
   { name: 'Phần 2 · Dựng xe', note: 'Thông số xe, các hàm dựng từng loại xe, xe theo ảnh anh gửi, móp méo, cửa, kính trong, và phần vẽ xe mỗi khung hình.', files: pickItems([
      ['0-config.js', 'decl', 'VDEF', 'Thông số từng loại xe: dài L, rộng W, tốc độ tối đa, tăng tốc, phanh, bẻ lái, độ bám, nặng, máu, tốc độ chạy thường.'],
      ['1-core.js', 'decl', 'CAR_COLORS', 'Bảng màu ô tô ngẫu nhiên.'],
      ['1-core.js', 'decl', 'MOTO_COLORS', 'Bảng màu xe máy.'],
      ['1-core.js', 'decl', 'makeVehicle'],
      ['1-core.js', 'decl', 'VMODELS', 'Mỗi loại xe có những dáng nào (chọn theo số xe để cố định).'],
      ['3c-dyn.js', 'sec', 'detailed body styles', 'Dáng xe chi tiết: công cụ thân cong, bánh xe, siêu xe, GT, xe tay ga cao cấp.'],
      ['3c-dyn.js', 'sec', 'everyday cars', 'Xe thường: sedan, taxi, cảnh sát, hatchback, SUV, van 16 chỗ, xe buýt.'],
      ['3c-dyn.js', 'sec', 'damage meshes', 'Xe hỏng: thân móp từng vùng, kính nứt.'],
      ['3c-dyn.js', 'sec', 'doors that open', 'Cửa mở được, kính trong thấy người bên trong, và hàm dựng tất cả model xe.'],
      ['3h-vehicles2.js', 'head', '', 'Đầu file xe theo ảnh: màu mặc định từng mẫu (MODEL_COLOR), chỗ ngồi người lái/người sau trên xe máy (MOTO_RIDE), công cụ đĩa tròn, đa giác, cabin kính, bánh ô tô chi tiết, cùm phanh.'],
      ['3h-vehicles2.js', 'sec', 'black wide-body GT'],
      ['3h-vehicles2.js', 'sec', 'red mid-engine'],
      ['3h-vehicles2.js', 'sec', 'purple wedge'],
      ['3h-vehicles2.js', 'sec', 'white sedan'],
      ['3h-vehicles2.js', 'sec', 'bikes'],
      ['3h-vehicles2.js', 'sec', "the user's three street vehicles"],
      ['3c-dyn.js', 'decl', 'carWheels'],
      ['3c-dyn.js', 'decl', 'drawDoors3'],
      ['3c-dyn.js', 'decl', 'vanRiders'],
      ['3c-dyn.js', 'decl', 'drvLook'],
      ['3c-dyn.js', 'decl', 'drawVanRiders3'],
      ['3c-dyn.js', 'decl', 'drawWorldDynamic'],
    ]) },
   { name: 'Phần 3 · Dựng người (NPC, người chơi, zombie)', note: 'Bộ phận người, bộ đồ theo ảnh, hàm vẽ một người person(), và cách chọn diện mạo cho người đi đường, băng đảng, Trẻ Trâu.', files: pickItems([
      ['3c-dyn.js', 'sec', 'articulated people', 'Người có khớp: công cụ ống/khối, bộ phận, bộ đồ FITS, dựng bộ phận lúc khởi động, cầm vũ khí, tay chân, và hàm person() vẽ một người.'],
      ['1-core.js', 'decl', 'makeLook'],
      ['6r-seasons.js', 'decl', 'seasonLook'],
      ['6n-bikers.js', 'decl', 'bikerLook'],
      ['6f-hq.js', 'decl', 'gangLookFor'],
    ]) }]);
