'use strict';
// Thông số chung. Khoảng cách theo đơn vị bản đồ, thời gian tính bằng giây.
const GAME_CONFIG = Object.freeze({
  quay: Object.freeze({
    x:2926, y:3504, hour:15*60+40, color:'#353b43',
    orbitDelay:.9, orbitEnd:10.8, yaw:2.21, sweep:1.47,
    pitch:.156, dip:.185, lift:.082, distance:57, targetHeight:15,
    stopSpeed:3, throttle:.02, steering:.06, cruiseSpeed:165, fov:60
  })
});
