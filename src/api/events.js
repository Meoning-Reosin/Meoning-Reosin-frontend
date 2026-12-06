// 서울 행사 소식 API (명세 34). 서울시 문화행사 정보. 받아 오지 못하면 items=[], is_available=false
import { requestPublic } from './client.js'

export const listEvents = ({ size } = {}) => requestPublic('/events', { query: { size } })
