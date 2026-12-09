import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import {
  NConfigProvider,
  NLoadingBarProvider,
  NButton,
  NIcon,
  NAvatar,
  NDropdown,
  NMenu
} from 'naive-ui'
import Admin from '../src/views/admin.vue'
import { createRouter, createMemoryHistory } from 'vue-router'

// mock userProfile，避免真实请求
vi.mock('../src/api/user', () => ({
  userProfile: () => Promise.resolve({ data: { nickName: '测试用户' } }),
  logout: () => Promise.resolve()
}))

describe('管理页', () => {
  it('应包含“三角猫CMS”标题', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<div></div>' } }]
    })
    router.push('/')
    await router.isReady()
    const wrapper = mount({
      render: () =>
        h(NConfigProvider, null, {
          default: () =>
            h(NLoadingBarProvider, null, {
              default: () => h(Admin)
            })
        })
    }, {
      global: {
        plugins: [router],
        components: { NButton, NIcon, NAvatar, NDropdown, NMenu }
      }
    })
    expect(wrapper.text()).toContain('三角猫CMS')
  })
})
