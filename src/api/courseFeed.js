import { request } from './client.js'

/** 홈과 전체 코스 목록에서 사용하는 추천·공개 코스 피드. */
export const listCourseFeed = (query) => request('/course-feed', { query })

export const getCustomCourses = () => request('/custom-courses')
