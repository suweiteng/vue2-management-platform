<script setup lang="ts">
import { ref, watch } from 'vue'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  CodeXml,
  ImagePlus,
  Link,
  Unlink,
  Undo2,
  Redo2,
  RemoveFormatting,
} from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { clean } from '../services/html'
const model = defineModel<string>({ required: true })
const file = ref<HTMLInputElement>()
const editor = useEditor({
  content: clean(model.value),
  extensions: [
    StarterKit.configure({ link: { openOnClick: false, defaultProtocol: 'https' } }),
    Image.configure({ allowBase64: true }),
    Placeholder.configure({ placeholder: '开始撰写正文…' }),
  ],
  editorProps: { transformPastedHTML: clean },
  onUpdate: ({ editor }) => {
    model.value = editor.getHTML()
  },
})
watch(model, (html) => {
  if (editor.value && editor.value.getHTML() !== html)
    editor.value.commands.setContent(clean(html), { emitUpdate: false })
})
const chain = () => editor.value!.chain().focus()
async function link() {
  const result = await ElMessageBox.prompt('请输入完整网址', '添加链接', {
    inputValue: editor.value?.getAttributes('link').href || 'https://',
    inputPattern: /^https?:\/\/[^\s]+$/i,
    inputErrorMessage: '请使用 http 或 https 网址',
    confirmButtonText: '应用',
    cancelButtonText: '取消',
  }).catch(() => null)
  if (result) chain().extendMarkRange('link').setLink({ href: result.value }).run()
}
function insert() {
  const image = file.value?.files?.[0]
  if (!image) return
  file.value!.value = ''
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(image.type) || image.size > 512000)
    return ElMessage.warning('请选择不超过 500 KB 的 PNG、JPEG 或 WebP 图片')
  const reader = new FileReader()
  reader.onload = () =>
    editor.value
      ?.chain()
      .focus()
      .setImage({ src: String(reader.result), alt: image.name })
      .run()
  reader.readAsDataURL(image)
}
const tools: [string, typeof Bold, () => unknown, string?, number?][] = [
  ['撤销', Undo2, () => chain().undo().run()],
  ['重做', Redo2, () => chain().redo().run()],
  ['二级标题', Heading2, () => chain().toggleHeading({ level: 2 }).run(), 'heading', 2],
  ['三级标题', Heading3, () => chain().toggleHeading({ level: 3 }).run(), 'heading', 3],
  ['加粗', Bold, () => chain().toggleBold().run(), 'bold'],
  ['斜体', Italic, () => chain().toggleItalic().run(), 'italic'],
  ['下划线', Underline, () => chain().toggleUnderline().run(), 'underline'],
  ['删除线', Strikethrough, () => chain().toggleStrike().run(), 'strike'],
  ['无序列表', List, () => chain().toggleBulletList().run(), 'bulletList'],
  ['有序列表', ListOrdered, () => chain().toggleOrderedList().run(), 'orderedList'],
  ['引用', Quote, () => chain().toggleBlockquote().run(), 'blockquote'],
  ['代码块', CodeXml, () => chain().toggleCodeBlock().run(), 'codeBlock'],
  ['添加链接', Link, link, 'link'],
  ['移除链接', Unlink, () => chain().unsetLink().run()],
  ['插入图片', ImagePlus, () => file.value?.click()],
  ['清除格式', RemoveFormatting, () => chain().unsetAllMarks().clearNodes().run()],
]
</script>
<template>
  <section v-if="editor" class="editor">
    <div class="toolbar">
      <button
        type="button"
        class="tool"
        v-for="[name, icon, action, mark, level] in tools"
        :key="name"
        :aria-label="name"
        :title="name"
        :class="{ active: mark && editor.isActive(mark, level ? { level } : {}) }"
        @mousedown.prevent
        @click="action()"
      >
        <component :is="icon" />
      </button>
      <input
        ref="file"
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        @change="insert"
      />
    </div>
    <EditorContent :editor="editor" class="prose" />
    <small>{{ editor.getText().replace(/\s/g, '').length }} 字</small>
  </section>
</template>
<style>
.editor {
  border: 1px solid var(--line);
  border-radius: 10px;
}
.toolbar {
  background: var(--soft);
  display: flex;
  gap: 3px;
  flex-wrap: wrap;
  padding: 8px;
  border-bottom: 1px solid var(--line);
  border-radius: 10px 10px 0 0;
}
.tool.active {
  background: var(--tint);
  color: var(--primary);
}
.prose {
  line-height: 1.8;
  font-size: 16px;
  overflow-wrap: anywhere;
}
.prose .tiptap {
  outline: 0;
  min-height: 320px;
  padding: 16px;
}
.prose p {
  display: block;
  color: inherit;
  font-size: inherit;
  margin: 8px 0;
}
.prose h2 {
  font-size: 22px;
}
.prose h3 {
  font-size: 18px;
}
.prose img {
  max-width: 100%;
}
.prose blockquote {
  border-left: 3px solid var(--primary);
  padding-left: 16px;
  margin-left: 0;
  color: var(--sub);
}
.prose pre {
  background: var(--soft);
  padding: 16px;
  overflow: auto;
}
.editor small {
  display: block;
  padding: 10px 16px;
  text-align: right;
}
.tiptap p.is-editor-empty:first-child:before {
  content: attr(data-placeholder);
  float: left;
  color: var(--muted);
  height: 0;
  pointer-events: none;
}
</style>
