# kakaomap-trans

카카오맵 스크린샷에 **진열일자(요일) / 점포명** 텍스트를 올리고 드래그로 위치를 맞춘 뒤 저장·공유하는 모바일 웹앱입니다. 앱 소스는 `web/` 디렉터리에 있습니다.

## 로컬 실행

```bash
cd web
npm install
npm run dev
```

## GitHub에 올리기

1. 이 폴더(`kakaomap_trans`)가 **독립 Git 저장소**인지 확인합니다. (상위 홈 폴더에 `.git`만 있고 여기에는 없으면 `git init`으로 여기서 새로 만듭니다.)
2. 커밋 후 원격을 추가하고 푸시합니다.

```bash
cd kakaomap_trans
git init
git add .
git commit -m "Initial commit: screenshot mark web app"
git branch -M main
```

GitHub에서 빈 저장소를 만든 뒤:

```bash
git remote add origin https://github.com/<계정>/<저장소>.git
git push -u origin main
```

또는 GitHub CLI:

```bash
gh repo create <저장소이름> --public --source=. --remote=origin --push
```

## Vercel 배포

1. [Vercel](https://vercel.com)에서 **New Project** → 방금 만든 GitHub 저장소를 연결합니다.
2. **Root Directory**를 `web`으로 설정합니다. (모노레포이므로 필수에 가깝습니다.)
3. Framework는 **Vite**로 자동 인식됩니다. Build: `npm run build`, Output: `dist` (기본값).
4. Deploy.

`web/vercel.json`에 동일한 빌드 설정을 넣어 두었습니다.

### 빌드 참고

Windows 일부 환경에서 로컬 `npm run build`가 비정상 종료되는 경우가 있습니다. Vercel은 Linux에서 빌드하므로 **클라우드 빌드는 성공할 수 있습니다.** 로컬이 실패하면 Vercel 로그를 확인하세요.
