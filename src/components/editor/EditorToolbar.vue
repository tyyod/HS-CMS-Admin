<template>
  <div class="editor-toolbar">
    <div class="toolbar-group">
      <n-button text @click="handleUndo" title="撤销">
        <template #icon><n-icon :size="24"><ArrowBackUp /></n-icon></template>
      </n-button>
      <n-button text @click="handleRedo" title="重做">
        <template #icon><n-icon :size="24"><ArrowForwardUp /></n-icon></template>
      </n-button>
      <div class="toolbar-divider"></div>
      <n-button text @click="handleHeading" title="标题 (H1/H2)">
        <template #icon><n-icon :size="24"><IconHeading /></n-icon></template>
      </n-button>
      <n-button
        text
        @click="handleBold"
        title="加粗"
        :class="{ 'is-active': isBold }"
      >
        <template #icon><n-icon :size="24"><IconBold /></n-icon></template>
      </n-button>
      <n-button
        text
        @click="handleItalic"
        title="斜体"
        :class="{ 'is-active': isItalic }"
      >
        <template #icon><n-icon :size="24"><IconItalic /></n-icon></template>
      </n-button>
      <n-button
        text
        @click="handleUnderline"
        title="下划线"
        :class="{ 'is-active': isUnderline }"
      >
        <template #icon>
          <n-icon :size="24">
            <Icon icon="fluent:text-underline-20-filled" style="width: 24px; height: 24px;" />
          </n-icon>
        </template>
      </n-button>
      <n-button
        text
        @click="handleStrikethrough"
        title="删除线"
        :class="{ 'is-active': isStrike }"
      >
        <template #icon><n-icon :size="24"><IconStrikethrough /></n-icon></template>
      </n-button>
      <n-button
        text
        @click="handleQuote"
        title="引用"
        :class="{ 'is-active': isBlockquote }"
      >
        <template #icon>
          <n-icon :size="24">
            <Icon icon="carbon:quotes" style="width: 24px; height: 24px;" />
          </n-icon>
        </template>
      </n-button>
      <n-dropdown trigger="click" :options="listOptions" @select="handleListCommand">
        <n-button
          text
          title="列表"
          :class="{ 'is-active': isBulletList || isOrderedList }"
        >
          <template #icon><n-icon :size="24"><IconList /></n-icon></template>
        </n-button>
      </n-dropdown>
      <n-button text @click="handleLink" title="链接">
        <template #icon><n-icon :size="24"><IconLink /></n-icon></template>
      </n-button>
      <n-dropdown trigger="click" :options="codeOptions" @select="handleCodeCommand">
        <n-button
          text
          title="代码"
          :class="{ 'is-active': isCode || isCodeBlock }"
        >
          <template #icon><n-icon :size="24"><IconCode /></n-icon></template>
        </n-button>
      </n-dropdown>
      <n-button text @click="handleImage" title="图片">
        <template #icon><n-icon :size="24"><Picture /></n-icon></template>
      </n-button>
      <input
        ref="imageInputRef"
        type="file"
        accept="image/*"
        style="display: none"
        @change="handleImageFileChange"
      />
      <n-button
        text
        @click="handleTable"
        title="表格"
        :disabled="isInTable"
      >
        <template #icon><n-icon :size="24"><Grid /></n-icon></template>
      </n-button>
      <n-button text @click="handleEmoji" title="表情">
        <template #icon>
          <n-icon :size="24">
            <Icon icon="fluent:emoji-28-regular" style="width: 24px; height: 24px;" />
          </n-icon>
        </template>
      </n-button>
      <n-dropdown trigger="click" :options="moreOptions" @select="handleMoreCommand">
        <n-button text title="更多">
          <template #icon><n-icon :size="24"><More /></n-icon></template>
        </n-button>
      </n-dropdown>
    </div>

    <!-- 表情选择器弹窗 -->
    <n-modal
      v-model:show="emojiDialogVisible"
      preset="card"
      title="选择表情"
      style="width: 400px"
      :mask-closable="true"
    >
      <div class="emoji-picker">
        <div class="emoji-grid">
          <span
            v-for="emoji in emojiList"
            :key="emoji"
            class="emoji-item"
            @click="insertEmoji(emoji)"
          >
            {{ emoji }}
          </span>
        </div>
      </div>
    </n-modal>

    <!-- 表格尺寸选择器弹窗 -->
    <n-modal
      v-model:show="tableSizeDialogVisible"
      preset="card"
      title="选择表格尺寸"
      style="width: 400px"
      :mask-closable="true"
    >
      <n-form :model="tableSizeForm" label-width="80" label-placement="left">
        <n-form-item label="行数">
          <n-input-number
            v-model:value="tableSizeForm.rows"
            :min="1"
            :max="20"
            :step="1"
          />
        </n-form-item>
        <n-form-item label="列数">
          <n-input-number
            v-model:value="tableSizeForm.cols"
            :min="1"
            :max="20"
            :step="1"
          />
        </n-form-item>
        <n-form-item label="表头">
          <n-switch v-model:value="tableSizeForm.withHeaderRow" />
        </n-form-item>
      </n-form>
      <template #footer>
        <div class="dialog-footer">
          <n-button @click="tableSizeDialogVisible = false">取消</n-button>
          <n-button type="primary" @click="confirmInsertTable">确定</n-button>
        </div>
      </template>
    </n-modal>

    <!-- 链接插入弹窗 -->
    <n-modal
      v-model:show="linkDialogVisible"
      preset="card"
      title="插入链接"
      style="width: 500px"
      :mask-closable="true"
    >
      <n-form ref="linkFormRef" :model="linkForm" :rules="linkRules" label-width="80" label-placement="left">
        <n-form-item label="链接文字" path="text">
          <n-input
            v-model:value="linkForm.text"
            placeholder="填写链接文字"
            clearable
          />
        </n-form-item>
        <n-form-item label="链接地址" path="url">
          <div class="link-form-field">
            <n-input
              v-model:value="linkForm.url"
              placeholder="填写链接地址"
              clearable
            />
            <div class="link-form-extra">
              <p class="hint">请勿添加与正文无关的链接</p>
            </div>
          </div>
        </n-form-item>
      </n-form>
      <template #footer>
        <div class="dialog-footer">
          <n-button @click="linkDialogVisible = false">取消</n-button>
          <n-button type="primary" @click="confirmInsertLink">确定</n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script setup>
