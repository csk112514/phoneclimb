// 광고 설정. AdSense 승인 후 client(ca-pub-...)와 각 자리의 slot 번호를 넣으면 광고가 나온다.
// 비어 있으면 광고 자리는 화면에 아무것도 차지하지 않는다.
export const ADSENSE_CLIENT = '';
export const AD_SLOTS = {
  home: '',       // Odd Lemma 첫 화면: 게임 목록 아래
  gameTop: '',    // 게임 소개 화면: 큰 그림 바로 아래
  gameBottom: '', // 게임 소개 화면: 마지막 Play 버튼 위
} as const;
