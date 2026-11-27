'use strict';
/* =========================================================================
 * 마을 맵: 달무리동 (80 × 60 타일)
 *  위   : 그린빌라 공사장(옛 산7-14) · 언덕 위 달동네
 *  윗골목: 육말순 댁(장두칠 셋방) · 은하수 슈퍼 · 분홍 공중전화
 *  중간 : 백조목욕탕 · 오복사진관 · 달무리초등학교
 *  큰길 : 시외버스 노선 · 버스정류장
 *  아래 : 시장(만복상회) · 대박부동산 · 별다방 · 갤럭시오락실 · 영스타비디오 · 파출소
 * 건물의 door.to 가 없는 집은 장식(들어갈 수 없음).
 * ========================================================================= */
G.def.map('town', {
  name: '달무리동', w: 80, h: 63, base: 'cement', ambient: 'outdoor',
  build(b) {
    /* ---------- 위: 공사장 ---------- */
    b.fill(0, 0, 80, 2, 'bush');
    b.fill(2, 2, 43, 12, 'dirt');
    b.rect(2, 2, 43, 12, 'fence');
    b.fill(21, 13, 3, 1, 'mud');                          // 공사장 출입구
    b.fill(7, 4, 10, 5, 'pit'); b.fill(7, 4, 10, 1, 'pitEdge');
    b.fill(11, 8, 3, 2, 'ramp');
    b.door({ x: 12, y: 8, to: 'site_basement', spawn: 'entry', when: 'flag_basement_open',
      closed: '지하 기초공사 구역. "위험! 관계자 외 출입금지" 팻말이 붙어 있다.' });
    b.building({ id: 'site_office', name: '현장사무소', short: '현장사무소', x: 34, y: 4, w: 6, h: 3, fh: 2, roof: 'container', wall: 'container',
      door: { dx: 2, to: 'site_office', style: 'container', when: '!phase:밤', closed: '컨테이너 문이 잠겨 있다.' } });
    b.prop('craneBase', 24, 7, { look: '타워크레인의 기둥. 아직 조립 중이다.' });
    b.prop('rebar', 18, 11, { look: '녹슨 철근 다발.' });
    b.prop('rebar', 27, 11, { look: '철근이 가지런히 쌓여 있다.' });
    b.prop('cementBags', 30, 11, { look: '시멘트 포대. 구석이 터져서 가루가 흘렀다.' });
    b.prop('cementBags', 31, 11);
    b.prop('workLight', 20, 6);
    b.prop('workLight', 33, 10);
    b.prop('drum', 40, 11, { color: '#b8372e', look: '드럼통. "화기엄금"이라고 적혀 있다.' });
    b.prop('drum', 41, 11, { color: '#2f5fa0' });
    b.prop('board', 18, 16, { look: '공사 안내판: "그린빌라 신축공사 — 시공 대성건설 / 공사기간 1996.9.30 ~ 1997.8.31"' });
    b.label(18.5, 14.95, '그린빌라 신축공사', { size: 6, color: '#2f56a0' });
    b.label(18.5, 15.45, '시공 · 대성건설', { size: 5, color: '#4a4a4a', bold: false });
    b.prop('banner', 4, 13, {});
    b.label(5, 13.0, '안전제일 · 무재해', { size: 6, color: '#2f6a3a' });

    /* ---------- 언덕 위 달동네 (장식) ---------- */
    [[47, 3, 6, 4, 'slate'], [55, 2, 6, 4, 'tile'], [63, 3, 6, 4, 'slate'], [71, 2, 6, 5, 'slate'],
      [48, 8, 6, 4, 'tile'], [57, 8, 6, 4, 'slate'], [66, 8, 7, 4, 'slate']].forEach(([x, y, w, h, roof], i) => {
      b.building({ x, y, w, h, roof, wall: 'house', door: { dx: 1 + (i % 3), style: 'iron' }, windows: [w - 2] });
    });
    b.prop('laundry', 50, 7, {}); b.prop('pots', 54, 6, { look: '고무대야에 고추를 말리고 있다.' }); b.prop('yeontan', 62, 7, { look: '다 탄 연탄재가 쌓여 있다.' });
    b.prop('pots', 70, 12); b.prop('yeontan', 74, 12);
    b.fill(53, 7, 1, 7, 'stairs');

    /* ---------- 윗골목 ---------- */
    b.building({ id: 'yuk_house', name: '육말순 댁', short: '육말순 댁', x: 4, y: 15, w: 8, h: 4, roof: 'slate', wall: 'house',
      door: { dx: 3, to: 'jang_room', style: 'iron', when: 'ch>=2', closed: 'yuk_gate_closed' } });
    b.label(8, 17.3, '육말순', { size: 5, color: '#2a221c', bold: false });
    b.building({ x: 13, y: 15, w: 5, h: 4, roof: 'tile', wall: 'house', door: { dx: 2, style: 'iron' } });
    b.building({ id: 'store', name: '은하수 슈퍼', short: '슈퍼', x: 25, y: 15, w: 7, h: 4, roof: 'flat', wall: 'tileW', shopfront: true, goods: '#d8a03a',
      sign: { text: '은하수 슈퍼', bg: '#3a6ea5' }, door: { dx: 3, to: 'store' } });
    b.building({ x: 36, y: 15, w: 6, h: 4, roof: 'slate', wall: 'house', door: { dx: 2, style: 'iron' } });
    b.building({ x: 46, y: 15, w: 7, h: 4, roof: 'tile', wall: 'house', door: { dx: 3, style: 'iron' } });
    b.building({ x: 56, y: 16, w: 6, h: 3, roof: 'slate', wall: 'house', door: { dx: 2, style: 'iron' } });
    b.building({ x: 66, y: 15, w: 8, h: 4, roof: 'slate', wall: 'house', door: { dx: 4, style: 'iron' } });
    b.prop('pyeong', 25, 20, { look: '가게 앞 평상. 동네 어르신들의 회의 장소다.' });
    b.prop('phone', 33, 19, { color: '#d98a9e', name: '공중전화', look: 'phone_pink' });
    b.prop('yeontan', 24, 18, { look: '배달을 기다리는 연탄. 한 장에 200원.' });
    b.prop('pots', 12, 19);
    b.prop('bike', 35, 19, { look: '바구니 달린 짐자전거.' });
    b.prop('pole', 20, 21); b.prop('pole', 40, 21); b.prop('pole', 60, 21);
    b.wire([20, 21], [40, 21]); b.wire([40, 21], [60, 21]);
    b.prop('lamp', 44, 22); b.prop('lamp', 9, 22);
    b.prop('laundry', 15, 20, {});
    // 옹벽과 계단
    b.fill(2, 24, 17, 1, 'blockWall'); b.fill(23, 24, 36, 1, 'blockWall'); b.fill(62, 24, 16, 1, 'blockWall');
    b.fill(19, 23, 4, 2, 'stairs'); b.fill(59, 23, 3, 2, 'stairs');
    b.prop('banner', 30, 24, {});
    b.label(31, 23.85, '2차 재개발 결사 반대!', { size: 6, color: '#b8372e' });
    b.label(31, 24.25, '— 달무리동 세입자 대책위', { size: 4.5, color: '#4a4a4a', bold: false });

    /* ---------- 중간: 목욕탕 · 사진관 · 학교 ---------- */
    b.building({ id: 'bathhouse', name: '백조목욕탕', short: '목욕탕', x: 3, y: 28, w: 10, h: 7, fh: 3, roof: 'flat', wall: 'tileW', tank: false,
      sign: { text: '♨ 백조 목욕탕', bg: '#2d6b8a' }, door: { dx: 4, to: 'bathhouse', when: '!phase:밤', closed: '"영업 종료 · 저녁 9시" 팻말. 안쪽 살림집 창문에만 불이 켜져 있다.' } });
    b.prop('chimney', 11, 31, {});
    b.emitter(11, 28, 'smoke');
    b.prop('phone', 14, 34, { color: '#8f9aa3', name: '공중전화', look: 'phone_gray' });
    b.building({ id: 'photo', name: '오복사진관', short: '사진관', x: 16, y: 30, w: 7, h: 5, roof: 'tile', wall: 'cement', shopfront: true, goods: '#efe6cc',
      sign: { text: '오복 사진관', bg: '#7a3b2e' }, door: { dx: 3, to: 'photo', when: '!phase:밤', closed: '셔터가 내려져 있다. "급한 현상은 내일 아침에"' } });
    b.building({ x: 25, y: 29, w: 7, h: 6, roof: 'slate', wall: 'cement', sign: { text: '크린 세탁', bg: '#4a7a9a' }, shopfront: true, goods: '#c9c3b4', door: { dx: 3, style: 'glass' } });
    b.building({ x: 34, y: 30, w: 8, h: 5, roof: 'tile', wall: 'house', door: { dx: 2, style: 'iron' } });
    b.prop('pots', 33, 34); b.prop('trash', 23, 35);
    // 학교
    b.fill(46, 28, 31, 10, 'field');
    b.rect(45, 27, 33, 12, 'rail');
    b.fill(59, 38, 4, 1, 'cement');
    b.building({ id: 'school', name: '달무리초등학교', short: '초등학교', x: 49, y: 28, w: 25, h: 5, roof: 'school', wall: 'school', windows: [1, 3, 5, 7, 9, 14, 16, 18, 20, 22],
      sign: { text: '달무리 초등학교', bg: '#2f5d3a' }, door: { dx: 12, to: 'school', when: 'phase:아침|phase:낮', closed: '수업이 끝나 학교 현관이 잠겼다.' } });
    b.fill(50, 35, 22, 1, 'fieldLine');
    b.prop('flagpole', 54, 34, { look: '국기 게양대. 태극기가 바람에 펄럭인다.' });
    b.prop('tree', 47, 36); b.prop('tree', 75, 36);
    b.prop('bench', 66, 36, { look: '운동장 벤치. "1986년 졸업생 기증"이라는 글씨가 희미하다.' });
    b.label(60.5, 37.35, '달무리초등학교', { size: 5.5, color: '#f4ead0' });

    /* ---------- 보도 · 큰길 ---------- */
    b.fill(0, 38, 45, 1, 'sidewalk'); b.fill(78, 38, 2, 1, 'sidewalk');
    b.fill(0, 39, 80, 1, 'sidewalk'); b.fill(0, 40, 80, 1, 'curb');
    b.fill(0, 41, 80, 1, 'roadEdge'); b.fill(0, 42, 80, 1, 'asphalt'); b.fill(0, 43, 80, 1, 'roadLine'); b.fill(0, 44, 80, 1, 'asphalt'); b.fill(0, 45, 80, 1, 'roadEdgeB');
    b.fill(30, 41, 3, 5, 'crosswalk'); b.fill(56, 41, 3, 5, 'crosswalk');
    b.fill(0, 46, 80, 2, 'sidewalk');
    [5, 15, 27, 38].forEach((x) => b.prop('tree', x, 39));
    b.prop('lamp', 10, 39); b.prop('lamp', 34, 39); b.prop('lamp', 52, 39); b.prop('lamp', 70, 39);
    b.prop('pole', 21, 39); b.prop('pole', 44, 39); b.prop('pole', 64, 39);
    b.wire([21, 39], [44, 39]); b.wire([44, 39], [64, 39]);
    b.prop('mailbox', 47, 39, { look: '빨간 우체통. "우편번호를 꼭 쓰세요"' });
    b.prop('manhole', 40, 42);
    b.prop('car', 6, 45, { color: '#8a3a2a' });
    b.prop('car', 75, 41, { color: '#c9c3b4' });
    // 버스정류장
    b.prop('shelter', 70, 47, { name: '버스 정류장', look: 'busstop_look' });
    b.prop('busSign', 69, 47, { look: '"달무리동 · 시장 입구" 정류장 표지판.' });
    b.prop('phone', 74, 47, { color: '#8f9aa3', name: '공중전화', look: 'phone_gray' });
    b.label(71, 45.75, '버스 정류장', { size: 6, color: '#f4ead0' });
    b.spawn('start', 66, 46, 'down');

    /* ---------- 아래: 시장 · 상가 · 파출소 ---------- */
    b.fill(0, 48, 21, 10, 'cementD');
    b.building({ id: 'manbok', name: '만복상회', short: '만복상회', x: 2, y: 48, w: 7, h: 5, roof: 'slate', wall: 'cement', shopfront: true, goods: '#b8a070',
      sign: { text: '만복상회', bg: '#8a5a2a' }, door: { dx: 3, to: 'manbok', when: '!phase:밤', closed: '셔터가 내려갔다. 시장은 저녁까지만 연다.' } });
    b.building({ x: 10, y: 48, w: 6, h: 5, roof: 'slate', wall: 'cement', shopfront: true, goods: '#a8582e', sign: { text: '할매족발', bg: '#a8372e' }, door: { dx: 2, style: 'glass' } });
    b.building({ x: 17, y: 48, w: 4, h: 5, roof: 'slate', wall: 'cement', shopfront: true, goods: '#6a9a4a', sign: { text: '청과', bg: '#3a7a3a' }, door: { dx: 1, style: 'shutter' } });
    b.prop('stall', 2, 57, { color: '#c85a3a', goods: ['#d88a3a', '#6a9a4a', '#c8372e'], look: '채소 좌판. 배추가 한 포기 천 원.' });
    b.prop('stall', 5, 57, { color: '#3a6aa8', goods: ['#9ab0c0', '#c8c0b0'], look: '생선 좌판. 비린내가 진하다.' });
    b.prop('stall', 8, 57, { color: '#d8a03a', goods: ['#f0e0c0', '#e8b8c8', '#c8e0a0'], look: '떡집 좌판. 무지개떡이 먹음직스럽다.' });
    b.prop('stall', 11, 57, { color: '#8a5a9a', goods: ['#5a7ac8', '#c85a5a', '#e8e2d0'], look: '옷 좌판. "몸빼 2장 5천원"' });
    b.prop('pojang', 15, 57, { look: '포장마차. 낮엔 비어 있고 저녁부터 불이 켜진다.' });
    b.label(10.5, 53.2, '달무리 시장', { size: 7, color: '#f4ead0' });

    b.building({ id: 'realestate', name: '대박부동산', short: '부동산', x: 22, y: 48, w: 7, h: 5, roof: 'flat', wall: 'tileW', shopfront: true, goods: '#efe6cc',
      sign: { text: '대박 부동산', bg: '#a33b2c' }, door: { dx: 3, to: 'realestate', when: 'scene_open|ch>=2', closed: 'realestate_closed' } });
    b.building({ id: 'dabang', name: '별다방', short: '다방', x: 30, y: 48, w: 8, h: 7, fh: 3, roof: 'flat', wall: 'brick', laundry: true,
      sign: { text: '★ 별 다방', bg: '#6b2f5e', neon: true, neonCol: '#ff8ab0' }, door: { dx: 3, to: 'dabang', when: '!phase:아침', closed: '"영업 오전 11시부터" — 아직 문을 열지 않았다.' } });
    b.building({ id: 'arcade', name: '갤럭시오락실', short: '오락실', x: 39, y: 48, w: 7, h: 6, roof: 'flat', wall: 'cement',
      sign: { text: '갤럭시 오락실', bg: '#2b2b6e', neon: true, neonCol: '#8a7aff' }, door: { dx: 3, to: 'arcade', when: '!phase:아침', closed: '셔터가 내려져 있다. "영업 오후 1시 ~"' } });
    b.building({ id: 'video', name: '영스타비디오', short: '비디오', x: 47, y: 48, w: 7, h: 6, roof: 'flat', wall: 'tileW', shopfront: true, goods: '#3a5a8a',
      sign: { text: '영스타 비디오', bg: '#d4a017', fg: '#2a221c' }, door: { dx: 3, to: 'video', when: '!phase:아침', closed: '"정오 개점" 팻말이 걸려 있다.' } });
    b.building({ id: 'police', name: '달무리파출소', short: '파출소', x: 58, y: 48, w: 9, h: 7, fh: 3, roof: 'flat', wall: 'police',
      sign: { text: '달무리 파출소', bg: '#1f3f7a' }, door: { dx: 4, to: 'police' } });
    b.building({ x: 70, y: 48, w: 7, h: 5, roof: 'flat', wall: 'tileW', shopfront: true, goods: '#d8e8e0', sign: { text: '달무리 약국', bg: '#2f7a5a' }, door: { dx: 3, style: 'glass' } });
    b.prop('car', 68, 56, { police: true, color: '#e8e8e8', look: '파출소 순찰차. 반짝이는 경광등이 달려 있다.' });
    b.prop('lamp', 29, 56); b.prop('lamp', 56, 56);
    b.prop('trash', 46, 55, { look: '쓰레기통. 비디오 대여 봉투가 몇 개 버려져 있다.' });
    b.prop('bike', 54, 54, { look: '"영스타비디오" 배달용 자전거. 뒷바구니에 테이프 봉투가 들어 있다.' });
    b.prop('aboard', 37, 56, { color: '#6b2f5e', look: '다방 입간판: "커피 · 쌍화차 · 생강차 — 계란 노른자 서비스"' });
    b.prop('vending', 38, 54, { look: '음료 자판기. 캔커피 200원.' });
    b.prop('trash', 21, 53);
    b.fill(0, 58, 80, 2, 'blockWall');
    b.fill(0, 60, 80, 3, 'bush');
  },
});