import { computed, h, ref } from 'vue';
import {
  NButton,
  NIcon,
  NDropdown,
  NModal,
  NForm,
  NFormItem,
  NInput,
  NInputNumber,
  NSwitch,
  useMessage
} from 'naive-ui';
import { uploadImage } from '../../utils/imageUpload';
import {
  Document,
  Picture,
  Grid,
  More
} from '@element-plus/icons-vue';
import {
  IconArrowBackUp as ArrowBackUp,
  IconArrowForwardUp as ArrowForwardUp,
  IconHeading,
  IconBold,
  IconItalic,
  IconStrikethrough,
  IconList,
  IconLink,
  IconCode,
  IconBraces
} from '@tabler/icons-vue';
import { Icon } from '@iconify/vue';
import { FormatListNumberedRound } from '@vicons/material';

const props = defineProps({
  editor: {
    type: Object,
    default: null
  }
});

const handleUndo = () => {
  if (!props.editor) return;
  props.editor.chain().focus().undo().run();
};

const handleRedo = () => {
  if (!props.editor) return;
  props.editor.chain().focus().redo().run();
};

const handleHeading = () => {
  if (!props.editor) return;
  const level = props.editor.isActive('heading', { level: 1 }) ? 2 : 1;
  props.editor.chain().focus().toggleHeading({ level }).run();
};

const handleBold = () => {
  if (!props.editor) return;
  props.editor.chain().focus().toggleBold().run();
};

const handleItalic = () => {
  if (!props.editor) return;
  props.editor.chain().focus().toggleItalic().run();
};

const handleUnderline = () => {
  if (!props.editor) return;
  props.editor.chain().focus().toggleUnderline().run();
};

const handleStrikethrough = () => {
  if (!props.editor) return;
  props.editor.chain().focus().toggleStrike().run();
};

