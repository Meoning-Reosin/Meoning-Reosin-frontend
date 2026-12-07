import { Link } from 'react-router-dom'

const haechiAndLogoContent = (t) => (
  <>
    <p>{t(
      '워크크를 열면 화면 아래에서 반겨주는 해치와, 홈 화면 위쪽에 찍힌 로고를 만나실 수 있어요. 명소의 이야기를 함께 찾아가는 워크크에서 두 모습이 각각 어떤 역할을 하는지 소개합니다.',
      'When you open Walk Creator Crew, Haechi greets you at the bottom of the screen and our logo sits at the top of Home. Here is what they mean for an app that helps you discover the stories behind the places you visit.',
    )}</p>

    <section>
      <h2>{t('산책길에서 만나는 도승지 해치', 'Meet Chief Royal Secretary Haechi')}</h2>
      <p>{t(
        '둥근 얼굴에 곱슬곱슬한 갈기, 짙은 남색 한복을 입은 해치는 워크크의 마스코트예요. 이번 공지에서는 금빛 장식과 관모를 갖춰 쓰고, 산책을 시작하는 분들에게 손을 흔들며 먼저 인사해요.',
        'With a round face, a curly mane, and a navy hanbok, Haechi is our mascot. Here, Haechi wears gold ornaments and an official hat and waves to greet you as you set out on your walk.',
      )}</p>
      <figure className="announcement-mascot">
        <div className="announcement-brand-image">
          <img
            src="/assets/announcements/haechi-wave.png"
            alt={t('남색 한복과 관모를 착용하고 한 손을 들어 인사하는 워크크 해치', 'Haechi waving in a navy hanbok and an official hat')}
            width="1113"
            height="1413"
            loading="lazy"
          />
        </div>
        <figcaption>{t('워크크 마스코트, 도승지 해치', 'Our mascot, Chief Royal Secretary Haechi')}</figcaption>
      </figure>
    </section>

    {/* 역사 설명 참고
        https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_30&levelId=kc_r300705
        https://encykorea.aks.ac.kr/Article/E0015740
    */}
    <section>
      <h2>{t('왜 ‘도승지 해치’인가요?', 'Why “Chief Royal Secretary”?')}</h2>
      <p>{t(
        <>조선의 <strong>승정원</strong>은 왕을 가까이에서 보좌하던 관청이에요. 왕의 명령을 각 관청에 전하고, 관청에서 올라온 보고는 왕에게 전달했어요. 그 승정원을 이끈 사람이 <strong>도승지</strong>였어요. 오늘날로 비유하면 왕의 비서실장에 가까운 역할이에요.</>,
        <>In the Joseon dynasty, the <strong>Royal Secretariat</strong> assisted the king directly. It relayed his orders to government offices and brought their reports back to him. Its head, the <strong>chief royal secretary</strong>, held a role similar to a modern chief of staff.</>,
      )}</p>
      <p>{t(
        <>워크크에서도 산책하는 분들의 질문을 먼저 듣고, 명소에 얽힌 이야기나 다음에 걸어볼 곳을 알려주는 비서가 있으면 좋겠다고 생각했어요. 그래서 해치에게 ‘도승지’라는 이름을 붙였어요. 산책 중 궁금한 게 있다면 화면 아래쪽의 <strong>AI 비서</strong> 버튼을 눌러 해치에게 물어보세요.</>,
        <>We gave Haechi this title because we wanted a guide who could listen to your questions, share stories about landmarks, and suggest where to walk next. Tap <strong>AI assistant</strong> near the bottom of the screen to ask Haechi a question on your walk.</>,
      )}</p>
    </section>

    <section>
      <h2>{t('도장을 찍은 듯한 로고', 'A logo inspired by a seal stamp')}</h2>
      <p>{t(
        <>로고 위쪽에는 끝이 살짝 올라간 <strong>한옥의 처마선</strong>을 담았어요. 그 아래에는 워크크의 이름을 줄인 <strong>‘ㅇㅋㅋ’</strong>를 새겼어요. 종이빛 배경 위의 짙은 인주색은 도장을 찍은 듯한 느낌을 줘요.</>,
        <>The curved <strong>eaves of a hanok</strong>, a traditional Korean house, form the top of the logo. Below them are <strong>“ㅇㅋㅋ,”</strong> the Korean initials of our name. Deep red ink against a paper-colored background gives it the look of a seal stamp.</>,
      )}</p>
      <p>{t(
        <>홈 화면의 <strong>WALK CREATOR CREW</strong> 옆에서 작은 로고를 만나실 수 있어요. 아래 그림에서 지붕의 윤곽과 그 안에 들어간 글자를 찾아보세요.</>,
        <>Look for the small logo next to <strong>WALK CREATOR CREW</strong> on Home. You can see the roofline and the lettering in the image below.</>,
      )}</p>
      <figure className="announcement-logo">
        <div className="announcement-brand-image">
          <img
            src="/assets/brand-logo.png"
            alt={t('워크크 로고', 'Walk Creator Crew logo')}
            width="190"
            height="170"
            loading="lazy"
          />
        </div>
      </figure>
    </section>

    <p>{t('다음 산책에서 해치가 반갑게 맞이할게요. 워크크에서 오늘 걷고 싶은 길을 찾아보세요.', 'Haechi will be there to greet you on your next walk. Find a route you would like to explore today.')}</p>
    <p className="announcement-signoff">{t('워크크 팀 드림', 'The Walk Creator Crew team')}</p>
  </>
)

