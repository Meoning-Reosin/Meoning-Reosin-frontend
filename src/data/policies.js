/**
 * 약관 4종 문구 (S25 약관·개인정보 열람). 프로토타입 v4.2 의 storywalkPolicies 를 그대로 옮겼다.
 * 각 항목: title [한, 영], sections [[제목 [한, 영]], [본문 [한, 영]]], sources [한, 영, 주소]
 *
 */
const policies = {
  terms: {
    title: ["이용약관", "Terms of use"],
    sections: [
      [
        ["서비스 범위", "Scope"],
        [
          "ㅇㅋㅋ-Walk Creator Crew는 서울의 장소 탐색, 해설, 추천 코스와 여행 일정 기능을 제공하는 시연용 서비스입니다. 실제 인식·인증 등 연결 상태는 해당 화면에 표시합니다.",
          "ㅇㅋㅋ-Walk Creator Crew is a prototype for discovering places, listening to guides, exploring walks, and planning visits. Each screen indicates which integrations are active.",
        ],
      ],
      [
        ["콘텐츠 이용", "Content use"],
        [
          "사진과 해설은 표시된 출처와 이용 조건을 따릅니다. 사진이나 일정에 타인의 권리를 침해하는 내용 또는 공개를 원하지 않는 개인정보를 넣지 마세요.",
          "Follow the displayed source and usage conditions for photos and guides. Respect others’ rights and avoid including private information in photos or walks.",
        ],
      ],
      [
        ["외부 서비스와 현장 정보", "External services and visits"],
        [
          "지도, 공식 관광 해설, 행사 일정 등 외부 페이지에는 각 제공자의 약관이 적용됩니다. 방문 전 운영 여부와 예약 정보는 장소의 공식 안내를 확인해 주세요.",
          "External maps, official guides, and event listings have their own terms. Check official opening and booking information before visiting.",
        ],
      ],
      [
        ["변경 안내", "Changes"],
        [
          "기능과 약관에 변경이 생기면 적용 범위와 관련 안내를 업데이트합니다.",
          "We update this page when functionality or the scope of these terms changes.",
        ],
      ],
    ],
    sources: [["오디 이용약관", "Odii terms of use", "https://www.odii.kr/smarttour_web/setting/terms?lang=ko"]],
  },
  privacy: {
    title: ["개인정보 처리방침", "Privacy policy"],
    sections: [
      [
        ["처리 항목과 목적", "Data and purposes"],
        [
          "가입과 로그인을 위해 이메일과 소셜 로그인 제공자 및 계정 식별 정보를 처리합니다. 닉네임, 프로필 사진, 일정·찜·일정 대화는 계정과 함께 서버에서 관리합니다. 장소 인식을 요청하면 직접 고른 사진과, 위치 사용을 허용한 경우 현재 좌표를 처리합니다. 언어와 권한 선택 등 일부 설정은 브라우저에 저장합니다.",
          "We process your email address and, for social sign-in, your provider and account identifier. We store your nickname, profile photo, walks, favorites and walk messages with your account on our servers. When you request place recognition, we process your selected photo and your coordinates if you allowed location access. Some settings, such as language and permissions, are stored in your browser.",
        ],
      ],
      [
        ["보관과 삭제", "Retention and deletion"],
        [
          "계정 탈퇴 시 계정 정보, 올린 프로필 사진, 내가 만든 일정과 찜 등 계정 데이터가 삭제됩니다. 다른 사람의 일정에 남긴 대화는 탈퇴한 사용자로 표시될 수 있습니다. 장소 인식 결과와 선택 기록은 계정과의 연결을 끊은 뒤 남을 수 있습니다.",
          "Deleting your account removes your account information, uploaded profile photos, walks you created and favorites. Messages you left in other users’ walks may remain under a deleted-user label. Place recognition results and selections may remain after being unlinked from your account.",
        ],
      ],
      [
        ["외부 연결", "External connections"],
        [
          "지도의 배경을 불러오거나 오디 등 외부 페이지를 열면 해당 서비스에 일반 접속 정보가 전달될 수 있습니다. 지도 타일 요청은 화면에 표시하려는 지도 범위를 포함합니다.",
          "Loading a basemap or opening an external page such as Odii may send ordinary connection information to that service. Map-tile requests include the area shown on screen.",
        ],
      ],
      [
        ["열람과 설정 변경", "Review and controls"],
        [
          "앱에서 프로필과 일정을 확인하거나 수정할 수 있고, 마이페이지에서 계정 탈퇴를 요청할 수 있습니다. 기기 권한은 브라우저의 사이트 설정에서 변경할 수 있습니다.",
          "You can review and edit your profile and walks in the app and request account deletion from My Page. Manage device permissions in your browser’s site settings.",
        ],
      ],
    ],
    sources: [
      ["오디 개인정보 처리방침", "Odii privacy policy", "https://www.odii.kr/smarttour_web/setting/privacy?lang=ko"],
      [
        "개인정보보호위원회 작성 지침",
        "Korean privacy commission guidance",
        "https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS217&mCode=D010030040&nttId=11134",
      ],
    ],
  },
  location: {
    title: ["위치기반서비스 이용약관", "Location-based service terms"],
    sections: [
      [
        ["위치를 사용하는 기능", "Location features"],
        [
          "위치 사용을 허용하면 브라우저에서 받은 현재 좌표로 지도에 내 위치를 표시하고 가까운 역사 명소와 직선거리를 계산합니다.",
          "With permission, the app uses the location supplied by the browser to show you on the map and calculate nearby heritage places and straight-line distances.",
        ],
      ],
      [
        ["권한과 처리 범위", "Permission and processing"],
        [
          "브라우저에서 위치 사용을 허용하면 주변 장소 검색과 사진 인식 요청에 현재 좌표를 사용할 수 있습니다. 내 위치 주변으로 지도를 이동하면 그 화면 범위의 지도 타일을 외부 지도 제공자에게 요청합니다.",
          "With browser permission, your coordinates may be used in nearby place searches and photo recognition requests. Centering the map on your location requests tiles for that view from the map provider.",
        ],
      ],
      [
        ["거부와 철회", "Declining and revoking"],
        [
          "위치를 쓰지 않아도 검색, 장소 상세와 일반 지도를 이용할 수 있습니다. 브라우저 사이트 설정에서 위치 접근을 차단하거나 이전 선택을 바꿀 수 있습니다.",
          "Search, place details, and the general map remain available without location. You can block location or change your choice in the browser’s site settings.",
        ],
      ],
    ],
    sources: [
      [
        "오디 위치기반서비스 이용약관",
        "Odii location terms",
        "https://www.odii.kr/smarttour_web/setting/terms/gps?lang=ko",
      ],
    ],
  },
  photos: {
    title: ["카메라·갤러리 이용약관", "Camera and gallery terms"],
    sections: [
      [
        ["접근 범위", "Access scope"],
        [
          "촬영을 선택하면 기기 카메라가 열리거나 브라우저가 카메라 권한을 요청합니다. 갤러리에서는 사용자가 직접 선택한 사진만 읽습니다. 프로필 사진 변경도 선택한 사진만 사용합니다.",
          "Choosing capture opens the device camera or prompts for browser permission. The gallery reads only the photo you select. Profile photo editing also uses only the selected photo.",
        ],
      ],
      [
        ["사진 사용과 보관", "Photo use and storage"],
        [
          "장소 인식을 요청하면 촬영하거나 선택한 사진을 서버로 전송해 처리합니다. 프로필 사진은 계정에 저장되며 프로필에서 삭제하거나 바꿀 수 있습니다.",
          "When you request place recognition, the photo you take or select is sent to the server for processing. Your profile photo is stored with your account and can be removed or changed from your profile.",
        ],
      ],
      [
        ["사진 학습 이용 (선택)", "Use of photos for training (optional)"],
        [
          "인식에 제출한 사진을 향후 장소 인식 모델 학습에 사용하는 데 대한 동의는 별도로 선택합니다. 학습에 동의하지 않아도 장소 인식을 이용할 수 있습니다.",
          "You can separately choose whether to agree to future use of photos submitted for place recognition to train the recognition model. Photo recognition is available without training consent.",
        ],
      ],
      [
        ["권한 변경", "Managing permissions"],
        [
          "카메라를 허용하지 않아도 갤러리에서 사진을 고르거나 장소를 검색할 수 있습니다. 카메라 권한은 브라우저나 기기 설정에서 바꾸고, 사진·학습 선택은 앱 설정에서 다시 정할 수 있습니다.",
          "If you decline camera access, you can choose a photo from the gallery or search by place name. Manage camera access in browser or device settings, and reset photo or training choices in app settings.",
        ],
      ],
    ],
    sources: [
      [
        "Google 지도 사진 권한 안내",
        "Google Maps photo permissions",
        "https://support.google.com/maps/answer/10204872?hl=en-GB",
      ],
      [
        "Android 사진 접근 안내",
        "Android photo access guidance",
        "https://developer.android.com/privacy-and-security/minimize-permission-requests",
      ],
    ],
  },
};

export default policies