const handleQuote = () => {
  if (!props.editor) return;
  props.editor.commands.focus();
  props.editor.commands.toggleBlockquote();
};

const handleListCommand = (command) => {
  if (!props.editor) return;

  props.editor.commands.focus();

  if (command === 'bullet') {
    // 如果当前在有序列表中，先取消它
    if (props.editor.isActive('orderedList')) {
      props.editor.commands.toggleOrderedList();
    }
    // 切换无序列表
    props.editor.commands.toggleBulletList();
  } else if (command === 'ordered') {
    // 如果当前在无序列表中，先取消它
    if (props.editor.isActive('bulletList')) {
      props.editor.commands.toggleBulletList();
    }
    // 切换有序列表
    props.editor.commands.toggleOrderedList();
  }
};

const handleLink = () => {
  if (!props.editor) return;

  // 获取当前选中的文本
  const { state } = props.editor;
  const { selection } = state;
  const { from, to } = selection;
  const selectedText = state.doc.textBetween(from, to, ' ');

  // 保存选中范围
  savedSelection.value = { from, to };

  // 如果当前已经是链接，获取链接信息
  const linkAttrs = props.editor.getAttributes('link');

  // 初始化表单
  linkForm.value = {
    text: selectedText || linkAttrs.href || '',
    url: linkAttrs.href || ''
  };

  linkDialogVisible.value = true;
};

const confirmInsertLink = async () => {
  if (!linkFormRef.value || !props.editor) return;

  // 验证表单
  try {
    await linkFormRef.value.validate();
  } catch (error) {
    return;
  }

  const { text, url } = linkForm.value;

  // 处理URL，如果没有协议则添加 http://
  let finalUrl = url.trim();
  if (finalUrl && !finalUrl.match(/^https?:\/\//)) {
    finalUrl = 'http://' + finalUrl;
  }

  props.editor.commands.focus();

  // 使用保存的选中范围
  if (savedSelection.value) {
    const { from, to } = savedSelection.value;
    const hasSelection = from !== to;

    if (hasSelection) {
      // 如果有选中文本，先删除选中文本，然后插入链接
      props.editor.chain()
        .focus()
        .setTextSelection({ from, to })
        .deleteSelection()
        .insertContent(`<a href="${finalUrl}">${text}</a>`)
        .run();
    } else {
      // 如果没有选中文本，直接插入链接
      props.editor.chain()
        .focus()
        .setTextSelection({ from, to })
        .insertContent(`<a href="${finalUrl}">${text}</a>`)
        .run();
    }
  } else {
    // 如果没有保存的范围，直接插入链接
    props.editor.chain()
      .focus()
      .insertContent(`<a href="${finalUrl}">${text}</a>`)
      .run();
  }

  linkDialogVisible.value = false;
  linkForm.value = { text: '', url: '' };
  savedSelection.value = null;
};

const handleCodeCommand = (command) => {
  if (!props.editor) return;
  if (command === 'inline') {
    props.editor.chain().focus().toggleCode().run();
  } else if (command === 'block') {
    props.editor.chain().focus().toggleCodeBlock().run();
  }
};

const message = useMessage();
const imageInputRef = ref(null);

const handleImage = () => {
  imageInputRef.value?.click();
};

const handleImageFileChange = async (event) => {
  const input = event.target;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !props.editor) return;

  try {
    const { image_url } = await uploadImage(file);
    props.editor.chain().focus().setImage({ src: image_url }).run();
  } catch (err) {
    message.error(err?.message || '图片上传失败');
  }
};

const emojiDialogVisible = ref(false);
const tableSizeDialogVisible = ref(false);
const tableSizeForm = ref({
  rows: 3,
  cols: 3,
  withHeaderRow: true
});

const linkDialogVisible = ref(false);
const linkFormRef = ref(null);
const linkForm = ref({
  text: '',
  url: ''
});
const savedSelection = ref(null); // 保存选中文本的范围

// 下拉菜单选项（key 与原 command 值保持一致）
const renderDropdownIcon = (component) => () =>
  h(NIcon, { size: 20 }, { default: () => h(component, { size: 20 }) });