const welcomeContent = (t) => (
  <>
    <p>{t(
      <>오늘부터 <strong>서울의 역사 명소를 발견하고, 그곳의 이야기를 들으며, 나만의 산책 코스를 만드는 워크크</strong>를 이용하실 수 있어요. 첫 서비스 지역은 서울입니다.</>,
      <>Walk Creator Crew is now available. <strong>Discover historic landmarks, listen to their stories, and build your own walking route</strong> in Seoul, our first city.</>,
    )}</p>

    <p>{t(
      '매일 지나던 길에서도 문득 돌담 너머가 궁금해질 때가 있죠. 이름만 알고 있던 궁궐에 들어서면, 그곳에 어떤 사람들이 머물렀는지 알고 싶어지기도 하고요. 워크크는 길 위에서 생긴 그런 궁금증을 풀고, 다음 걸음을 정하는 일이 쉬워지면 좋겠다는 생각에서 시작했어요.',
      'Even on a familiar street, you might wonder what lies beyond a stone wall. Step inside a palace you know only by name, and you may find yourself wondering who once lived there. We built Walk Creator Crew to help answer those questions and make it easier to decide where to go next.',
    )}</p>

    <figure className="announcement-photo">
      <img
        src="/api/v1/media/12/000.jpg"
        alt={t('서울 경복궁 경회루와 연못', 'Gyeonghoeru Pavilion and its pond at Gyeongbokgung Palace, Seoul')}
        width="1080"
        height="960"
        loading="lazy"
      />
      <figcaption>
        {t('서울 경복궁 경회루 연못 · 한국관광공사 TourAPI', 'Gyeonghoeru Pavilion pond, Seoul · Korea Tourism Organization TourAPI')}{' · '}
        <a href="https://www.kogl.or.kr/info/licenseType1.do" target="_blank" rel="noopener noreferrer">{t('공공누리 제1유형', 'KOGL Type 1')}</a>
      </figcaption>
    </figure>

    <p>{t(
      <>어디에서 출발할지 고민이라면 <strong>홈의 인기 여행 코스</strong>를 둘러보세요. 오늘 가까운 곳을 걷고 싶다면 하단의 <strong>관광지</strong>에서 지도와 목록을 함께 보며 첫 장소를 골라보세요. 경복궁 경회루처럼 이름은 익숙하지만 이야기는 잘 몰랐던 명소부터 시작해도 좋아요.</>,
      <>If you are wondering where to start, browse <strong>popular walks on Home</strong>. For somewhere nearby, tap <strong>Places</strong> below and pick your first stop from the map or list. You could start somewhere you know by name, such as Gyeonghoeru Pavilion at Gyeongbokgung Palace, and get to know its story.</>,
    )}</p>

    <p>{t(
      <>장소에 도착했다면 사진 아래에서 오디오 해설을 재생해 보세요. 눈앞의 장소를 바라보며 이야기를 듣거나, 해설 탭에서 대본을 읽을 수 있어요. 다시 방문할 곳은 찜해 두고, 한 번에 걸어 보고 싶은 장소들은 <strong>내 일정</strong>에 담아 들르는 순서를 정해 보세요.</>,
      <>When you arrive, play the audio guide below the photo. Listen as you look around, or read the transcript in the Audio guide tab. Save places you want to revisit, and put stops you want to visit together in <strong>My walks</strong> to arrange them in order.</>,
    )}</p>

    <figure>
      <div className="announcement-screens">
        <img
          src="/assets/announcements/home.png"
          alt={t('워크크 홈의 장소 이야기와 인기 여행 코스', 'Place stories and popular walks on the Walk Creator Crew home screen')}
          width="780"
          height="1688"
          loading="lazy"
        />
        <img
          src="/assets/announcements/guide.png"
          alt={t('워크크 장소 상세의 사진과 오디오 해설 화면', 'A place detail screen with a photo and an audio guide')}
          width="780"
          height="1688"
          loading="lazy"
        />
      </div>
      <figcaption>{t('워크크의 홈과 장소 해설 화면', 'The Walk Creator Crew home and place guide screens')}</figcaption>
    </figure>

    <p>{t(
      '긴 코스를 처음부터 준비하지 않아도 괜찮아요. 오늘 궁금한 서울의 장소 한 곳을 고르고, 이야기를 들으며 걸어보세요. 워크크에서 첫 산책을 함께하겠습니다.',
      'Start with one place in Seoul that you are curious about and listen to its story as you walk. Walk Creator Crew will be with you on your first walk.',
    )}</p>
    <p className="announcement-signoff">{t('워크크 팀 드림', 'The Walk Creator Crew team')}</p>
  </>
)

