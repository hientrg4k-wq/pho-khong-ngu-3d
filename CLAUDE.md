# Phố Không Ngủ 3D

Game thế giới mở 3D góc nhìn thứ ba chạy trong trình duyệt (thành phố, khu đô thị mới phía đông, đất liền phía tây): đi bộ, lái xe, chạy xe ôm, đua đêm, đấu súng với cảnh sát, chế độ Đêm Zombie và chơi online. Toàn bộ game là **một file HTML tự chứa**: engine WebGL2 tự viết, không dùng thư viện, không CDN (chỉ có stylesheet Google Fonts là tải ngoài). Bản đang chạy được đăng dưới dạng Claude artifact: https://claude.ai/artifact/73g9HHBV8Bf5DPRyJpaH3J

Người dùng là người mới học lập trình. Hãy trả lời bằng tiếng Việt, giải thích ngắn gọn và dễ hiểu. Mọi chữ hiện trong game cũng viết bằng tiếng Việt.

## Lệnh

```bash
npm run build          # ghép src/ thành dist/index.html và dist/pho-khong-ngu-3d.html (cũng kiểm tra cú pháp)
npm install            # lần đầu: cài Playwright để chạy test
npx playwright install chromium   # lần đầu: tải trình duyệt cho test
npm test               # build + test/smoke.js + aim.js + drive.js + land.js + mates.js + mood.js + gangs.js + physics.js + world.js
```

- Chỉ sửa trong `src/`. Không sửa `dist/` bằng tay: `dist/` là kết quả build. Build lại sau mỗi lần sửa.
- `dist/index.html`: mở trực tiếp trong trình duyệt để chơi thử (cần WebGL2).
- `dist/pho-khong-ngu-3d.html`: dạng "mảnh" để đăng lên Claude artifact (claude.ai tự bọc `<html>/<head>/<body>`).
- Test chạy Chromium headless với WebGL giả lập bằng phần mềm nên vẽ chỉ được vài khung hình/giây. Vì vậy `test/lib.js` **dừng vòng lặp thật** (`requestAnimationFrame = () => 0`) rồi tự bước game bằng `update(dt, rdt)` và `updateCamera(dt)`, để kết quả chính xác và lặp lại được. Test mới nên làm theo cách đó, đừng chờ theo thời gian thực.

## Cấu trúc

Mọi file JS dùng chung **một phạm vi toàn cục** (một thẻ `<script>` thường, `'use strict'`). `build.js` ghép theo đúng thứ tự dưới đây, và thứ tự này quan trọng vì code chạy lúc tải trang (hằng số, model, thành phố) cần những gì file trước đã định nghĩa.