const listOptions = [
  { label: '无序列表', key: 'bullet', icon: renderDropdownIcon(IconList) },
  { label: '有序列表', key: 'ordered', icon: renderDropdownIcon(FormatListNumberedRound) }
];

const codeOptions = [
  { label: '行内代码', key: 'inline', icon: renderDropdownIcon(IconCode) },
  { label: '代码块', key: 'block', icon: renderDropdownIcon(IconBraces) }
];

const moreOptions = [
  { label: '文档', key: 'document', icon: renderDropdownIcon(Document) }
];

// 链接表单验证规则（保留原 transform 语义：无协议时按 http:// 校验）
const linkRules = {
  text: [
    { required: true, message: '请输入链接文字', trigger: ['input', 'blur'] }
  ],
  url: [
    { required: true, message: '请输入链接地址', trigger: ['input', 'blur'] },
    {
      trigger: ['input', 'blur'],
      validator: (_rule, value) => {
        if (!value) return new Error('请输入链接地址');
        const candidate = /^https?:\/\//.test(value) ? value : 'http://' + value;
        try {
          // eslint-disable-next-line no-new
          new URL(candidate);
        } catch (error) {
          return new Error('请输入有效的链接地址');
        }
        return true;
      }
    }
  ]
};

const emojiList = [
  '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃',
  '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙',
  '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔',
  '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥',
  '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮',
  '🤧', '🥵', '🥶', '😶‍🌫️', '😵', '😵‍💫', '🤯', '🤠', '🥳', '😎',
  '🤓', '🧐', '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳',
  '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖',
  '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬',
  '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻', '👽',
  '👾', '🤖', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿',
  '😾', '🙈', '🙉', '🙊', '💋', '💌', '💘', '💝', '💖', '💗',
  '💓', '💞', '💕', '💟', '❣️', '💔', '❤️', '🧡', '💛', '💚',
  '💙', '💜', '🖤', '🤍', '🤎', '💯', '💢', '💥', '💫', '💦',
  '💨', '🕳️', '💣', '💬', '👁️‍🗨️', '🗨️', '🗯️', '💭', '💤', '👋',
  '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟',
  '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎',
  '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏',
  '✍️', '💅', '🤳', '💪', '🦾', '🦿', '🦵', '🦶', '👂', '🦻',
  '👃', '🧠', '🫀', '🫁', '🦷', '🦴', '👀', '👁️', '👅', '👄'
];

const insertEmoji = (emoji) => {
  if (!props.editor) return;
  props.editor.chain().focus().insertContent(emoji).run();
  emojiDialogVisible.value = false;
};

// 检查是否在表格内
const isInTable = computed(() => {
  if (!props.editor) return false;
  return props.editor.isActive('table');
});

const handleTable = () => {
  if (!props.editor || isInTable.value) return;
  // 显示表格尺寸选择对话框
  tableSizeForm.value = {
    rows: 3,
    cols: 3,
    withHeaderRow: true
  };
  tableSizeDialogVisible.value = true;
};

const confirmInsertTable = () => {
  if (!props.editor) return;
  props.editor.commands.focus();
  props.editor.commands.insertTable({
    rows: tableSizeForm.value.rows,
    cols: tableSizeForm.value.cols,
    withHeaderRow: tableSizeForm.value.withHeaderRow
  });
  tableSizeDialogVisible.value = false;
};

const handleEmoji = () => {
  emojiDialogVisible.value = true;
};

const handleMoreCommand = (command) => {
  if (command === 'document') {
    // 文档功能可以后续扩展
    console.log('Document feature');
  }
};

// 计算按钮激活状态
const isBold = computed(() => props.editor?.isActive('bold'));
const isItalic = computed(() => props.editor?.isActive('italic'));
const isUnderline = computed(() => props.editor?.isActive('underline'));
const isStrike = computed(() => props.editor?.isActive('strike'));
const isHeading = computed(() => props.editor?.isActive('heading'));
const isBulletList = computed(() => props.editor?.isActive('bulletList'));
const isOrderedList = computed(() => props.editor?.isActive('orderedList'));
const isBlockquote = computed(() => props.editor?.isActive('blockquote'));
const isCode = computed(() => props.editor?.isActive('code'));
const isCodeBlock = computed(() => props.editor?.isActive('codeBlock'));
</script>

