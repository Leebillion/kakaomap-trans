import './App.css'
import { useMemo, useRef, useState } from 'react'
import { ScreenshotEditor, type EditorHandle } from './components/ScreenshotEditor'
import { readItemsFromExcelFile, type PresetItem } from './lib/excel'

function App() {
  const editorRef = useRef<EditorHandle | null>(null)

  const [excelItems, setExcelItems] = useState<PresetItem[]>([])
  const [excelError, setExcelError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return excelItems
    return excelItems.filter((it) => {
      const hay = `${it.displayDateKo} ${it.storeName}`.toLowerCase()
      return hay.includes(q)
    })
  }, [excelItems, search])

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = useMemo(() => {
    if (!selectedId) return null
    return excelItems.find((x) => x.id === selectedId) ?? null
  }, [excelItems, selectedId])

  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)

  return (
    <>
      <header className="header">
        <div className="header__inner">
          <div className="header__title">
            <div className="header__h1">카카오맵 스크린샷 마킹</div>
            <div className="header__sub">
              스크린샷 업로드 → (엑셀에서 선택) → 2줄 텍스트 드래그 → 저장/공유
            </div>
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="panel">
          <div className="panel__block">
            <div className="panel__label">1) 엑셀(일자/점포명) 업로드 (선택)</div>
            <input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={async (e) => {
                const f = e.target.files?.[0] ?? null
                if (!f) return
                setExcelError(null)
                try {
                  const items = await readItemsFromExcelFile(f)
                  setExcelItems(items)
                  setSelectedId(items[0]?.id ?? null)
                } catch (err) {
                  setExcelItems([])
                  setSelectedId(null)
                  setExcelError(
                    err instanceof Error ? err.message : '엑셀을 읽는 중 오류가 발생했습니다.',
                  )
                }
              }}
            />
            {excelError ? <div className="panel__error">{excelError}</div> : null}
            <div className="panel__hint">
              헤더는 <code>일자</code>, <code>점포명</code> (공백 없이) 필요. 파일은 <code>.xlsx</code> 권장.
            </div>
          </div>

          <div className="panel__block">
            <div className="panel__label">2) 텍스트 선택(A: 검색 + 선택)</div>
            {excelItems.length ? (
              <>
                <input
                  className="panel__search"
                  placeholder="검색: 예) 4/14, GS25, 강남…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <div className="panel__list" role="listbox" aria-label="미리 입력 리스트">
                  {filteredItems.map((it) => {
                    const active = it.id === selectedId
                    return (
                      <button
                        type="button"
                        key={it.id}
                        className={active ? 'panel__item panel__item--active' : 'panel__item'}
                        onClick={() => setSelectedId(it.id)}
                      >
                        <div className="panel__itemTitle">{it.storeName}점</div>
                        <div className="panel__itemSub">{it.displayDateKo}</div>
                      </button>
                    )
                  })}
                </div>
              </>
            ) : (
              <div className="panel__hint">
                엑셀 업로드를 하지 않으면 기본값을 직접 입력할 수 있어요.
              </div>
            )}
          </div>

          <div className="panel__block">
            <div className="panel__label">3) 스크린샷 업로드</div>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null
                setImageError(null)
                setImageFile(f)
              }}
            />
            {imageError ? <div className="panel__error">{imageError}</div> : null}
          </div>

          <div className="panel__block">
            <div className="panel__label">4) 저장/공유</div>
            <div className="panel__actions">
              <button
                type="button"
                className="btn"
                disabled={!imageFile}
                onClick={async () => {
                  try {
                    await editorRef.current?.downloadImage()
                  } catch (err) {
                    setImageError(
                      err instanceof Error ? err.message : '이미지 저장 중 오류가 발생했습니다.',
                    )
                  }
                }}
              >
                이미지 저장
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={!imageFile}
                onClick={async () => {
                  try {
                    await editorRef.current?.shareImage()
                  } catch (err) {
                    setImageError(
                      err instanceof Error ? err.message : '공유 중 오류가 발생했습니다.',
                    )
                  }
                }}
              >
                공유(지원 기기)
              </button>
            </div>
            <div className="panel__hint">
              텍스트 박스를 눌러 잡고 드래그해서 “주소 위치 위”로 옮긴 뒤 저장하세요.
            </div>
          </div>
        </section>

        <section className="canvasWrap" aria-label="편집 화면">
          <ScreenshotEditor
            ref={editorRef}
            imageFile={imageFile}
            preset={selected}
            onLoadError={(msg) => setImageError(msg)}
          />
        </section>
      </main>
    </>
  )
}

export default App