const suwonContent = (t) => (
  <>
    <p>{t(
      <>서울에서 시작한 워크크에 <strong>수원 지역</strong>이 추가됐어요. 이번에는 수원화성 성곽길을 따라 걸으며 성문과 수문, 정자를 함께 둘러볼 수 있도록 대표 장소를 소개합니다.</>,
      <>Walk Creator Crew started in Seoul and now covers <strong>Suwon</strong>. Follow the walls of Hwaseong Fortress to explore its gates, waterways, and pavilions.</>,
    )}</p>

    <figure className="announcement-photo">
      <img
        src="/assets/suwon-janganmun.jpg"
        alt={t('수원화성 장안문의 석벽과 성문', 'The stone walls and gate of Janganmun at Hwaseong Fortress, Suwon')}
        width="800"
        height="533"
        loading="lazy"
      />
      <figcaption>{t('수원화성 장안문', 'Janganmun Gate, Hwaseong Fortress')} · <a href="https://commons.wikimedia.org/wiki/File:Hwaseong.Fortress-Janganmun.01.jpg" target="_blank" rel="noopener noreferrer">d’n’c</a> · <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 2.0</a></figcaption>
    </figure>

    <section>
      <h2>{t('수원화성에서 먼저 만나볼 세 곳', 'Three stops at Hwaseong Fortress')}</h2>
      <ul>
        <li>
          <strong><Link to="/places/26" state={{ appParent: '/announcements/suwon' }}>{t('장안문', 'Janganmun Gate')}</Link></strong>
          {t('은 수원화성의 북문이에요. 성문 앞에서 큰 석축과 누각을 함께 바라보며 성곽 산책을 시작해 보세요.', ' is the north gate of Hwaseong Fortress. Start your walk in front of its stone walls and the pavilion above the gate.')}
        </li>
        <li>
          <strong><Link to="/places/27" state={{ appParent: '/announcements/suwon' }}>{t('화홍문(북수문)', 'Hwahongmun (North Watergate)')}</Link></strong>
          {t('에서는 수원천 위로 이어진 일곱 개의 아치를 볼 수 있어요. 성곽길을 걷다가 물길과 누각이 만나는 모습을 살펴보세요.', ' spans the Suwoncheon Stream with seven arches. Look for the pavilion above the water as you follow the walls.')}
        </li>
        <li>
          <strong><Link to="/places/28" state={{ appParent: '/announcements/suwon' }}>{t('방화수류정(동북각루)', 'Banghwasuryujeong (Northeast Pavilion)')}</Link></strong>
          {t('은 성곽에 자리한 정자예요. 주변을 걷다 보면 성벽 아래 연못인 용연도 함께 만날 수 있어요.', ' sits on the fortress wall. Walk around the area to find Yongyeon Pond below.')}
        </li>
      </ul>
    </section>

    <section>
      <h2>{t('워크크에서 수원 둘러보기', 'Explore Suwon in Walk Creator Crew')}</h2>
      <p>{t(
        <>홈의 <strong>‘새로 만나는 수원’</strong>에서 소개를 읽고 ‘지도에서 보기’를 누르면 수원 지역 지도가 열립니다. 처음 가는 분이라면 장안문에서 출발해 화홍문과 방화수류정을 이어서 둘러보세요. 세 장소를 내 일정에 담아 방문 순서와 예상 이동 시간을 확인할 수 있어요.</>,
        <>Open <strong>Discover Suwon</strong> from Home and choose “View on map” to see the area. For a first visit, start at Janganmun, then walk to Hwahongmun and Banghwasuryujeong. Add all three to My walks to see the order of stops and estimated travel times.</>,
      )}</p>
      <p>
        {t('출발하기 전에 현장 통행과 관람 안내를 확인해 주세요. 수원화성의 다른 성곽길이 궁금하다면 ', 'Check local access and visitor information before you set out. For more routes, see ')}
        <a href="https://www.suwon.go.kr/sw-www/sw-visitsuwon/sw-visitsuwon-02/sw-visitsuwon-02-03/sw-visitsuwon-02-03-03.jsp" target="_blank" rel="noopener noreferrer">{t('수원시 공식 성곽 코스 안내', 'the official Suwon fortress walking guide')}</a>
        {t('도 참고하실 수 있습니다.', '.')}
      </p>
    </section>

    <p className="announcement-signoff">{t('워크크 팀 드림', 'The Walk Creator Crew team')}</p>
  </>
)

