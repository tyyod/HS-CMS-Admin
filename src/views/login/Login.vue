<template>
  <div class="login-wrapper">
    <canvas id="bg-canvas"></canvas>
    <div class="login-form-side">
      <div class="login-card">
        <div class="login-title">三角猫CMS</div>
        <div class="login-desc">高效内容管理，安全便捷登录</div>

        <!-- 密码步骤 -->
        <form
          v-if="step === 'credentials'"
          class="login-form"
          @submit.prevent="onSubmit"
        >
          <div class="form-item" style="margin-bottom:22px;position:relative;width:276px;display:block;">
            <n-input
              v-model:value="form.username"
              placeholder="用户名"
              :input-props="{ autocomplete: 'username' }"
              @input="clearError"
              @clear="clearError"
              clearable
              style="width: 276px;"
            >
              <template #prefix>
                <span style="display:flex;align-items:center;">
                  <Icon class="w-[18px] h-[18px] text-[#b0b3b8] !important">
                    <MdPerson/>
                  </Icon>
                  <span style="display:inline-block;width:1px;height:16px;background:#e5e7eb;margin:0 8px 0 6px;"></span>
                </span>
              </template>
            </n-input>
          </div>
          <div class="form-item" style="margin-bottom:22px;position:relative;width:276px;display:block;">
            <n-input
              v-model:value="form.password"
              :type="passwordVisible ? 'text' : 'password'"
              placeholder="密码"
              :input-props="{ autocomplete: 'current-password' }"
              @input="clearError"
              @clear="clearError"
              clearable
              style="width: 276px;"
            >
              <template #prefix>
                <span style="display:flex;align-items:center;">
                  <Icon class="w-[18px] h-[18px] text-[#b0b3b8] !important">
                    <MdLock/>
                  </Icon>
                  <span style="display:inline-block;width:1px;height:16px;background:#e5e7eb;margin:0 8px 0 6px;"></span>
                </span>
              </template>
              <template #suffix>
                <span style="display:flex;align-items:center;height:100%;padding-right:2px;">
                  <button type="button" class="password-eye-btn" @click="togglePassword">
                    <component :is="passwordVisible ? MdEyeOff : MdEye" class="password-eye" />
                  </button>
                </span>
              </template>
            </n-input>
          </div>
          <div
            v-if="errorMsg"
            style="height:16px;color:#f56c6c;font-size:12px;margin-bottom:6px;margin-top:-14px;text-align:left;line-height:16px;padding-left:2px;"
          >{{ errorMsg }}</div>
          <div class="form-item" style="margin-bottom:0;">
            <n-button
              type="primary"
              class="login-btn"
              :disabled="!canSubmit || submitting"
              :loading="submitting"
              attr-type="submit"
            >登录</n-button>
          </div>
        </form>

        <!-- MFA 步骤 -->
        <form
          v-else
          class="login-form"
          @submit.prevent="onSubmitMfa"
        >
          <template v-if="mfaAction === 'bind'">
            <div class="mfa-tip">请使用验证器扫描下方二维码，完成绑定</div>
            <div class="mfa-qr">
              <img v-if="bindInfo" :src="bindInfo.qr_code" alt="MFA 二维码" width="200" height="200" />
            </div>
            <div class="mfa-secret">
              <span class="mfa-secret-label">密钥</span>
              <span class="mfa-secret-value">{{ bindInfo?.secret }}</span>
              <n-button text type="primary" @click="copySecret">复制</n-button>
            </div>
          </template>
          <template v-else>
            <div class="mfa-tip">请输入验证器中的 6 位验证码</div>
          </template>

          <div class="form-item" style="margin-bottom:22px;position:relative;width:276px;display:block;">
            <n-input
              v-model:value="mfaCode"
              placeholder="6 位验证码"
              maxlength="6"
              :input-props="{ autocomplete: 'one-time-code' }"
              @input="onMfaInput"
              @clear="clearError"
              clearable
              style="width: 276px;"
            />
          </div>
          <div
            v-if="errorMsg"
            style="height:16px;color:#f56c6c;font-size:12px;margin-bottom:6px;margin-top:-14px;text-align:left;line-height:16px;padding-left:2px;"
          >{{ errorMsg }}</div>
          <div class="form-item" style="margin-bottom:12px;">
            <n-button
              type="primary"
              class="login-btn"
              :disabled="mfaCode.length !== 6 || submitting"
              :loading="submitting"
              attr-type="submit"
            >{{ mfaAction === 'bind' ? '确认绑定' : '登录' }}</n-button>
          </div>
          <div class="mfa-back">
            <n-button text class="link-muted" @click="backToCredentials">返回重新登录</n-button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { NInput, NButton } from 'naive-ui';
import { loginUser, verifyMfa } from '../../api/index';
import { Icon } from '@vicons/utils'
import { MdEye, MdEyeOff, MdPerson, MdLock } from '@vicons/ionicons4';

const router = useRouter();
const route = useRoute();
const form = reactive({
  username: '',
  password: ''
});
const errorMsg = ref('');
const passwordVisible = ref(false);
const originalDarkMode = ref(false);

