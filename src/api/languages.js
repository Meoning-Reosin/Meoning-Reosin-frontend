// 지원 언어 목록 (명세 2). {items: [{code, name, name_ko, name_en, available}], default}
import { request } from './client.js'

export const listLanguages = () => request('/languages')