| File | Nội dung |
| --- | --- |
| `src/head.html` | `<title>`, meta, font, toàn bộ CSS (HUD, menu, nút cảm ứng) |
| `src/body.html` | DOM: canvas `#game` (WebGL) và `#ovl` (lớp vẽ 2D phía trên), HUD, các màn hình, nút cảm ứng |
| `src/1-core.js` | Tiện ích, sinh thế giới (đồ thị đường `nodes`, khu vực, nhà), vật lý, người đi đường (`peds`). `LAND`, `CAUSE`, `WORLD`: ranh giới đất liền, 2 cầu vượt biển, cả thế giới |
| `src/1b-land.js` | Đất liền phía tây (cả căn cứ quân đội `BASE`): đường (`LROADS`), độ cao đồi núi (`terrainH`, lưới `LG`, `landHeight`), núi đá vôi (`PEAKS`), làng (`LHOUSES`), ruộng (`PADDIES`), cây, đèn, va chạm núi. Dùng PRNG riêng `lrand` để không làm lệch thành phố |
| `src/1c-east.js` | Khu đô thị mới phía đông (`EAST`, `ENODES`, `EREGIONS`, `EBRIDGES`): lưới đường riêng nối vào `nodes`/`edges`, tòa tháp kính (`genTowers`), siêu thị (`genMall`), cảng container (`genPort`), 2 cầu CẦU ĐÔNG. Sinh bằng `withRng(6607, ...)` |
| `src/2-game.js` | Đồng hồ ngày/đêm, AI lái xe, người chơi (đi bộ/lái xe), cảnh sát, nhiệm vụ, sinh xe/người, `update(dt, rdt)` |
| `src/3a-gl.js` | Engine WebGL2: dựng hình (`Geo`), shader, mesh, instancing, batch quad, ma trận `m34` |
| `src/3b-scene.js` | Texture, atlas, biển hiệu, lưới thành phố tĩnh theo chunk, lưới độ cao cho va chạm camera (`HG`, phủ cả `WORLD`) |
| `src/3f-land.js` | Mesh đất liền: địa hình, núi đá vôi, ruộng, đường, cầu, nhà làng, căn cứ quân đội (`buildLand`, `buildBase`, gọi từ `buildCity`) |
| `src/3c-dyn.js` | Model động: xe (`VM`), người (`PM`, `person()`), vật phẩm, hạt, đánh dấu, tia đạn, laser ngắm; `GUN_*`, `muzzleAt()` |
| `src/3d-view.js` | Camera (`CAM`, 4 chế độ GẦN/XA/TRÊN CAO/THỨ NHẤT), ánh sáng, `render()`, lớp phủ (tâm ngắm, nhãn), `initRenderer()` |
| `src/3e-maps.js` | Bản đồ nhỏ (xoay theo hướng nhìn) và bản đồ lớn (canvas 2D) |
| `src/5-net.js` | Online qua `window.claude.use('room')` (chỉ presence), vẽ người chơi khác, bắn nhau |
| `src/6-combat.js` | Vũ khí (`WEAP`: súng và kiếm/thương/đao, `meleeHit`), đi bộ qua cầu và cổng căn cứ (`landRoute`, `navigate`, `steer`), ngắm (`computeAim`, `gunAiming`), bắn (`shoot`, `rayHit`, `wallDist`), cảnh sát đi bộ, vật phẩm, Đêm Zombie (`ZG`) |
| `src/6b-allies.js` | Đồng đội (`mates`, rủ bằng G), lính căn cứ và lính tiếp viện Đêm Zombie (`soldiers`, `POSTS`), kho vũ khí (`ARMORIES`), "bộ não" chung `allyThink` |
| `src/6c-gangs.js` | Băng đảng (`gangers`, `GANG`, `GANG_DEFS`) và cảnh sát đột kích (`raiders`): sinh nhóm, ai đánh ai (`gangFoes`, `gangThink`), bị bắn/chém trúng (`gangRayTargets`, `gangHurt`, `gangMelee`), vẽ (`drawGangs3`, `drawGangTags`) |
| `src/4-ui.js` | Âm thanh (`AU`), điều khiển (`IN`: bàn phím, chuột, cảm ứng), HUD, màn hình, vòng lặp chính, `boot()` |

Biến toàn cục hay dùng: `G` (trạng thái game), `P` (người chơi), `vehicles`, `peds`, `cops`, `zombies`, `mates`, `soldiers`, `gangers`, `raiders`, `CAM`, `IN`, `R3` (trạng thái renderer), `NET`.

## Quy ước