type Step = 'credentials' | 'mfa';
type MfaAction = 'bind' | 'verify';

const step = ref<Step>('credentials');
const mfaAction = ref<MfaAction>('verify');
const bindInfo = ref<{ secret: string; qr_code: string } | null>(null);
const mfaCode = ref('');
const submitting = ref(false);

const canSubmit = computed(() => {
  return form.username && form.password && form.password.length >= 8;
});

function clearError() {
  errorMsg.value = '';
}

function onMfaInput(value: string) {
  // 先将全角数字归一化为半角，再过滤非数字字符
  const halfWidth = value.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
  mfaCode.value = halfWidth.replace(/\D/g, '').slice(0, 6);
  clearError();
}

function togglePassword() {
  passwordVisible.value = !passwordVisible.value;
}

function redirectAfterLogin() {
  const redirect = route.query.redirect as string;
  if (redirect) {
    router.replace(redirect);
  } else {
    router.replace('/');
  }
}

async function onSubmit() {
  if (!form.username || !form.password) {
    errorMsg.value = '请输入用户名和密码';
    return;
  }
  if (form.password.length < 8) {
    errorMsg.value = '密码长度不能少于8位';
    return;
  }
  submitting.value = true;
  try {
    const res = await loginUser({
      username: form.username,
      password: form.password
    });
    const data = res.data;
    if (data && data.mfa_required) {
      if (data.mfa_action === 'bind') {
        bindInfo.value = { secret: data.secret, qr_code: data.qr_code };
        mfaAction.value = 'bind';
      } else {
        bindInfo.value = null;
        mfaAction.value = 'verify';
      }
      mfaCode.value = '';
      errorMsg.value = '';
      step.value = 'mfa';
      return;
    }
    errorMsg.value = '';
    redirectAfterLogin();
  } catch (e: any) {
    if (e?.data?.msg) {
      errorMsg.value = e.data.msg;
    } else {
      errorMsg.value = '网络异常，请检查服务是否可用';
    }
  } finally {
    submitting.value = false;
  }
}

async function onSubmitMfa() {
  if (!form.username) {
    backToCredentials();
    return;
  }
  if (mfaCode.value.length !== 6) {
    errorMsg.value = '请输入 6 位验证码';
    return;
  }
  submitting.value = true;
  try {
    await verifyMfa({ username: form.username, mfa_code: mfaCode.value });
    errorMsg.value = '';
    redirectAfterLogin();
  } catch (e: any) {
    const msg = e?.data?.msg;
    mfaCode.value = '';
    if (e?.status === 400 && typeof msg === 'string' && msg.includes('过期')) {
      backToCredentials();
      errorMsg.value = msg;
      return;
    }
    errorMsg.value = msg || '网络异常，请检查服务是否可用';
  } finally {
    submitting.value = false;
  }
}

async function copySecret() {
  if (!bindInfo.value?.secret) return;
  try {
    await navigator.clipboard.writeText(bindInfo.value.secret);
  } catch {
    // 忽略复制失败
  }
}

function backToCredentials() {
  step.value = 'credentials';
  mfaCode.value = '';
  bindInfo.value = null;
  errorMsg.value = '';
}

/**
 * 初始化并渲染动态背景动画
 * 1. 创建彩色球体，随机运动并碰撞边界反弹
 * 2. 随窗口大小自适应
 * 3. 持续重绘实现动画效果
 */
function setupBackgroundAnimation() {
  // 动画球体颜色
  const colors = ['#a5b4fc', '#60a5fa', '#fbbf24', '#4f46e5', '#c084fc'];
  // 存储所有球体对象
  const balls: any[] = [];
  const BALL_COUNT = 6;
  // 获取 canvas 元素
  const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
  if (!canvas) return;
  // 获取 2D 绘图上下文
  const ctx = canvas.getContext('2d')!;
  // 适配窗口大小
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  // 初始化球体参数
  for(let i=0;i<BALL_COUNT;i++){
    const r = 40 + Math.random()*50;
    balls.push({
      x: Math.random()*(window.innerWidth-r*2)+r,
      y: Math.random()*(window.innerHeight-r*2)+r,
      r,
      color: colors[i%colors.length],
      vx: (Math.random()-0.5)*1.2,
      vy: (Math.random()-0.5)*1.2
    });
  }
  // 动画主循环，绘制所有球体并更新位置
  function drawBalls() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const b of balls){
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI*2);
      ctx.closePath();
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 30;
      ctx.fill();
      ctx.restore();
      // 球体运动与边界反弹
      b.x += b.vx;
      b.y += b.vy;
      if(b.x-b.r<0){ b.x=b.r; b.vx*=-1; }
      if(b.x+b.r>canvas.width){ b.x=canvas.width-b.r; b.vx*=-1; }
      if(b.y-b.r<0){ b.y=b.r; b.vy*=-1; }
      if(b.y+b.r>canvas.height){ b.y=canvas.height-b.r; b.vy*=-1; }
    }
    requestAnimationFrame(drawBalls);
  }
  drawBalls();
}

