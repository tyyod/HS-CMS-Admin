import client from './client';

// 阿里云 OSS 配置
export interface OSSConfig {
  endpoint: string;
  access_key_id: string;
  access_key_secret: string;
  bucket_name: string;
  region: string;
}

// Cloudflare R2 配置
export interface R2Config {
  endpoint: string;
  access_key_id: string;
  access_key_secret: string;
  bucket_name: string;
  region: string;
}

// 七牛 Kodo 配置
export interface QiniuConfig {
  access_key_id: string;
  access_key_secret: string;
  bucket_name: string;
  region: string;
  upload_url: string;
  callback_host: string;
  deadline: number;
  max_size: number;
}

// 水印配置
export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  font_size: number;
  opacity: number;
  color: string;
}

// 图片存储设置（读取时敏感字段脱敏为空串）
export interface ImageStorageSetting {
  type: string;
  static_domain: string;
  oss: OSSConfig;
  r2: R2Config;
  qiniu: QiniuConfig;
  watermark: WatermarkConfig;
  // 标记敏感字段是否已配置（true 表示已配置，提交时留空即保留原值）
  secret_configured: Record<string, boolean>;
}

// 图片存储设置更新入参（无 secret_configured）
export type ImageStorageUpdate = Omit<ImageStorageSetting, 'secret_configured'>;

// 获取图片存储配置（敏感字段脱敏）
export const getImageStorage = () => {
  return client.get<ImageStorageSetting>('/api/admin/settings/image-storage');
};

// 更新图片存储配置（敏感字段留空表示保留原值）
export const updateImageStorage = (data: ImageStorageUpdate) => {
  return client.put('/api/admin/settings/image-storage', data);
};