<style scoped>
.editor-toolbar {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 12px 16px;
  border-bottom: 1px solid #e5e7eb;
  background-color: #ffffff;
  flex-wrap: nowrap;
  overflow-x: auto;
  transition: background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
}

/* 工具栏吸顶状态 */
.editor-toolbar.toolbar-sticky {
  position: fixed;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  max-width: 854px;
  width: calc(100% - 64px);
  z-index: 100;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border-radius: 0 0 8px 8px;
}

/* Dark 模式工具栏样式 */
.dark .editor-toolbar {
  border-bottom-color: #404040;
  background-color: #2d2d2d;
}

.dark .editor-toolbar.toolbar-sticky {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.toolbar-group {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.toolbar-divider {
  width: 1px;
  height: 20px;
  background-color: #e5e7eb;
  margin: 0 2px;
  flex-shrink: 0;
  transition: background-color 0.3s ease;
}

/* Dark 模式分隔线 */
.dark .toolbar-divider {
  background-color: #404040;
}

.toolbar-group :deep(.n-button) {
  padding: 6px 8px;
  min-height: auto;
  color: var(--app-text-regular);
  border: none;
}

.toolbar-group :deep(.n-button:hover) {
  background-color: var(--app-fill-light);
  color: var(--app-text-primary);
}

.toolbar-group :deep(.n-icon) {
  color: var(--app-text-regular);
}

.toolbar-group :deep(.n-button:hover .n-icon) {
  color: var(--app-text-primary);
}

/* 文本按钮内的文本颜色 */
.toolbar-group :deep(.n-button strong),
.toolbar-group :deep(.n-button em),
.toolbar-group :deep(.n-button u),
.toolbar-group :deep(.n-button s),
.toolbar-group :deep(.n-button span) {
  color: var(--app-text-regular);
}

.toolbar-group :deep(.n-button:hover strong),
.toolbar-group :deep(.n-button:hover em),
.toolbar-group :deep(.n-button:hover u),
.toolbar-group :deep(.n-button:hover s),
.toolbar-group :deep(.n-button:hover span) {
  color: var(--app-text-primary);
}

/* Tabler 图标样式 */
.toolbar-group :deep(.n-button svg) {
  color: var(--app-text-regular);
  stroke: currentColor;
}

.toolbar-group :deep(.n-button:hover svg) {
  color: var(--app-text-primary);
  stroke: currentColor;
}

/* Fluent UI 图标样式 (Iconify) */
.toolbar-group :deep(.n-button .iconify) {
  color: var(--app-text-regular);
}

.toolbar-group :deep(.n-button:hover .iconify) {
  color: var(--app-text-primary);
}

.toolbar-group :deep(.n-button .iconify svg) {
  color: inherit;
  fill: currentColor;
}

/* 激活状态样式 */
.toolbar-group :deep(.n-button.is-active) {
  background-color: var(--app-fill-light);
  color: var(--app-primary);
}

.toolbar-group :deep(.n-button.is-active .n-icon),
.toolbar-group :deep(.n-button.is-active svg),
.toolbar-group :deep(.n-button.is-active .iconify) {
  color: var(--app-primary);
}

/* 弹窗底部按钮 */
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

/* 表情选择器样式 */
.emoji-picker {
  max-height: 300px;
  overflow-y: auto;
}

.emoji-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 4px;
  padding: 8px;
}

.emoji-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  font-size: 20px;
  cursor: pointer;
  border-radius: 4px;
  transition: background-color 0.2s ease;
}

.emoji-item:hover {
  background-color: var(--app-fill-light);
}

.dark .emoji-item:hover {
  background-color: var(--app-fill-light);
}

/* 链接表单样式 */
.link-form-field {
  width: 100%;
}

.link-form-extra {
  margin-top: 4px;
}

.link-form-extra .hint {
  font-size: 12px;
  color: var(--app-text-secondary);
  margin: 0;
  line-height: 1.5;
}

.dark .link-form-extra .hint {
  color: var(--app-text-secondary);
}
</style>