- **Tọa độ**: bản đồ dùng `(x, y)`; trong 3D là `(x, z)`, trục `+Y` hướng lên. Hướng `a` nghĩa là `(cos a, sin a)`. Trong model, trục `+X` là phía trước, `+Z` là bên phải.
- Phần mô phỏng (`1-core`, `2-game`, `6-combat`, `5-net`) không phụ thuộc renderer; renderer chỉ đọc trạng thái để vẽ.
- Không thêm thư viện hay CDN. Mọi thứ phải nằm gọn trong một file HTML để còn đăng làm artifact.
- **Ngắm bắn (người dùng đã yêu cầu rõ)**: súng bắn theo hướng **nhân vật đang quay mặt**, không theo hướng camera. Nhìn xung quanh (rê chuột, kéo chuột, vuốt nửa phải màn hình) chỉ xoay camera. Khi đang giơ súng (`gunAiming()`: giữ chuột phải, đang bắn hoặc còn thời gian nạp đạn), camera khóa sau lưng theo `P.aimYaw`, và thao tác nhìn sẽ xoay nhân vật. Trên điện thoại có tự ngắm (`computeAim`).
- **Chuột khi không khóa con trỏ**: kéo chuột chỉ để nhìn, không bao giờ bắn; bấm nhanh thì bắn 1 viên; giữ yên hơn 220 ms thì bắn liên tục. Cú bấm đầu tiên để khóa con trỏ không bắn.
- **Góc nhìn thứ nhất** (`CAM.mode === 3`, `fpView()`, `fpCamera()`, `fpSeat()` trong `3d-view.js`): đi bộ thì mắt ở đầu nhân vật, đầu của người chơi không vẽ (`o.fp` trong `person()`), `playerFoot` cho `P.a = CAM.yaw` nên súng luôn bắn theo hướng nhìn (vẫn đúng luật ngắm). Trong xe thì mắt ở ghế lái theo `fpSeat`. Mặt phẳng gần của camera giảm còn 0,6 (`CAM.near`). Bị hạ gục hoặc xe lật thì tạm về góc thứ ba.
- **Camera tự bám theo**: chỉ khi nhân vật đi ra xa camera (có trọng số cos), để đi lùi hay đi ngang không làm camera quay vòng.
- Thuộc tính `hidden` phải thắng các luật `display` của game: trang artifact có sẵn `[hidden]{display:none!important}`, còn `build.js` tự thêm luật này cho `dist/index.html`.
- **Thứ tự vẽ trong `render()` (để đỡ tốn GPU)**: nhà cửa trước, mặt đất sau, biển hiệu, xe/người, rồi **bầu trời sau cùng** trong các vật đặc (nó nằm ở độ sâu xa nhất nên chỉ tô chỗ trống). Chỉ chương trình `P_LITA` (biển hiệu) có `discard`; vật khác dùng `P_LIT`, vì shader có `discard` làm nhiều GPU điện thoại bỏ qua kiểm tra độ sâu sớm. Vũng đèn, quầng sáng và đèn giao thông chỉ gửi những cái nằm trong tầm nhìn (`cullStatic`, `updateSignalLamps`, `sphereVisible`).
- **Mức đồ họa** (`GFX`, `GFX_LV` trong `2-game.js`): THẤP / VỪA / CAO, tự chọn theo card đồ họa (`3a-gl.js`) hoặc người chơi chọn trong menu tạm dừng (lưu `pkn-gfx`). Mức quyết định độ phân giải tối đa (`qualMax`), tầm nhìn (`view`), mật độ xe/người (`traffic`, `peds`), bóng đổ (`shadow`, `shadowR`) và mưa (`rain`, `ripples`, `wetRefl`).
- **Hậu kỳ** (`POST` trong `3a-gl.js`, `postBegin`/`postEnd` trong `3d-view.js`; bật ở VỪA/CAO qua `post`, `msaa`): cảnh vẽ vào bộ đệm riêng (HDR `RGBA16F` nếu có `EXT_color_buffer_float`, MSAA 4x), rồi bloom 5 tầng (`P_DOWN`/`P_UP`), nén vùng sáng, chỉnh màu theo giờ, viền tối, dither (`P_FINAL`) ra màn hình. Không tạo được bộ đệm thì tự lùi về 8-bit, không MSAA, rồi tắt hẳn. Texture hậu kỳ dùng đơn vị 3 và 4 (đơn vị 0–2 của `P_LIT`). Khi bật hậu kỳ còn có vật liệu bóng (`uGloss`: sơn xe, kính xe, kính tòa tháp; xem `GLOSS`) và tối chân tường (`uAO`).
- **Ảnh bề mặt thật** (`DET`, `DET_MATS`, `detInit` trong `3a-gl.js`; dữ liệu `src/3g-texdata.js`): 9 ảnh texture CC0 của Poly Haven (polyhaven.com, dùng tự do) gồm nhựa đường, gạch con sâu, gạch vuông, cỏ, đất, vữa tường, bê tông, đá núi, ngói. Mỗi ảnh có màu (512×512, đã dời màu trung bình về xám giữa để màu riêng của game vẫn quyết định tông) và normal map (256×256), nhúng dạng WebP trong file JS, nạp vào 2 texture mảng ở đơn vị 5 và 6. `FS_LIT` dán ảnh theo tọa độ thế giới (sàn theo x/z, tường theo chiều tường và chiều cao), thêm một lớp phóng to mờ để đỡ lặp. Mã vật liệu nằm ở **kênh alpha của màu đỉnh**: `mat(màu, số)` hoặc `cc()` (bảng `CMAT` trong `3b-scene.js`); 255 nghĩa là shader tự đoán (`detMat`: màu xanh lá thành cỏ, tường đứng thành vữa, mái đỏ thành ngói, còn lại bê tông). Chỉ vẽ cho lưới tĩnh có `det: true` (`DETO`, `HOUSEO` trong `3d-view.js`); xe, người không dùng. Tắt ở THẤP (`detail` trong `GFX_LV`). Đổi ảnh: tải ảnh `_diff_1k.jpg` và `_nor_gl_1k.jpg` từ Poly Haven rồi chạy `python3 tools/make-textures.py <thư mục ảnh>` (cần Pillow), giữ đúng thứ tự với `DET_MATS`. Hậu kỳ còn làm nét ảnh (`sharp` trong `GFX_LV`, `uSharp` trong `FS_FINAL`). Bầu trời có mây trôi và mặt trời (`FS_SKY`, mây dày theo `R3.cloud`).
- **Bóng đổ**: `shadowPass()` trong `3d-view.js` vẽ độ sâu từ phía mặt trời vào `SHADOW` (`3a-gl.js`, texture so sánh ở đơn vị 2) rồi `FS_LIT` đọc bằng `sunShadow()`. Tắt ở THẤP và ban đêm (`SHADOW.k = 0`, texture còn 1×1).
- **Thời tiết** (`WX`, `naturalWeather`, `weatherKind`, `weatherUpdate` trong `2-game.js`): 6 kiểu (quang đãng, âm u, mưa phùn, mưa rào, giông bão, sương mù), mỗi kiểu đặt mục tiêu cho `G.rain`, `G.cloud`, `G.fog`, `G.wind` (giá trị thật trượt dần tới), `G.gust` là gió giật, `G.wet` là đường ướt (khô chậm hơn). Tự nhiên: đổi mỗi 3 giờ trong game theo ngày thật (`hash3`), sương mù chỉ 4–9 giờ sáng; đổi thì hiện thông báo. Nút THỜI TIẾT trong menu tạm dừng (`WEATHER.pick`, thứ tự `WX_ORDER`, lưu `pkn-weather`). Test: `test/lib.js` đặt `WEATHER.lock = 'clear'` cho mọi test để kết quả không đổi theo ngày; `G.rainLock` ép lượng mưa. `weatherLighting()` (`3d-view.js`) làm xám trời, yếu nắng, sương mù rút ngắn `R3.fog`; bóng đổ yếu đi theo mây/mưa/sương. Đường ướt giảm độ bám (`vehStep`), `FS_LIT` làm tối và bóng mặt đường (`uWet`), `wetReflections()` vẽ vệt đèn phản chiếu, `drawRain()` vẽ hạt mưa (xiên theo `G.gust`, ngắn khi mưa phùn: `uLen`) và vòng gợn bằng `P_RAIN` (không cần buffer, dùng `gl_VertexID`). Sấm chớp: `G.flash`, `G.thunderT`, `sfxThunder()`; tiếng gió `AU.wind`.
- **Mẫu xe** (`3c-dyn.js`): mỗi loại xe trong `VDEF` (vật lý) có thể có nhiều dáng (`VMODELS` trong `1-core.js`; `v.model` chọn theo `hash3` của `v.id`, không bốc số ngẫu nhiên để không lệch thành phố). `sport`: siêu xe dáng nêm (`buildSuperCar`) và GT (`buildGTCar`); `moto`: xe số (`buildUnderbone`), tay ga thể thao (`buildScooterAB`), tay ga cao cấp bánh lớn (`buildScooterSH`, yên cao hơn: `RIDE_Y`). Thân xe dựng bằng `extT` (đẩy một hình nghiêng 2D ra hai bên), bánh xe `wheel2` (lốp, mâm, nan). Không dùng tên hãng hay logo thật.
- **Xe thường** (`3c-dyn.js`): `buildCar(C, d, kind)` dựng sedan, taxi, xe cảnh sát, hatchback và SUV (`suv` là một dáng của `sedan`, xem `VMODELS`). Thân xe, cụm kính, mui, cản trước/sau là các mặt cắt bo tròn nối dọc thân xe (`bodyLoft`: mỗi mặt cắt `[x, y dưới, y trên, nửa bề ngang, bán kính bo, độ thu ở nóc, độ thu ở gầm]`, pháp tuyến làm mượt, hai đầu được bịt), nên thân xe cong mềm và kính nghiêng vào trong như xe thật. Lốp có vai bo tròn (`wheel2`). Ngoài ra có trụ kính (`tube`), mui, gương, tay nắm cửa, đèn pha có dải đèn ngày, đèn hậu vòng góc, lưới tản nhiệt, biển số, vòm bánh (`wheelArch`). `buildMinibus` (xe 16 chỗ, cửa lùa bên phải) và `buildBus` (bảng tên tuyến sáng ban đêm trong `LF`, cửa bên phải, máy lạnh trên nóc). Đèn cảnh sát đặt theo `roof` của `buildCar`.
- **Người** (`buildPeopleModels`, `person()` trong `3c-dyn.js`): thân mềm dựng bằng `loft` (ống tròn theo các vòng) và `blob` (khối elip), mỗi phần là một lưới trắng nhuộm màu theo từng người. Chân có đùi + cẳng chân + giày, tay có cánh tay áo + cẳng tay trần + bàn tay: `limb()` đặt phần dưới ở cuối phần trên và gập gối (ra sau) / khuỷu (ra trước). Tỉ lệ giải phẫu thật (cao khoảng 7,5 đầu, 1 đơn vị = 10 cm): khớp hông ở y 8,6, z ±1,0; vai ở y 15, z ±2,45; cổ ở 15,6; đỉnh đầu khoảng 18,7. Có ngực, bả vai, eo, mông, cơ đùi, xương bánh chè, bắp chân, bàn tay có ngón cái, bàn chân có gót và mũi. Súng vẽ ở `GUN_S` (0,6) kích thước mesh cho đúng cỡ thật; `WEAP[...].tip` là điểm đầu nòng tương ứng. Mắt góc nhìn thứ nhất ở độ cao 17,7 (`fpCamera`). Khi cầm súng/đao/thương thì khuỷu thẳng (đao gắn theo khung cánh tay). Đầu có mắt, lông mày, mũi, miệng, tai; tóc ngắn hoặc dài và màu giày chọn theo `lookExtra()` (băm màu áo/da/quần, không cần thêm trường vào `look`). Nón lá, mũ lưỡi trai, mũ bảo hiểm cùng khung với đầu. Zombie (`person(..., 'zombie', ..., { zk: loại, zv: 0–7 })`): lưng còng, đầu ngoẹo (`tilt`), loại thường đi khập khiễng một chân và một tay vươn, loại chạy lao người, loại to (`tank`) thêm khối `PM.zbulk`. Áo rách (`PM.zrag`), vết máu và xương sườn (`PM.zgA`/`zgB`), miệng há và hốc mắt (`PM.zmouth`), tay áo rách theo `zv`.
- **Nét mặt và dáng người**: lông mày và miệng không nằm trong `PM.head` mà là 6 lưới riêng `PM.face[calm|happy|sad|angry|scared|surprised]` vẽ đè lên đầu theo `o.emo` (zombie luôn `angry`). `o.act` đổi dáng: `cower` (ngồi thụp ôm đầu), `hands` (giơ tay), `fist` (giơ nắm đấm), `phone` (gọi điện), `text` (cúi xem điện thoại), `talk` (khoa tay nói chuyện), `cover` (che đầu khi mưa), `wave`; `o.tm` là đồng hồ cho cử chỉ khi đứng yên. Buồn thì cúi đầu, vui thì ngẩng lên, sợ thì vung tay khi chạy. Nhóm `PM.face` phải được đặt lại số lượng mỗi khung hình và vẽ trong `render()`/`shadowPass()` giống `PM.gun`.
- **Cảm xúc người đi đường** (`moodInit`, `pedFeel`, `pedMind` trong `1-core.js`, gọi sau `pedUpdate` trong `update()`): mỗi người có tính cách `p.pers` (`brave`, `timid`, `grumpy`, `cheerful`, `calm`) và cảm xúc `p.emo` kéo dài `p.emoT` giây (cảm xúc mạnh hơn theo `EMO_RANK` thì thắng), sau đó về tâm trạng thường (người vui vẻ thì cười, mưa to thì buồn). `p.act`/`p.actT` là hành động, `p.holdT` là thời gian đứng yên quay mặt về `p.lx, p.ly` (`pedHold`; không bao giờ đứng lại giữa lòng đường, trừ khi giơ tay hoặc ngồi thụp). `p.next` là cảm xúc tiếp theo sau khi giật mình. Lời nói `p.say`/`p.sayT` lấy từ `PSAY` (`pedSay`), vẽ bằng `tagPill` trong `drawAllyTags` với màu `PED_SAYCOL`. Phản ứng: tiếng súng/nổ (`panicAround` → `pedFright`), bị chĩa súng và còi xe (`pedPanicCheck` trong `2-game.js`), xe lao tới (giật mình rồi giận hoặc sợ), bị xe đẩy (`pedAngryAt`), thấy người bị tông (`pedWitness`: người gan gọi điện), đứng dậy sau khi ngã (`pedGetUp`). Việc thường ngày trong `pedMind`: xem điện thoại, hai người dừng lại nói chuyện, vẫy chào người chơi. Test: `test/mood.js`.
- **Cây** (`buildTrees` trong `3b-scene.js`): 3 loài chọn theo `hash3` vị trí: cây đường phố (thân cao chia cành, nhiều tán tròn), cây phượng (tán dẹt rộng, chùm hoa đỏ), cây tầng (các tầng lá dẹt). Tán là khối cầu gồ ghề (`crown`, chia nhỏ `TREE_SUB` lần, 0 trên máy cảm ứng), cành là `tube`. Dừa: thân cong có đốt, 9 tàu lá rủ có lá chét hai mặt, chùm quả. Không dùng `srand` để thành phố cũ không đổi.
- **Cảm giác lái** (`playerVehStep` trong `1-core.js`, chỉ cho xe người chơi; xe AI vẫn dùng phần cũ của `vehStep`): "vật lý giả lập có kiểm soát" kiểu arcade, có máy trạng thái `v.dst.s`.
  - `grip`: tốc độ quay xe theo góc bánh trước (`wKin`), bị giới hạn bởi lực bám lốp `aMax`. `aMax` tính theo `HD[...].g`, mức hỗ trợ, mặt đường `surfaceAt` (đường / vỉa hè / đất) và đường ướt. Quá giới hạn thì xe văng rộng (thiếu lái). Độ chúi của hệ thống treo chuyển tải giữa bánh trước và bánh sau (`fLoad`, `rLoad`).
  - `drift`: hướng chạy quay với tốc độ do người chơi đặt (bẻ vào trong thì gắt hơn, bẻ ngược thì rộng ra). Góc trượt `beta` trượt dần tới mục tiêu; ga giữ drift.
    - Vào drift bằng phanh tay, chạm phanh nhanh khi đang bẻ lái, hoặc quá ga ở xe có `drift >= 1`.
    - Thoát khi nhả ga, bẻ ngược, xe chậm hoặc bị đâm (`driftEnd` cộng điểm và nitro).
  - Sau va chạm (`spinT`) thì lốp gần như không bám.
