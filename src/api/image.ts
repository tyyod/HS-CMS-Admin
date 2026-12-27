import client from './client'

// 图片上传凭证签发结果
export interface UploadTokenResult {
  uptoken: string
  key: string
  upload_url: string
  deadline: number
}

// 编辑态预览地址
export interface ConfirmImageResult {
  image_uri: string
  image_url: string
}

// 签发上传凭证（COS 返回预签名 URL，置于 upload_url）
export const getUploadToken = (data: { uri: string; hash: string; size: number }) => {
  return client.post<UploadTokenResult>('/api/images/token', data)
}

// 直传成功后获取编辑态预览地址（只返地址，不写库）
export const confirmImage = (uri: string) => {
  return client.post<ConfirmImageResult>('/api/images/confirm', { uri })
}
