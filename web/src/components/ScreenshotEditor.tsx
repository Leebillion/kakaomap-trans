import Konva from 'konva'
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Group, Image as KonvaImage, Layer, Rect, Stage, Text } from 'react-konva'
import type { PresetItem } from '../lib/excel'
import { loadImageFromFile } from '../lib/image'

export type EditorHandle = {
  downloadImage: () => Promise<void>
  shareImage: () => Promise<void>
}

type Props = {
  imageFile: File | null
  preset: PresetItem | null
  onLoadError: (message: string) => void
}

type LoadedImage = {
  el: HTMLImageElement
  url: string
  naturalWidth: number
  naturalHeight: number
}

function formatLine1(preset: PresetItem | null) {
  if (!preset) return '진열일자 : (선택 필요)'
  return `진열일자 : ${preset.displayDateKo}`
}

function formatLine2(preset: PresetItem | null) {
  if (!preset) return '점포명 : (선택 필요)'
  return `점포명 : ${preset.storeName}점`
}

function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return fetch(dataUrl).then((r) => r.blob())
}

export const ScreenshotEditor = forwardRef<EditorHandle, Props>(function ScreenshotEditor(
  { imageFile, preset, onLoadError },
  ref,
) {
  const stageRef = useRef<Konva.Stage | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [loaded, setLoaded] = useState<LoadedImage | null>(null)
  const [containerWidth, setContainerWidth] = useState<number>(0)
  const [groupPos, setGroupPos] = useState<{ x: number; y: number } | null>(null)

  const lines = useMemo(() => {
    return { line1: formatLine1(preset), line2: formatLine2(preset) }
  }, [preset])

  useEffect(() => {
    if (!containerRef.current) return
    const el = containerRef.current
    const ro = new ResizeObserver(() => {
      setContainerWidth(el.clientWidth)
    })
    ro.observe(el)
    setContainerWidth(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    let isCancelled = false
    async function run() {
      if (!imageFile) {
        setLoaded(null)
        setGroupPos(null)
        return
      }
      try {
        const img = await loadImageFromFile(imageFile)
        if (isCancelled) return
        setLoaded((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url)
          return {
          el: img.el,
          url: img.url,
          naturalWidth: img.el.naturalWidth,
          naturalHeight: img.el.naturalHeight,
          }
        })
        setGroupPos(null) // reset placement to center on new image
      } catch (err) {
        onLoadError(err instanceof Error ? err.message : '이미지 로딩에 실패했습니다.')
        setLoaded(null)
        setGroupPos(null)
      }
    }
    void run()
    return () => {
      isCancelled = true
    }
  }, [imageFile, onLoadError])

  useEffect(() => {
    return () => {
      if (loaded?.url) URL.revokeObjectURL(loaded.url)
    }
  }, [loaded?.url])

  // place overlay in center once we know stage size
  useEffect(() => {
    if (!loaded) return
    if (!containerWidth) return
    if (groupPos) return
    const stageW = containerWidth
    const stageH = (loaded.naturalHeight / loaded.naturalWidth) * stageW
    setGroupPos({ x: stageW / 2, y: stageH / 2 })
  }, [loaded, containerWidth, groupPos])

  const stageSize = useMemo(() => {
    if (!loaded) return { w: 0, h: 0 }
    const w = Math.max(1, containerWidth || 1)
    const h = (loaded.naturalHeight / loaded.naturalWidth) * w
    return { w, h }
  }, [loaded, containerWidth])

  const overlay = useMemo(() => {
    const fontSize = 18
    const paddingX = 14
    const paddingY = 10
    const gap = 6

    // approx width for wrapping; we intentionally keep fixed-width to avoid mobile reflow surprise.
    const maxTextWidth = 320

    const line1 = lines.line1
    const line2 = lines.line2

    // Rough estimate for background; Konva can measure, but keeping deterministic is fine for MVP.
    const bgW = maxTextWidth + paddingX * 2
    const bgH = paddingY * 2 + fontSize * 2 + gap

    return {
      fontSize,
      paddingX,
      paddingY,
      gap,
      maxTextWidth,
      bgW,
      bgH,
      line1,
      line2,
    }
  }, [lines])

  async function exportBlob(): Promise<Blob> {
    const stage = stageRef.current
    if (!stage) throw new Error('편집 화면이 아직 준비되지 않았습니다.')
    if (!loaded) throw new Error('스크린샷 이미지를 먼저 업로드해 주세요.')

    const stageW = stage.width()
    if (!stageW) throw new Error('캔버스 크기를 계산하지 못했습니다.')
    const pixelRatio = loaded.naturalWidth / stageW

    const dataUrl = stage.toDataURL({
      pixelRatio: Math.max(1, Math.min(4, pixelRatio)),
      mimeType: 'image/png',
    })
    return await dataUrlToBlob(dataUrl)
  }

  async function downloadImage() {
    const blob = await exportBlob()
    const url = URL.createObjectURL(blob)
    try {
      const a = document.createElement('a')
      a.href = url
      a.download = 'kakaomap-marked.png'
      document.body.appendChild(a)
      a.click()
      a.remove()
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  async function shareImage() {
    const blob = await exportBlob()
    const file = new File([blob], 'kakaomap-marked.png', { type: 'image/png' })
    const nav = navigator as Navigator & {
      canShare?: (data: { files: File[] }) => boolean
      share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>
    }
    if (!nav.share) {
      throw new Error('이 기기는 웹 공유를 지원하지 않습니다. “이미지 저장”을 사용해 주세요.')
    }
    if (nav.canShare && !nav.canShare({ files: [file] })) {
      throw new Error('이 기기는 파일 공유를 지원하지 않습니다. “이미지 저장”을 사용해 주세요.')
    }
    await nav.share({ files: [file], title: '카카오맵 스크린샷', text: '마킹된 이미지' })
  }

  useImperativeHandle(
    ref,
    () => ({
      downloadImage,
      shareImage,
    }),
    [loaded, stageSize.w],
  )

  return (
    <div className="editor" ref={containerRef}>
      {!loaded ? (
        <div className="editor__empty">스크린샷을 업로드하면 여기에서 편집할 수 있어요.</div>
      ) : (
        <Stage
          ref={(n) => {
            stageRef.current = n
          }}
          width={stageSize.w}
          height={stageSize.h}
          className="editor__stage"
        >
          <Layer>
            <KonvaImage image={loaded.el} x={0} y={0} width={stageSize.w} height={stageSize.h} />
          </Layer>
          <Layer>
            <Group
              x={groupPos?.x ?? 0}
              y={groupPos?.y ?? 0}
              draggable
              onDragEnd={(e) => setGroupPos({ x: e.target.x(), y: e.target.y() })}
              onTouchStart={(e) => {
                // Prevent page scrolling while dragging the overlay.
                e.evt.preventDefault()
              }}
            >
              <Rect
                x={-overlay.bgW / 2}
                y={-overlay.bgH / 2}
                width={overlay.bgW}
                height={overlay.bgH}
                fill="rgba(0,0,0,0.55)"
                cornerRadius={10}
              />
              <Text
                x={-overlay.maxTextWidth / 2}
                y={-overlay.bgH / 2 + overlay.paddingY}
                width={overlay.maxTextWidth}
                text={overlay.line1}
                fontSize={overlay.fontSize}
                fill="#fff"
                fontStyle="700"
                wrap="word"
              />
              <Text
                x={-overlay.maxTextWidth / 2}
                y={-overlay.bgH / 2 + overlay.paddingY + overlay.fontSize + overlay.gap}
                width={overlay.maxTextWidth}
                text={overlay.line2}
                fontSize={overlay.fontSize}
                fill="#fff"
                fontStyle="700"
                wrap="word"
              />
            </Group>
          </Layer>
        </Stage>
      )}
    </div>
  )
})

