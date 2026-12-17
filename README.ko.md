<div align="center">

# <img src="assets/icon.svg" width="40" height="40" align="center" alt=""> img2drawing-live2d

**에이전트와 함께 2.5D 캐릭터를 그리고 브라우저에서 표정과 동작을 연출하세요.**

[![Software Apache 2.0](https://img.shields.io/badge/code-Apache--2.0-24567A)](LICENSE) [![Docs CC BY 4.0](https://img.shields.io/badge/docs-CC_BY_4.0-356D64)](NOTICE.md) [![Noncommercial example characters](https://img.shields.io/badge/characters-noncommercial-92415E)](ASSET-LICENSE.md) [![Python 3.10 and newer](https://img.shields.io/badge/Python-3.10%2B-45546A)](requirements.txt)

**[전시관](https://ictseoyoungmin.github.io/img2drawing-live2d/?lang=ko)** · [스킬 다운로드](https://ictseoyoungmin.github.io/img2drawing-live2d/downloads/img2drawing-live2d.zip) · [요청 예시](#prompts) · [라이선스](#licenses) · [English](README.md)

</div>

| **[Solene ↗](https://ictseoyoungmin.github.io/img2drawing-live2d/players/Solene.html?lang=ko)** | **[Yura ↗](https://ictseoyoungmin.github.io/img2drawing-live2d/players/Yura.html?lang=ko)** | **[Rin ↗](https://ictseoyoungmin.github.io/img2drawing-live2d/players/Rin.html?lang=ko)** |
|:---:|:---:|:---:|
| [![Solene · 표정 연기](docs/media/Solene-acting.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/?portrait=Solene&lang=ko) | [![Yura · 표정 연기](docs/media/Yura-acting.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/?portrait=Yura&lang=ko) | [![Rin · 표정 연기](docs/media/Rin-acting.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/?portrait=Rin&lang=ko) |
| [▶ 표정 연기](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Solene-acting.mp4) · [작화](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Solene-replay.mp4) · [회전](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Solene-turn.mp4) | [▶ 표정 연기](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Yura-acting.mp4) · [작화](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Yura-replay.mp4) · [회전](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Yura-turn.mp4) | [▶ 표정 연기](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Rin-acting.mp4) · [작화](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Rin-replay.mp4) · [회전](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Rin-turn.mp4) |

캐릭터를 누르면 전시관에서 시선과 표정을 조작할 수 있습니다. **표정 연기**는 16초 전체 영상, **작화**는 두 액션 단위 타임랩스, **회전**은 고정 카메라에서 촬영한 60fps 영상입니다.

Spatial Ink는 눈꺼풀과 머리카락, 가려진 부분까지 편집 가능한 곡선으로 그립니다. 같은 경로를 HTML 편집기와 기본 표정 12종, 레이어 내보내기에 사용합니다. 세 예제의 참고 이미지는 제작자가 GPT로 생성했습니다. **[예제 캐릭터의 상업적 이용을 금지합니다.](ASSET-LICENSE.md)**

## 스튜디오 열기

[전시관](https://ictseoyoungmin.github.io/img2drawing-live2d/?lang=ko)에서 캐릭터를 선택하고 **스튜디오 열기**를 누르세요.

[![세 각도와 헤어 물성을 조정하는 편집기](docs/media/Studio.gif)](docs/media/Studio.mp4)

1. 전시관에서 캐릭터를 고르고 HTML을 저장한다. 해당 파일은 오프라인에서 실행할 수 있다.
2. **파츠 편집**에서 얼굴 그룹과 왼쪽 눈을 선택한다. 이름이나 번호로 검색하거나 그림을 반복해서 눌러 겹친 레이어를 순환한다. 좌우 표기는 화면 기준이다.
3. 하이라이트를 켜서 범위를 확인한다. 그룹 잠금과 파츠 잠금, 표시 상태와 불투명도는 따로 관리한다.
4. 정면과 양쪽 회전 썸네일을 비교한다. 정면 곡선은 공통 원형에, 회전 키는 해당 방향에 영향을 준다. 깊이 또는 부착점을 바꾼 뒤 다시 세 각도를 확인한다.
5. 굵은 머리와 잔머리의 반응이 같다면 가닥 종류, 관성, 주파수와 감쇠를 확인한다. 첫 단계로 모근과 끝의 위치가 맞는지 점검한다. 같은 덩어리의 하이라이트는 본체와 같은 가이드를 쓴다.
6. 실행 취소와 다시 실행을 확인한다. 수정한 HTML과 JSON을 내려받아 새 탭에서 다시 연다. 탭을 닫기 전에 저장해야 한다.

<a id="prompts"></a>

## 에이전트에 요청하기

[설치용 ZIP](https://ictseoyoungmin.github.io/img2drawing-live2d/downloads/img2drawing-live2d.zip)을 풀어 에이전트의 스킬 폴더에 넣고 목록을 새로 고칩니다. [작화 환경](README.md#install-and-make-a-portrait)을 준비하고 직접 권리를 확보한 원화를 첨부하세요. 클라이언트에 따라 스킬 호출 기호는 다를 수 있습니다.

**원화 한 장으로 새 캐릭터 제작**

~~~text
@img2drawing-live2d 첨부한 원화를 편집 가능한 벡터 파츠로 직접 그려줘.
앞머리에 가려진 귀와 정수리 뒤쪽까지 복원하고 좌우 34도 회전을 확인해줘.
오프라인 HTML, 모델 JSON, 두 액션 단위 작화 타임랩스를 만들어줘.
~~~

**기존 캐릭터의 표정과 모발 수정**

~~~text
@img2drawing-live2d 첨부한 HTML을 다시 열고 정면 작화는 유지해줘.
시선이 고개보다 먼저 움직이고 미소에서 윙크로 자연스럽게 이어지게 해줘.
굵은 머리와 잔머리의 관성을 다르게 조정하고 방향을 바꿀 때 옷깃을 확인해줘.
새 HTML과 표정 연기 MP4를 저장해줘.
~~~

## 작화 타임랩스

레이어를 만드는 첫 단계부터 마지막 획까지 두 액션마다 한 프레임씩 재생합니다. GIF를 누르면 원본 MP4에서 작화 순서와 세부 파츠를 더 크게 볼 수 있습니다.

| Solene | Yura | Rin |
|:---:|:---:|:---:|
| [![Solene · 작화 타임랩스](docs/media/Solene-replay.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Solene-replay.mp4) | [![Yura · 작화 타임랩스](docs/media/Yura-replay.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Yura-replay.mp4) | [![Rin · 작화 타임랩스](docs/media/Rin-replay.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Rin-replay.mp4) |
| 1,048 액션 | 606 액션 | 717 액션 |

## 원화 없이 작화 코드 재현

저장소 루트에서 `python tools/draw_solene.py out/solene --full --replay`를 실행한다. 등록용 흰 도화지에서 [직접 작성한 작화 코드](examples/solene/)로 레이어 134개와 경로 914개를 만든다. 배포 모델과 수치·키폼 일치 여부를 검사하고, 편집 가능한 HTML과 레이어 파일, 525프레임의 작화 영상을 저장한다.

## 직접 작화와 파일 구성

[설치 명령](README.md#install-and-make-a-portrait)에 따라 준비한 다음 [작화 형식](references/drawing.md)과 [공간 리깅](references/spatial.md)을 읽는다. 새 프로젝트에서 start는 도화지와 빈 작화 계획을 만든다. 원화 등록만으로 작화가 완성되지는 않는다.

- 원화 눈축을 측정해 얼굴 중심, 동공 간격, 턱과 옷깃을 정한다. 기울어진 원화는 baseRoll에 눈축 각도를 입력한다.
- 정수리 뒤쪽과 목덜미부터 겹침을 닫는다. 얼굴, 귀, 눈과 입, 앞머리와 장식을 순서대로 작업한다. 루트부터 끝까지 꺾임이 없는지 양쪽 34°와 위아래 조합에서 확인한다.
- 표정을 닫힌 입에서 시작하면 발화 구간 사이에 입이 닫힌다. Solene처럼 웃는 원화는 portraitPose와 grin 키로 원화 표정을 따로 저장한다.
- 작화 타임랩스는 액션 0부터 시작한다. 레이어 생성도 포함해 두 액션마다 한 프레임을 만들고 마지막이 홀수면 마지막 상태를 추가한다. 편집본을 불러온 세션의 순서는 최종 레이어와 경로를 재구성한 기록이다.
- 프로덕션 파일은 portrait.json, session.checkpoint.json, 등록 원화와 작화 계획을 함께 보존한다. PSD와 ORA는 입 내부를 확인할 수 있는 한 포즈를 내보낸 결과다. 리깅을 편집하려면 JSON과 HTML을 유지한다.

## 검증과 한계

원화의 모자챙과 손처럼 여러 파츠가 동시에 만나는 곳은 정지 자세와 방향 전환을 모두 확인한다. [독립 검수 절차](tests/independent/README.md)는 시선, 눈 감기, 모발 끝점, 프레임 간 차이와 손의 접촉을 검사한다. 실제 브라우저에서 보이는 모습도 직접 살펴봐야 한다.

이 엔진은 2.5D 곡선 렌더러다. 지정한 지점에서 접촉을 보정하며 모든 가닥의 3D 충돌을 보장하지 않는다. 합성한 급회전에서는 Rin의 옆머리가 옷깃을 통과하는 순간 잠깐 가속할 수 있다. 외부 얼굴 계수 입력을 받으며 카메라 검출기는 포함하지 않는다. Cubism 바이너리 변환은 별도 도구가 필요하다. [코드와 예제의 이용 범위](NOTICE.md)를 확인한다.

<a id="licenses"></a>

## 라이선스

| 대상 | 이용 조건 |
|---|---|
| 엔진·편집기·SDK·스킬과 범용 코드 | [Apache-2.0](LICENSE) 조건에 따라 상업적 이용 가능 |
| 설명 문서 본문 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)에 따라 출처·라이선스 링크·변경 사항 표시 |
| Solene·Yura·Rin | [예제 캐릭터 이용 조건](ASSET-LICENSE.md)에 따라 모델 데이터, 캐릭터별 작화 명령, HTML 내장 그림, 이미지와 영상의 **상업적 이용 금지** |

직접 권리를 확보한 독립 캐릭터로 엔진을 상업적으로 사용할 수 있습니다. 예제 캐릭터의 색상이나 파일 형식을 바꿔도 이용 제한은 유지됩니다. [출처와 적용 범위](NOTICE.md) · [스킬 지침](SKILL.md) · [검증 결과](tests/results/)
