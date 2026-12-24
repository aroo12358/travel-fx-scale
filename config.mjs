// 사이트 전체에서 쓰는 설정. 비밀 값은 여기에 두지 않습니다(API 키는 환경 변수 GENRANK_API_KEY).
export const config = {
  name: '여행 환율 저울',
  category: 'places-travel-countries',
  language: 'ko',
  siteUrl: (process.env.SITE_URL || '').replace(/\/$/, ''),
  repoUrl: process.env.REPO_URL || '',
  windowYears: 10,
  // 물가 차이 때문에 무게가 이보다 크게(15%) 부풀거나 줄어든 나라는 환율만으로 재지 않습니다.
  distortion: 1.15,
};