- **Thông số xe** (`HD`, theo `v.model` rồi đến `v.type`, đọc bằng `hd(v)`): `cg` là độ cao trọng tâm, `wf`, `drv`, `g` là độ bám, `hz`/`z` là độ cứng và giảm chấn của treo, `drift`.
- **Hỗ trợ lái** (`ASSIST`, `DRIVE.pick`, lưu `pkn-assist`, nút HỖ TRỢ LÁI): DỄ / CÂN BẰNG / THỰC TẾ, khác nhau ở độ bám, góc drift tối đa, ABS, chống lật (`rsc`) và xoay vòng khi quá góc.
- **Trọng tâm**: lực ngang vượt `tipA` (nửa bề ngang / `cg`) thì xe nhón bánh (`v.tip`). Có `rsc` thì giới hạn tốc độ quay; không có thì `flipCar`.
- **Hệ thống treo** (`suspStep`, cho mọi xe): lò xo tắt dần cho chúi/ngóc (`sus.p`), nghiêng (`sus.r`, xe máy là độ nghiêng vào cua) và nảy (`sus.y`), cộng thêm xóc đường theo `hash3` và lực va chạm. Phần vẽ dùng các giá trị này cho thân xe.
- **Bánh xe ô tô** là mesh riêng (`carWheel` ghi vị trí vào `WHL` khi dựng model, `VM[k].wheel`/`wl`, vẽ bằng `carWheels`): quay theo quãng đường `v.odo`, bánh trước bẻ theo `v.steer`, đứng trên mặt đường khi thân xe nhún. Xe máy vẫn dính bánh vào thân vì cả xe nghiêng.
- **Bước vật lý cố định**: `update()` chia `dt` thành các bước bằng nhau, mỗi bước tối đa 1/120 giây, nên 60 hay 144 khung hình/giây chạy như nhau (có test).
- **Khung hình** (`FPSM` trong `4-ui.js`, lưu `pkn-fps`, nút KHUNG HÌNH): CÂN BẰNG nhắm khoảng 60 fps. CAO NHẤT nhắm tần số quét đo được (`FPSM.best`) bằng cách hạ `QUAL`, và hiện FPS ở `#fps`. Mức `QUAL` đã quá chậm (`FPSM.cap`) thì không thử lại trong 30 giây, để độ phân giải không nhảy lên xuống liên tục.
- **Lái xe**: bàn phím bẻ lái dần (`playerUpdate`); nitro (`v.boost`, `P.nitro`; Shift hoặc nút NITRO), chỉ tác dụng với xe người chơi trong `vehStep`; tiếng động cơ có 5 số (`GEARS` trong `4-ui.js`); vệt tốc độ `speedLines` trong `3d-view.js`.
- **Không được làm xáo trộn thành phố cũ**: thành phố sinh bằng bộ số ngẫu nhiên `srand` theo đúng thứ tự. Khu mới phải sinh **sau** thành phố, trong `withRng(seed, fn)` (tạm đổi sang bộ số riêng rồi trả lại). `test/world.js` có "dấu vân tay" của thành phố cũ (số nhà và mã băm), thay đổi ngoài ý muốn sẽ làm test báo lỗi.
- **Khu đô thị mới** (`1c-east.js`): các khu là `regions` giống thành phố (có `bound` để `buildRegion` cắt vỉa hè đúng khung, `label` cho bản đồ), nên người đi bộ, xe đỗ, nhiệm vụ, GPS dùng được luôn. Nút đường có `xg: true, east: true`; cầu có `deck: true` (không vẽ bằng code đường thành phố mà bằng `buildEast` trong `3b-scene.js`). `regionAtPoint` tìm khu mới qua `eastRegionAt`. Kiểu nhà mới: `container`, `crane` (trong `buildBuilding`).
- **Đất liền**: vật lý vẫn phẳng. Núi, đồi, núi đá vôi là tường (solid/circ), xe không leo được; đèo là thung lũng phẳng.
- **Xe AI và dân ở đất liền**: các ngã rẽ đất liền (`LNODES`, `LEDGES` trong `1b-land.js`) được nối vào **cuối** `nodes`/`edges`, có `land: true`, nối với 2 nút đầu cầu của thành phố. Nhờ vậy xe AI, cảnh sát đuổi và GPS chạy ra đất liền như đường thường. Nút đất liền và khu đông không nằm trên lưới `CELL` (`xg: true`): `nearestNode`/`nearestNodeClear` chuyển sang `nearestLandNode` khi `x < -SHORE` hoặc `x > SPAN + SHORE`, A* tính chi phí theo khoảng cách thật. Phần vẽ đường thành phố (`3b-scene.js`) và bản đồ bỏ qua `land`. Dân làng đi vòng quanh nhà (`VILLAGE_REGIONS`, `type: 'village'`, nằm trong `landRegions`; nhiệm vụ không chọn chúng vì dùng `DEST_TYPES`). Khi camera ở đất liền, mật độ xe còn 45%, người còn 40%.
- **Nhảy và lật xe**: `P.z`/`P.vz` (phím X, nút NHẢY); `flipCar`/`flipStep`/`flipLift` trong `1-core.js`. Xe bị tông ngang hông rất mạnh (>290) hoặc ở gần vụ nổ thì lật; nằm ngửa (`upside`) thì bốc khói và sau 6 giây cháy. Xe nằm ngửa không được "ngủ".
- **Vũ khí**: `WORDER` gửi qua mạng theo chỉ số, nên vũ khí mới luôn thêm vào **cuối** danh sách. Súng (`GUNS`) tính đạn; kiếm/thương/đao (`BLADES`, `melee: true, blade: true`) nhặt một lần là có mãi (`P.ammo[k] = Infinity`). `heldWeapon()` trong `3c-dyn.js` chọn tư thế cầm: súng hai tay, kiếm/đao gắn vào cánh tay phải (`PM.blade`), thương cầm ngang.
- **Đồng đội và lính** (`6b-allies.js`): mỗi 0,25–0,4 giây `allyThink` chấm điểm việc cần làm (hồi máu, lấy vũ khí, đánh, đi theo, gác) rồi nói ra bằng bong bóng (`say`). Đạn của đồng đội có `owner = 'mate'` (zombie bị hạ tính điểm cho người chơi, không phạm tội), của lính là `'ally'`. Đồng đội ngồi trong xe (`inCar`) thì bắn qua cửa sổ. Lính trên tháp canh (`z > 0`) bắn qua tường (`shoot(..., h)`). Lính gác chỉ tồn tại khi camera ở gần căn cứ. Ở gần mà bị vật cản che thì đồng đội đi vòng sang một bên (`flank`).
- **Băng đảng** (`6c-gangs.js`): 3 băng (`GANG_DEFS`: Hắc Long, Rắn Lục, Hổ Vàng), mỗi băng một bộ đồ (áo, quần, mũ lưỡi trai cùng màu: `o.capCol` của `person()`), nhóm 3–5 người có súng hoặc đao. `gangsUpdate` (gọi từ `alliesUpdate`) giữ 2 nhóm quanh camera (1 nhóm vào Đêm Zombie), nhóm đi chỗ khác sau 25–45 giây, xa quá thì biến mất. Thành viên và cảnh sát đột kích là thực thể kiểu đồng đội (`makeAlly` với `kind: 'gang'` / `'police'`), dùng chung `allyStep`/`allyFight`; `allyThink` chuyển sang `gangThink`, các trạng thái `hang`/`hunt`/`raid` do `gangMove` lo. Ai đánh ai (`gangFoes`): băng bắn zombie, cảnh sát đột kích nhóm mình (`crew.clash`), cảnh sát đi bộ ở gần; khi `crew.hate > 0` thì bắn người chơi và đồng đội. Người chơi làm băng nổi giận (`gangProvoke`) khi bắn/chém/đấm/tông một thành viên hoặc chĩa súng vào họ hơn 1,3 giây (có câu cảnh cáo trước). Đột kích (`startRaid`, mỗi 70–140 giây, không khi đang bị truy nã hay Đêm Zombie): 3 cảnh sát (đạn `owner = 'cop'`) và một xe cảnh sát nháy đèn. Đạn: chủ `'gang'` trúng người chơi, đồng đội, lính, cảnh sát; thành viên băng trúng đạn của mọi người trừ băng (`rayHit` gọi `gangRayTargets`, `applyHit` loại `'ally'`). Khi băng/cảnh sát bắn người (không phải zombie) thì sát thương giảm (0,2 với người chơi, 0,3 với người khác) và bắn chậm hơn, để trận đấu kéo dài và người chơi chống trả được. Thành viên gục có thể rơi đạn hoặc vũ khí. Không đồng bộ online. Test: `test/gangs.js`.
- **Đi bộ ngoài thành phố**: đồ thị đường `nodes` chỉ có trong thành phố. `landRoute` dẫn người/zombie/cảnh sát ra cầu vượt biển và qua cổng căn cứ; ngoài đất liền thì đi thẳng.
- `HUONG-DAN.md` là hướng dẫn chơi cho người chơi (phím, nút điện thoại, việc kiếm tiền, vũ khí). Khi thêm hoặc đổi phím, nút, vũ khí, cách lái thì sửa luôn file này và `fillKeys()` trong `4-ui.js`.
- Lưu game bằng `localStorage` (`save()`/`loadSave()` trong `2-game.js`, cùng âm thanh, kênh radio, tên online). Bản lưu có cả vũ khí (`weaponSaveData`) và đồng đội (`mateSaveData`).