const locationAudioContent = (t) => (
  <>
    <p>{t(
      '산책 중 내 위치를 기준으로 가는 길을 보거나, 눈앞에 있는 명소의 이야기를 듣고 싶을 때 사용할 수 있는 기능을 안내합니다. 장소 상세에서는 ‘정보’, ‘경로’, ‘해설’ 탭을 오가면서 필요한 내용을 확인할 수 있습니다.',
      'Here is how to get directions from your current location and listen to the story of a place you are visiting. On a place detail page, use the Info, Route, and Audio guide tabs to find what you need.',
    )}</p>
    <section>
      <h2>{t('현재 위치에서 가는 길 확인하기', 'Get directions from your location')}</h2>
      <p>{t(
        '관광지 지도의 내 위치 버튼이나 장소 상세 ‘경로’ 탭의 내 위치 확인 버튼을 눌러 주세요. 브라우저에서 위치 사용을 묻는 경우 허용하면 현재 위치를 기준으로 길을 확인할 수 있습니다. 위치 사용을 건너뛰어도 지도와 장소 소개는 둘러볼 수 있습니다.',
        'Tap the location button on the Places map or in the Route tab of a place detail page. If your browser asks for location access, allow it to get directions from where you are. You can still browse the map and place overviews if you skip location access.',
      )}</p>
    </section>
    <section>
      <h2>{t('해설 듣기와 대본 보기', 'Listen to the guide or read the transcript')}</h2>
      <p>{t(
        '장소 상세 사진 아래 재생 버튼을 누르면 해설을 들을 수 있습니다. 조용히 둘러보는 중이라면 ‘해설’ 탭에서 글로 읽어 보세요. 다른 장소에 얽힌 이야기가 궁금하다면 ‘관련 이야기 계속보기’에서 이어서 살펴볼 수 있습니다.',
        'Tap play below the photo on the place detail page to hear the audio guide. If you are exploring quietly, read the transcript in the Audio guide tab. Use the related stories link to discover more places and their stories.',
      )}</p>
    </section>
    <section>
      <h2>{t('이동 시간과 거리 안내', 'Travel times and distances')}</h2>
      <p>{t(
        '장소 사이의 도보 시간은 걸음 속도와 현장 상황에 따라 달라질 수 있습니다. 화면에 ‘추정’이 표시되면 참고용으로 활용하고, 출발 직전에는 지도 앱에서 경로를 한 번 더 확인해 주세요.',
        'Walking times between stops depend on your pace and local conditions. Use the estimates as a guide and check your route in a map app just before you leave.',
      )}</p>
    </section>
  </>
)

