// base 경로(/phoneclimb/ 또는 /)를 붙인 내부 링크
export const url = (path = '') => import.meta.env.BASE_URL.replace(/\/?$/, '/') + path.replace(/^\//, '');