## Online

`5-net.js` gọi `window.claude.use('room')`. API này chỉ có khi game chạy dưới dạng Claude artifact có quyền `room`. Khi mở file ở máy, `NET.room` là `null`: game tự chơi một người và ẩn các nút online. Đừng thay bằng server riêng nếu người dùng không yêu cầu.

## Lệnh "so sánh"

Khi người dùng gõ **"so sánh"** (hoặc `/so-sanh`), làm theo skill `.claude/skills/so-sanh/SKILL.md`:
1. Kiểm tra trong code xem game đã có gì.
2. So với các tính năng phổ biến của game cùng thể loại.
3. Báo cáo những gì còn thiếu cùng các việc nên làm tiếp, rồi hỏi anh chọn việc nào.

Kết quả lưu ở `SO-SANH.md`. Chỉ báo cáo, không tự sửa code.

## Đăng bản mới lên link chơi

Người dùng muốn Claude **tự cập nhật link chơi** sau mỗi thay đổi. Sau khi `npm test` qua và đã commit, đăng `dist/index.html` bằng công cụ `publish_files` của claude-artifacts:
- `slug`: `30f6712c-c172-4369-be36-e1d63b79cf7d`
- `as`: `index.html`
- `base_version`: lấy từ `get_artifact`
- `shared_live`: `"public"`
- `artifact_title`: `"Phố Không Ngủ 3D"`

Quyền `room` (chơi online) được giữ nguyên khi đăng lại.

## Việc còn để ngỏ

- Đất liền chưa có nhiệm vụ.
- Đồng đội đi bộ có thể bị kẹt sau núi ở đất liền (khi xa quá sẽ tự đuổi kịp bằng cách xuất hiện gần người chơi).
- Chưa thử trên điện thoại thật, và chưa thử online với hai tài khoản thật.
- Cột đèn mảnh đôi khi che camera; sân vận động hơi tối vào ban đêm.
- Hiệu năng trên máy yếu chưa đo. Độ phân giải tự giảm khi máy chậm (`QUAL`, chỉnh trong vòng lặp ở `4-ui.js`); `LOWEND` bật cho máy cảm ứng.
