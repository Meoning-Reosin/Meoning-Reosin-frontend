/**
 * 화면 주소(라우트) 목록. 주석의 S00 은 스토리보드 V2 화면 ID.
 *
 * 첫 진입: /opening(S01) → /language(S02) → /location(S06) → /privacy-consent(S06-A) → /(S07)
 * 이번 탭에서 첫 진입을 안 마쳤으면 홈(/)에 들어올 때 오프닝(또는 언어 선택)으로 보낸다.
 */
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell, { AppScreen } from './components/AppShell.jsx'
import { entryDone, introPlayed } from './lib/entryFlow.js'
import Account from './pages/Account.jsx'
import Capture from './pages/Capture.jsx'
import ComingSoon from './pages/ComingSoon.jsx'
import CourseDetail from './pages/CourseDetail.jsx'
import Courses from './pages/Courses.jsx'
import Credits from './pages/Credits.jsx'
import Events from './pages/Events.jsx'
import Favorites from './pages/Favorites.jsx'
import Home from './pages/Home.jsx'
import Itineraries from './pages/Itineraries.jsx'
import Invite from './pages/Invite.jsx'
import Journey from './pages/Journey.jsx'
import Language from './pages/Language.jsx'
import LocationConsent from './pages/LocationConsent.jsx'
import Login from './pages/Login.jsx'
import EmailSignup from './pages/EmailSignup.jsx'
import PasswordReset from './pages/PasswordReset.jsx'
import ChangePassword from './pages/ChangePassword.jsx'
import LoginDone from './pages/LoginDone.jsx'
import Menu from './pages/Menu.jsx'
import Opening from './pages/Opening.jsx'
import PlaceDetail from './pages/PlaceDetail.jsx'
import Places from './pages/Places.jsx'
import Explore, { LegacyPlacesDirectory } from './pages/Explore.jsx'
import PrivacyConsent from './pages/PrivacyConsent.jsx'
import Profile from './pages/Profile.jsx'
import PublicCourseDetail from './pages/PublicCourseDetail.jsx'
import PublicCourses from './pages/PublicCourses.jsx'
import RecognitionFailed from './pages/RecognitionFailed.jsx'
import RelatedPlaces from './pages/RelatedPlaces.jsx'
import Relation from './pages/Relation.jsx'
import Search from './pages/Search.jsx'
import Settings from './pages/Settings.jsx'
import Signup from './pages/Signup.jsx'
import Suwon from './pages/Suwon.jsx'
import Notifications from './pages/Notifications.jsx'

const Announcements = lazy(() => import('./pages/Announcements.jsx'))
const ItineraryDetail = lazy(() => import('./pages/ItineraryDetail.jsx'))
const SupportInquiry = lazy(() => import('./pages/SupportInquiry.jsx'))

/** 첫 진입을 마친 뒤에만 홈을 보여 준다. */
function EntryGate({ children }) {
  if (entryDone()) return children
  return <Navigate to={introPlayed() ? '/language' : '/opening'} replace />
}

// 카테고리에서 접근할 수 있지만 아직 연결된 기능 화면이 없는 항목.
const COMING_SOON = [
  ['/playlist', ['내 재생목록', 'My playlist']],
]

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route element={<AppScreen showTabs />}>
          {/* 하단 탭과 탭을 유지하는 연결 화면 */}
          <Route index element={<EntryGate><Home /></EntryGate>} />
          <Route path="/places" element={<Places />} />
          <Route path="/places/popular" element={<LegacyPlacesDirectory />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/capture" element={<Capture />} />
          <Route path="/itineraries" element={<Itineraries />} />
          <Route path="/profile" element={<Profile />} />

          {/* 탐색, 관광지 상세, 검색, 공개 코스 */}
          <Route path="/events" element={<Events />} />
          <Route path="/search" element={<Search />} />
          <Route path="/places/suwon" element={<Suwon />} />
          <Route path="/places/:placeId" element={<PlaceDetail />} />
          <Route path="/places/:placeId/related" element={<RelatedPlaces />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:courseId" element={<CourseDetail />} />
          <Route path="/community" element={<PublicCourses />} />
          <Route path="/community/:courseId" element={<PublicCourseDetail />} />
          <Route path="/community/:courseId/route" element={<Navigate to="..?map=open" relative="path" replace />} />

          {/* 계정과 저장 목록 */}
          <Route path="/account" element={<Account />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/favorites/walks" element={<Navigate to="/favorites?section=courses" replace />} />

          {/* 일정 상세와 동선, 초대, 알림 */}
          <Route
            path="/itineraries/:itineraryId"
            element={
              <Suspense fallback={null}>
                <ItineraryDetail />
              </Suspense>
            }
          />
          <Route
            path="/itineraries/:itineraryId/route"
            element={
              <Suspense fallback={null}>
                <ItineraryDetail initiallyOpen />
              </Suspense>
            }
          />
          <Route path="/itineraries/:itineraryId/journey" element={<Journey />} />
          <Route path="/itineraries/:itineraryId/chat" element={<Navigate to=".." relative="path" replace />} />
          <Route path="/invites/:token" element={<Invite />} />
          <Route path="/conversations" element={<Navigate to="/itineraries" replace />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route
            path="/announcements/:noticeId?"
            element={
              <Suspense fallback={null}>
                <Announcements />
              </Suspense>
            }
          />

          <Route path="/support/inquiry" element={<Suspense fallback={null}><SupportInquiry /></Suspense>} />

          {COMING_SOON.map(([path, title]) => (
            <Route key={path} path={path} element={<ComingSoon title={title} />} />
          ))}
        </Route>

        <Route element={<AppScreen />}>
          {/* 오프닝, 언어·동의, 인증과 독립 화면 */}
          <Route path="/opening" element={<Opening />} />
          <Route path="/language" element={<Language />} />
          <Route path="/location" element={<LocationConsent />} />
          <Route path="/privacy-consent" element={<PrivacyConsent />} />

          <Route path="/login" element={<Login />} />
          <Route path="/login/done" element={<LoginDone />} />
          <Route path="/login/reset" element={<PasswordReset />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/signup/email" element={<EmailSignup />} />
          <Route path="/account/password" element={<ChangePassword />} />

          <Route path="/menu" element={<Menu />} />
          <Route path="/places/:placeId/related/:targetId" element={<Relation />} />
          <Route path="/credits" element={<Credits />} />
          <Route path="/capture/camera" element={<Navigate to="/capture" replace />} />
          <Route path="/capture/review" element={<Navigate to="/capture" replace />} />
          <Route path="/capture/failed" element={<RecognitionFailed />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
