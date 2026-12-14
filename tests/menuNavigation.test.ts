import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import {
  NConfigProvider,
  NLoadingBarProvider,
  NMessageProvider,
  NDialogProvider,
  NNotificationProvider,
  NButton,
  NIcon,
  NAvatar,
  NDropdown,
  NMenu
} from 'naive-ui'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import Admin from '../src/views/admin.vue'
import ArticleList from '../src/views/article/articleList.vue'

// 文章列表接口模拟返回 null（复现线上空数据场景）
vi.mock('../src/api/article', () => ({
  getArticleList: vi.fn().mockResolvedValue({ data: { list: null, total: 0 } }),
  deleteArticle: vi.fn(),
  getCategoryList: vi.fn().mockResolvedValue({ data: { list: null, total: 0 } })
}))

vi.mock('../src/api/user', () => ({
  userProfile: vi.fn().mockResolvedValue({ data: { nickName: '测试用户' } }),
  logout: vi.fn().mockResolvedValue(undefined)
}))

const TagProbe = defineComponent({
  template: '<div class="tag-probe">标签管理页面</div>'
})

const capturedErrors: unknown[] = []
const errorPlugin = {
  install(app: { config: { errorHandler: unknown } }) {
    app.config.errorHandler = (err: unknown) => {
      capturedErrors.push(err)
    }
  }
}

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/admin',
        component: Admin,
        children: [
          { path: 'article', component: ArticleList },
          { path: 'tag', component: TagProbe }
        ]
      }
    ]
  })
}

function mountAdmin(router: ReturnType<typeof makeRouter>) {
  return mount(
    defineComponent({
      render() {
        return h(
          NConfigProvider,
          null,
          {
            default: () =>
              h(NLoadingBarProvider, null, {
                default: () =>
                  h(NMessageProvider, null, {
                    default: () =>
                      h(NDialogProvider, null, {
                        default: () =>
                          h(NNotificationProvider, null, {
                            default: () => h(RouterView)
                          })
                      })
                  })
              })
          }
        )
      }
    }),
    {
      attachTo: document.body,
      global: {
        plugins: [router, errorPlugin],
        components: { NButton, NIcon, NAvatar, NDropdown, NMenu }
      }
    }
  )
}

describe('左侧菜单切换', () => {
  beforeEach(() => {
    capturedErrors.length = 0
  })

  it('文章列表 list 为 null 时仍可正常切换到其他页面，内容区不卡死', async () => {
    const router = makeRouter()
    router.push('/admin/article')
    await router.isReady()
    const wrapper = mountAdmin(router)
    await flushPromises()

    const content = () => document.querySelector('.main-content')?.textContent ?? ''
    expect(content()).toContain('文章管理')
    expect(capturedErrors).toEqual([])

    // 关键回归：从文章列表（null 数据）切换到标签管理，内容区必须更新
    await router.push('/admin/tag')
    await flushPromises()
    expect(content()).toContain('标签管理页面')
    expect(content()).not.toContain('文章管理')
    expect(capturedErrors).toEqual([])

    // 反向切回，确认可反复切换
    await router.push('/admin/article')
    await flushPromises()
    expect(content()).toContain('文章管理')

    wrapper.unmount()
  })
})