onMounted(() => {
  // 强制禁用 dark 模式
  const html = document.documentElement;
  originalDarkMode.value = html.classList.contains('dark');
  html.classList.remove('dark');
  // 确保 body 背景为白色
  // document.body.style.backgroundColor = '#ffffff';
  // document.body.style.color = '#333333';

  setupBackgroundAnimation();
});

onUnmounted(() => {
  // 恢复原始 dark 模式状态（如果需要）
  if (originalDarkMode.value) {
    const html = document.documentElement;
    html.classList.add('dark');
    // document.body.style.backgroundColor = '#1a1a1a';
    // document.body.style.color = '#ffffff';
  }
});
</script>

<style scoped>
/* 强制 light 模式，禁用 dark 模式 */
.login-wrapper :deep(.n-input__input-el) {
  color: #333 !important;
}

.login-wrapper {
  position: fixed;
  left: 0;
  top: 0;
  width: 100vw;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: transparent;
  z-index: 1;
}
#bg-canvas {
  position: fixed;
  left: 0; top: 0;
  width: 100vw;
  height: 100vh;
  z-index: 0;
  pointer-events: none;
  display: block;
}
.login-form-side {
  width: 100vw;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
}
.login-card {
  background: #fff !important;
  border-radius: 14px;
  box-shadow: 0 4px 24px rgba(60, 60, 120, 0.13);
  padding: 38px 32px 32px 32px;
  width: 100%;
  max-width: 340px;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 2;
}
.login-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--app-primary);
  margin-bottom: 18px;
  letter-spacing: 2px;
  text-align: center;
  width: 100%;
}
.login-desc {
  color: #888;
  font-size: 15px;
  margin-bottom: 32px;
  width: 100%;
  text-align: center;
}
.form-item {
  margin-bottom: 22px;
  position: relative;
  width: 100%;
  display: block;
}
.password-eye-btn {
  background: none;
  border: none;
  outline: none;
  padding: 0 2px;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  height: 100%;
  color: #b0b3b8;
  transition: color 0.2s;
  position: relative;
  z-index: 10;
}
.password-eye-btn:hover {
  color: var(--app-primary);
}
.password-eye {
  width: 18px;
  height: 18px;
  pointer-events: none;
  display: block;
  fill: currentColor;
}
.login-btn {
  width: 100%;
  font-size: 17px;
  padding: 16px 0;
  border-radius: 6px;
  height: 44px;
}
@media (max-width: 900px) {
  .login-card { width: 98vw; min-width: 0; padding: 32px 8vw; }
}

/* 覆盖 dark 模式下的所有样式，强制使用 light 模式 */
:deep(.n-input) {
  background-color: #fff !important;
  --n-color: #fff !important;
  --n-border: 1px solid #dcdfe6 !important;
  --n-border-hover: 1px solid #c0c4cc !important;
  --n-border-focus: 1px solid var(--app-primary) !important;
}

:deep(.n-input__input-el) {
  color: #333 !important;
}

:deep(.n-button--primary-type) {
  --n-color: var(--app-primary, #4f46e5) !important;
  --n-color-hover: #6366f1 !important;
  --n-color-pressed: #4338ca !important;
  --n-border: 1px solid var(--app-primary, #4f46e5) !important;
  --n-border-hover: 1px solid #6366f1 !important;
  --n-border-pressed: 1px solid #4338ca !important;
  --n-text-color: #fff !important;
  --n-text-color-hover: #fff !important;
  --n-text-color-pressed: #fff !important;
}

/* 禁用态：浅靛蓝（而非 Element 的浅蓝 #a0cfff） */
:deep(.n-button--disabled) {
  --n-color: #a5b4fc !important;
  --n-color-disabled: #a5b4fc !important;
  --n-border: 1px solid #a5b4fc !important;
  --n-border-disabled: 1px solid #a5b4fc !important;
  --n-text-color: #fff !important;
  --n-text-color-disabled: #fff !important;
  opacity: 1 !important;
}

/* 次要文本链接：默认灰，悬停变主题色 */
:deep(.link-muted) {
  --n-text-color: var(--app-text-secondary, #6b7280) !important;
  --n-text-color-hover: var(--app-primary, #4f46e5) !important;
  --n-text-color-pressed: var(--app-primary, #4f46e5) !important;
  --n-text-color-focus: var(--app-primary, #4f46e5) !important;
}

.mfa-tip {
  width: 276px;
  text-align: left;
  color: #666;
  font-size: 13px;
  line-height: 18px;
  margin-bottom: 14px;
}
.mfa-qr {
  display: flex;
  justify-content: center;
  margin-bottom: 12px;
}
.mfa-qr img {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 6px;
  background: #fff;
}
.mfa-secret {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-bottom: 18px;
}
.mfa-secret-label {
  color: #999;
  font-size: 13px;
}
.mfa-secret-value {
  display: inline-block;
  width: 176px;
  color: #333;
  font-size: 13px;
  font-family: monospace;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mfa-back {
  text-align: center;
}
</style>
