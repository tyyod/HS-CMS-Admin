import { getUploadToken, confirmImage, type ConfirmImageResult } from '../api/image'

// MIME -> 对象名扩展名
const ACCEPTED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp'
}

export interface UploadedImage {
  uri: string
  image_url: string
}

function readArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(file)
  })
}

// 计算文件 sha256（hex）
export async function sha256Hex(file: File): Promise<string> {
  const buffer = await readArrayBuffer(file)
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

// 直传：token -> PUT 七牛 -> confirm，返回 uri 与编辑态预览地址
export async function uploadImage(file: File): Promise<UploadedImage> {
  const ext = ACCEPTED_TYPES[file.type.toLowerCase()]
  if (!ext) {
    throw new Error('不支持的图片格式，仅支持 jpg、png、gif、webp')
  }
  if (file.size <= 0) {
    throw new Error('图片文件为空')
  }

  const hash = await sha256Hex(file)
  const uri = `images/${hash}.${ext}`

  const tokenRes = await getUploadToken({ uri, hash, size: file.size })
  const token = tokenRes.data
  if (!token || !token.uptoken || !token.upload_url) {
    throw new Error('签发上传凭证失败')
  }

  const form = new FormData()
  form.append('token', token.uptoken)
  form.append('key', token.key || uri)
  form.append('file', file)

  const resp = await fetch(token.upload_url, {
    method: 'POST',
    body: form
  })
  if (!resp.ok) {
    const text = await resp.text().catch(() => '')
    throw new Error(`图片上传失败（${resp.status}）${text}`)
  }

  const confirmRes = await confirmImage(uri)
  const result: ConfirmImageResult = confirmRes.data
  return {
    uri: result.image_uri,
    image_url: result.image_url
  }
}