const planContent = (t) => (
  <>
    <p>{t(
      '둘러보다가 마음에 든 장소가 한두 곳 생겼다면, 다음 산책에 들를 곳을 미리 정리해 보세요. 워크크에서는 장소를 찜해 두고, 방문할 곳만 골라 하나의 일정에 담을 수 있습니다.',
      'Found a place or two you like? Save them for later, then choose the ones you want to visit and add them to a walk.',
    )}</p>
    <section>
      <h2>{t('장소를 저장하고 일정에 담는 순서', 'Save places and add them to a walk')}</h2>
      <ol>
        <li>{t(
          <><strong>다시 보고 싶은 곳은 찜하기.</strong> 관광지 목록이나 장소 상세에서 하트를 누르면 ‘내 찜 목록’에서 다시 찾을 수 있습니다.</>,
          <><strong>Save places you want to revisit.</strong> Tap the heart in a list or on a place detail page to add the place to your favorites.</>,
        )}</li>
        <li>{t(
          <><strong>실제로 걸을 장소만 일정에 담기.</strong> 장소 상세에서 ‘코스에 추가하기’를 누른 뒤 기존 일정에 넣거나 새 일정을 만들어 주세요. 같은 날에 들를 장소는 하나의 일정에 모으면 확인하기 편합니다.</>,
          <><strong>Add the places you plan to visit.</strong> Tap the add-to-course button on a place detail page and pick an existing walk or create a new one. Keep the stops for the same day in one walk so you can see them together.</>,
        )}</li>
        <li>{t(
          <><strong>출발하기 전에 순서 확인하기.</strong> 내 일정에서 들르는 순서를 조정하고, 장소를 옮길 때 걸리는 시간과 예상 거리를 확인해 주세요.</>,
          <><strong>Check the order before leaving.</strong> Reorder your stops in My walks and review the estimated time and distance between places.</>,
        )}</li>
      </ol>
    </section>
    <section>
      <h2>{t('일정에 표시되는 시간', 'How to use the time estimates')}</h2>
      <p>{t(
        '도보 이동 시간과 관람 시간은 산책 계획을 세울 때 참고하는 값입니다. 머무는 시간은 방문하는 날의 상황과 관심사에 따라 달라질 수 있어요. 일정 사이에 식사나 휴식을 넣을 예정이라면 그 시간도 여유 있게 잡아 주세요.',
        'The walking and visit times are estimates to help you plan. How long you stay depends on conditions that day and what you want to see. Leave extra time for a meal or a break if you plan to stop for one.',
      )}</p>
    </section>
  </>
)

export const ANNOUNCEMENTS = [
  {
    id: 'suwon',
    title: ['[공지] 새로운 서비스 지역, 수원을 지금 바로 만나보세요', '[Notice] Suwon is now available to explore'],
    publishedAt: '2026-12-07T00:30:00+09:00',
    content: suwonContent,
  },
  {
    id: 'location-audio',
    title: ['[공지] 산책 중 위치와 오디오 해설 이용 안내', '[Notice] Using location and audio guides on your walk'],
    publishedAt: '2026-12-07T00:20:00+09:00',
    content: locationAudioContent,
  },
  {
    id: 'plan',
    title: ['[공지] 찜한 장소로 나만의 산책 코스 만들기', '[Notice] Build a walk from your saved places'],
    publishedAt: '2026-12-07T00:10:00+09:00',
    content: planContent,
  },
  {
    id: 'haechi-and-logo',
    title: ['[소개] 워크크의 산책 친구 해치와 로고를 소개합니다', '[Introduction] Meet Haechi and get to know our logo'],
    publishedAt: '2026-12-06T00:00:00+09:00',
    content: haechiAndLogoContent,
  },
  {
    id: 'welcome',
    title: ['[공지] 서울의 이야기를 걷다, 워크크 첫 공개', '[Notice] Walk Creator Crew launches in Seoul'],
    publishedAt: '2026-12-05T00:00:00+09:00',
    content: welcomeContent,
  },
]
