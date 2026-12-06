/**
 * 공개 코스 카드 (프로토타입 publicCard). 전체 공개 코스(S22), 찜한 공개 코스(S21-A)에서 쓴다.
 *   <PublicCourseCard course={card} rank={1} next="/community" onUnsaved={...} />
 * 사진 · 순위 · 제목 · 작성자 · 장소 수 → 아래 찜 버튼.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useCourseBookmark from '../lib/useCourseBookmark.js'
import Icon from './icons.jsx'
import Photo from './Photo.jsx'
import PublicCourseCopyButton from './PublicCourseCopyButton.jsx'

export default function PublicCourseCard({ course, rank, next, onUnsaved, onBookmarkChange }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [copying, setCopying] = useState(false)
  const bookmark = useCourseBookmark(course, {
    next,
    onChange: (saved, id, count) => {
      onBookmarkChange?.(saved, id, count)
      if (!saved) onUnsaved?.(id)
    },
  })
  const copyButton = (
    <PublicCourseCopyButton
      course={course}
      next={next}
      className="public-course-copy"
      disabled={Boolean(onUnsaved) && bookmark.busy}
      onBusyChange={onUnsaved ? setCopying : undefined}
      onRemovedFromSaved={onUnsaved}
    />
  )

  return (
    <article className="sw-card">
      <button className="sw-card-link" onClick={() => navigate(`/community/${course.course_id}`, { state: { appParent: next } })}>
        <Photo src={course.thumbnail_url} label={course.title} />
        {rank !== undefined && <span className="sw-rank">{rank}</span>}
        <h3>{course.title}</h3>
        <p className="small">
          {course.author.nickname}
          {course.is_mine && t(' (나)', ' (me)')} · {course.place_count}
          {t('곳', ' stops')}
        </p>
      </button>
      <div className="public-card-actions">
        {onUnsaved && copyButton}
        <button
          type="button"
          className="sw-save"
          aria-label={bookmark.saved ? t(`${course.title} 찜 해제`, `Remove ${course.title} from saves`) : t(`${course.title} 찜하기`, `Save ${course.title}`)}
          aria-pressed={bookmark.saved}
          disabled={bookmark.busy || copying}
          onClick={bookmark.toggle}
        >
          <Icon name="heart" />
          {t('찜', 'Save')} {bookmark.count}
        </button>
        {!onUnsaved && copyButton}
      </div>
    </article>
  )
}
