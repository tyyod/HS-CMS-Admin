import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { sha256Hex, uploadImage } from '../src/utils/imageUpload'

const mocks = vi.hoisted(() => ({
  getUploadToken: vi.fn(),
  confirmImage: vi.fn()
}))

vi.mock('../src/api/image', () => mocks)

describe('imageUpload', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sha256Hex 计算文件摘要', async () => {
    const file = new File(['hello'], 'a.txt', { type: 'text/plain' })
    await expect(sha256Hex(file)).resolves.toBe(
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'
    )
  })

  it('直传流程：签发预签名 -> PUT COS -> confirm', async () => {
    const hash = '2d711642b726b04401627ca9fbac32f5c8530fb1903cc4db02258717921a4881'
    const uri = `images/${hash}.jpg`
    const presigned = `https://bucket-1250000000.cos.ap-guangzhou.myqcloud.com/${uri}?sign=abc`
    mocks.getUploadToken.mockResolvedValue({
      data: { uptoken: presigned, key: uri, upload_url: presigned }
    })
    mocks.confirmImage.mockResolvedValue({
      data: { image_uri: uri, image_url: `https://img.jygf.site/${uri}` }
    })
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '' })
    vi.stubGlobal('fetch', fetchMock)

    const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' })
    const result = await uploadImage(file)

    expect(mocks.getUploadToken).toHaveBeenCalledWith({ uri, hash, size: 1 })
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe(presigned)
    expect(options.method).toBe('PUT')
    expect(options.body).toBe(file)
    expect(options.headers['Content-Type']).toBe('image/jpeg')
    expect(result.uri).toBe(uri)
    expect(result.image_url).toContain('https://img.jygf.site')
  })

  it('拒绝非图片类型', async () => {
    await expect(uploadImage(new File(['x'], 'a.txt', { type: 'text/plain' }))).rejects.toThrow()
  })
})
