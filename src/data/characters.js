'use strict';
/* =========================================================================
 * 등장인물 데이터 — 외형(look)만으로 스프라이트·초상화가 그려진다.
 * file: 인물 파일에 자동으로 채워질 내용 (if 조건이 참이 되면 공개)
 * 이 파일은 2단계 기준. 각 챕터 단계에서 notes/alibi/rel이 더해진다.
 * ========================================================================= */
(function () {
  const C = G.def.char;

  /* ---------------- 수사반 ---------------- */
  C('dy', { name: '강도윤', short: '도윤', team: true, age: 35, job: '경위 · 특별수사반장', color: '#e8c76a', voice: 0.9,
    look: { skin: '#e8c29c', hair: '#1e1a18', hairStyle: 'short', top: '#b89a6a', topStyle: 'coat', shirt: '#e8e2d0', bottom: '#3a3a44', shoes: '#2a2420' },
    file: { summary: '플레이어. 말수가 적고 관찰력이 좋다.' } });
  C('bg', { name: '마봉구', short: '봉구', team: true, age: 48, job: '경사 · 고참', color: '#e0a060', voice: 0.75,
    look: { skin: '#d9a87c', hair: '#3a302a', hairStyle: 'balding', thickBrow: true, top: '#7a5a3a', topStyle: 'jacket', shirt: '#c9c0a8', belly: true, bottom: '#4a4a50', shoes: '#3a2a20' },
    file: { summary: '달무리동 출신이라고 큰소리치지만 길을 잘 잃는다. 먹는 얘기 담당.' },
    idle: ['배고프다… 시장 순댓국 냄새 안 나냐?'] });
  C('cr', { name: '유채린', short: '채린', team: true, age: 26, job: '순경 · 기록 담당', color: '#8ab8e8', voice: 1.35,
    look: { skin: '#f0cba8', hair: '#1e1a18', hairStyle: 'ponytail', accent: '#2f56a0', top: '#2c3e6b', topStyle: 'jacket', shirt: '#eef0f4', bottom: '#2a3350', shoes: '#1e1e24', acc: ['notebook'] },
    file: { summary: '법대 출신 메모광. 무표정으로 팀원들의 실수를 수첩에 적는다.' },
    idle: ['메모할 게 많은 동네네요.'] });
  C('tp', { name: '고태풍', short: '태풍', team: true, age: 31, job: '경장 · 행동대장', color: '#f08a6a', voice: 1.1,
    look: { skin: '#dcae84', hair: '#2a2018', hairStyle: 'spiky', top: '#4a6a9a', topStyle: 'denim', shirt: '#e8e2d0', bottom: '#2a3040', shoes: '#e8e2d0' },
    file: { summary: '몸이 먼저 나가는 열혈 형사. 오락실 고수.' },
    idle: ['반장님, 출동 준비 완료입니다!'] });

  /* ---------------- 주요 용의자 ---------------- */
  C('dh', { name: '임동하', order: 5, role: '오복사진관 사장', age: 32, job: '오복사진관 사장', color: '#b0d098', voice: 1.0,
    look: { height: 'tall', skin: '#ecc6a0', hair: '#2a2420', hairStyle: 'parted', glasses: 'round', top: '#c9b48a', topStyle: 'vest', shirt: '#e8e2d0', bottom: '#4a4a44', shoes: '#3a2a20', acc: ['camera'] },
    file: { summary: '1994년 이사 와 사진관을 열었다. 차분하고 친절하다.' },
    wrong: ['…사진이라면 언제든 뽑아 드릴 수 있는데요.', '이건 잘 모르겠네요.'] });
  C('kj', { name: '문경자', order: 6, role: '백조목욕탕 주인', age: 61, job: '백조목욕탕 주인', color: '#f0a8c0', voice: 0.95,
    look: { skin: '#e0b088', hair: '#d8d4cc', hairStyle: 'bun', top: '#d88aa0', topStyle: 'apron', apron: '#efe9d8', shirt: '#e8a8b8', bottom: '#c87890', bottomStyle: 'monpe', shoes: '#e8e2d0', old: true, acc: ['towel'] },
    file: { summary: '동네의 "목욕탕 할매". 식혜를 잘 내준다.' },
    wrong: ['아이고, 이 늙은이가 그런 걸 어떻게 알아.', '식혜나 한 잔 더 들어요.'] });
  C('mj', { name: '서미진', order: 3, role: '별다방 마담', age: 34, job: '별다방 마담', color: '#f07070', voice: 1.2,
    look: { skin: '#f2d0b0', hair: '#3a2218', hairStyle: 'wave', top: '#b8372e', topStyle: 'longcoat', shirt: '#f0e0d0', bottom: '#2a2224', bottomStyle: 'skirt', shoes: '#2a1a1a', lip: '#c8372e', earring: '#d9c46a' },
    file: { summary: '1992년 별다방을 열었다. 동네 소식통.' },
    wrong: ['형사님, 그게 저랑 무슨 상관이죠?', '쌍화차 식어요.'] });
  C('jw', { name: '차정우', order: 4, role: '갤럭시오락실 사장', age: 36, job: '갤럭시오락실 사장', color: '#d8b060', voice: 0.85,
    look: { height: 'tall', skin: '#dcae84', hair: '#1a1614', hairStyle: 'slick', glasses: 'horn', top: '#3a2a20', topStyle: 'jacket', shirt: '#2a2a2a', bottom: '#2a2a30', shoes: '#1a1a1a', acc: ['chain'] },
    file: { summary: '오락실 사장. 아이들한테는 엄하고 어른들한테는 싹싹하다.' },
    wrong: ['형사님, 장사 방해하실 거예요?', '그런 거 몰라요.'] });
  C('hs', { name: '오현수', order: 7, role: '영스타비디오 사장', age: 29, job: '영스타비디오 사장', color: '#f0d860', voice: 1.15,
    look: { height: 'short', skin: '#e8be94', hair: '#2a2018', hairStyle: 'short', hat: 'capBack', hatColor: '#2f56a0', top: '#e8e2d0', topStyle: 'apron', apron: '#d4a017', shirt: '#e8e2d0', bottom: '#3a4a6a', shoes: '#e8e2d0' },
    file: { summary: '영화광. 자전거로 비디오 배달도 한다.' },
    wrong: ['어… 그건 우리 가게 물건 아닌데요.', '영화 얘기라면 자신 있는데…'] });
  C('nc', { name: '남궁철', order: 2, role: '달무리파출소장', age: 52, job: '경위 · 달무리파출소장', color: '#8aa8e0', voice: 0.8,
    look: { skin: '#d4a27a', hair: '#2a2420', hairStyle: 'short', hat: 'police', top: '#3f4f6a', topStyle: 'uniform', belly: true, beard: 'mustache', bottom: '#2e3a50', shoes: '#1a1a1a' },
    file: { summary: '20년 넘게 달무리동을 지킨 파출소장. 사건을 빨리 끝내고 싶어 한다.' },
    wrong: ['그걸 왜 나한테 보여 주나.', '본청 양반들은 쓸데없는 걸 잘 모아 오는구먼.'] });

  /* ---------------- 피해자 ---------------- */
  C('hw', { name: '황만식', order: 0, role: '피해자 · 대박부동산 사장', victim: true, victimIf: 'ch>=1', age: 58, job: '대박부동산 사장 · 2차 재개발 추진위원장', color: '#b0b0b0', voice: 0.8,
    look: { skin: '#d8a880', hair: '#4a4a4a', hairStyle: 'slick', glasses: 'gold', top: '#5a5d66', topStyle: 'suit', tie: '#7a2a2a', shirt: '#e8e2d0', bottom: '#4a4d56', shoes: '#1a1a1a', old: true },
    file: { summary: '10월 13일(일) 밤, 자기 사무실에서 숨진 채 발견됐다.' } });
  C('dc', { name: '장두칠', order: 1, role: '그린빌라 공사장 십장', victimIf: 'ch>=2', age: 46, job: '그린빌라 공사장 십장', color: '#d8c070', voice: 0.7,
    look: { skin: '#c89468', hair: '#2a2018', hairStyle: 'short', hat: 'helmet', thickBrow: true, top: '#6a7a5a', topStyle: 'work', bottom: '#4a4a3a', shoes: '#3a2a1a', beard: 'stubble' },
    file: { summary: '공사장 십장. 성격이 불같다.' },
    wrong: ['뭐야, 그게.', '그딴 거 들이밀지 마쇼.'] });

  /* ---------------- 주변 인물 ---------------- */
  C('sg', { name: '변상구', order: 8, role: '은하수 슈퍼 주인', age: 63, job: '은하수 슈퍼(구멍가게) 주인', color: '#c8b8a0', voice: 0.85,
    look: { skin: '#d8a87c', hair: '#8a8478', hairStyle: 'bald', glasses: 'gold', top: '#7a6a5a', topStyle: 'running', bottom: '#5a5048', shoes: '#3a3028', old: true },
    file: { summary: '구멍가게 주인. 고양이 "나비"를 끼고 산다.' },
    wrong: ['돋보기를 써도 모르겠구먼.'] });
  C('jh', { name: '민준호', order: 9, role: '신문배달 소년 "깡통"', age: 14, job: '중학교 1학년 · 신문배달', color: '#98d898', voice: 1.5,
    look: { height: 'short', skin: '#e8be94', hair: '#1e1a18', hairStyle: 'buzz', top: '#5a8a5a', topStyle: 'jacket', shirt: '#e8e2d0', bottom: '#2a3a6a', shoes: '#e8e2d0', acc: ['bag'] },
    file: { summary: '별명은 "깡통". 삐삐 암호라면 모르는 게 없다.' },
    wrong: ['그게 뭔데요? 먹는 거예요?', '형사 아저씨, 그건 저도 몰라요.'] });
  C('sr', { name: '한소라', order: 10, role: '달무리초등학교 교사', age: 27, job: '달무리초등학교 교사', color: '#b8e898', voice: 1.25,
    look: { skin: '#f0cba8', hair: '#2a2018', hairStyle: 'bob', top: '#9ab86a', topStyle: 'jacket', shirt: '#f4f0e6', bottom: '#6a5a4a', bottomStyle: 'skirt', shoes: '#5a3a2a' },
    file: { summary: '올해 부임한 선생님. "우리 동네의 어제" 수업을 준비 중이다.' } });
  C('mb', { name: '공만복', order: 11, role: '만복상회 주인', age: 50, job: '시장 만복상회 주인', color: '#88c8d8', voice: 0.9,
    look: { skin: '#d8a87c', hair: '#2a2420', hairStyle: 'perm', top: '#e8e2d0', topStyle: 'apron', apron: '#3a6a8a', shirt: '#e8e2d0', belly: true, bottom: '#4a4a4a', shoes: '#2a2a2a' },
    file: { summary: '시장 소식통. 남의 일에 참견하는 게 낙이다.' },
    wrong: ['그건 우리 가게에서 안 파는 물건인데?'] });
  C('ms', { name: '육말순', order: 12, role: '장두칠이 세 든 집 주인', age: 70, job: '집주인', color: '#c8a8d8', voice: 0.9,
    look: { height: 'short', skin: '#d8a880', hair: '#c8c4bc', hairStyle: 'grandma', accent: '#7a5a8a', top: '#ece8de', topStyle: 'hanbok', bottom: '#5a4a6a', bottomStyle: 'monpe', shoes: '#e8e2d0', old: true, acc: ['cane'] },
    file: { summary: '윗골목 집주인 할머니.' } });
  C('yp', { name: '박용팔', order: 13, role: '시외버스 운전사', age: 55, job: '수원–달무리 시외버스 운전사', color: '#98b0d0', voice: 0.8,
    look: { skin: '#d4a27a', hair: '#3a3430', hairStyle: 'short', hat: 'driver', glasses: 'gold', top: '#2a3a5a', topStyle: 'jacket', shirt: '#c9c5bb', bottom: '#2a2a3a', shoes: '#1a1a1a', old: true },
    file: { summary: '수원과 달무리동을 오가는 시외버스 운전사.' } });
  C('bc', { name: '이병철', order: 2.5, role: '달무리파출소 순경', age: 24, job: '순경 · 달무리파출소', color: '#a8c8f8', voice: 1.2,
    look: { skin: '#ecc6a0', hair: '#1e1a18', hairStyle: 'short', hat: 'police', top: '#3f4f6a', topStyle: 'uniform', bottom: '#2e3a50', shoes: '#1a1a1a' },
    file: { summary: '달무리파출소의 젊은 순경. 성실하다.' },
    wrong: ['어… 그건 제가 판단할 수 있는 게 아니라서요.'] });
})();
