import { requestPublic } from './client.js'

/** 홈과 전체 코스 목록에서 사용하는 추천·공개 코스 피드. */
export const listCourseFeed = (query) => requestPublic('/course-feed', { query })
