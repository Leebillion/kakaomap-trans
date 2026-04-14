type Loaded = { el: HTMLImageElement; url: string }

export async function loadImageFromFile(file: File): Promise<Loaded> {
  const url = URL.createObjectURL(file)
  try {
    const el = await loadImage(url)
    return { el, url }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'))
    img.src = url
  })
}

