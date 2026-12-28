<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowUp, ArrowDown, Trash2 } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { useAdmin } from '../stores/admin'
import { kinds, id, stamp, type Field } from '../domain'
import SchemaForm from '../components/SchemaForm.vue'
import { download } from '../services/csv'
const s = useAdmin()
const fields = ref<Field[]>(s.db.fields.map((f) => ({ ...f }))),
  form = ref<InstanceType<typeof SchemaForm>>()
const changed = computed(() => JSON.stringify(fields.value) !== JSON.stringify(s.db.fields))
function move(i: number, d: number) {
  const a = fields.value
  a.splice(i + d, 0, a.splice(i, 1)[0])
}
function save() {
  const a = fields.value
  if (!a.length || a.some((f) => !f.label) || new Set(a.map((f) => f.label)).size !== a.length)
    return ElMessage.warning('请至少保留一个字段并填写不重复的名称')
  for (const f of a.filter((f) => ['单选', '多选'].includes(f.kind))) {
    const opts = f.options.split(/[,，]/).map((x) => x.trim())
    if (opts.includes('') || new Set(opts).size !== opts.length)
      return ElMessage.warning('选项不能为空或重复')
  }
  if (s.change({ fields: a.map((f) => ({ ...f })) }, '保存表单设计'))
    ElMessage.success('表单已保存')
}
function submit(data: Record<string, unknown>) {
  if (changed.value) return ElMessage.warning('请先保存表单设计')
  const answers = Object.fromEntries(fields.value.map((f) => [f.label, data[f.key] ?? '']))
  if (
    s.change(
      { submissions: [{ at: stamp(), author: s.user!.name, answers }, ...s.db.submissions] },
      '提交表单',
    )
  ) {
    form.value?.reset()
    ElMessage.success('已保存到提交记录')
  }
}
</script>
<template>
  <div class="title">
    <div>
      <h1>表单设计</h1>
      <p>配置字段后保存，右侧可直接试填并提交</p>
    </div>
    <div class="row">
      <el-button
        @click="download('fields.json', JSON.stringify(fields, null, 2), 'application/json')"
      >
        导出 JSON 配置
      </el-button>
      <el-button v-if="s.writable" type="primary" :disabled="!changed" @click="save">
        保存设计
      </el-button>
    </div>
  </div>
  <div class="stack">
    <div class="grid">
      <div class="card stack" v-if="s.writable">
        <div class="between">
          <h2>字段配置</h2>
          <el-button
            @click="
              fields.push({ key: id(), label: '', kind: '文本', required: false, options: '' })
            "
          >
            添加字段
          </el-button>
        </div>
        <div class="field" v-for="(f, i) in fields" :key="f.key">
          <div class="row">
            <el-input v-model.trim="f.label" placeholder="字段名称" maxlength="24" />
            <el-select v-model="f.kind">
              <el-option v-for="k in kinds" :value="k" :key="k" />
            </el-select>
          </div>
          <el-input
            v-if="['单选', '多选'].includes(f.kind)"
            v-model="f.options"
            placeholder="选项以逗号分隔"
            maxlength="300"
          />
          <div class="row">
            <el-checkbox v-model="f.required">必填</el-checkbox>
            <span class="grow" />
            <button class="tool" :disabled="!i" @click="move(i, -1)" title="上移">
              <ArrowUp />
            </button>
            <button
              class="tool"
              :disabled="i === fields.length - 1"
              @click="move(i, 1)"
              title="下移"
            >
              <ArrowDown />
            </button>
            <button class="tool" title="删除字段" @click="fields.splice(i, 1)"><Trash2 /></button>
          </div>
        </div>
      </div>
      <div class="card stack">
        <h2>实时预览</h2>
        <SchemaForm ref="form" :fields="fields" :disabled="!s.writable" @submit="submit" />
      </div>
    </div>
    <div class="card">
      <h2>提交记录 · {{ s.db.submissions.length }}</h2>
      <el-collapse v-if="s.db.submissions.length">
        <el-collapse-item
          v-for="(x, i) in s.db.submissions"
          :key="i"
          :title="x.at + ' · ' + x.author"
        >
          <p v-for="(v, k) in x.answers" :key="k">
            {{ k }}　{{
              Array.isArray(v) ? v.join('、') : typeof v === 'boolean' ? (v ? '是' : '否') : v
            }}
          </p>
        </el-collapse-item>
      </el-collapse>
      <p v-else>暂无提交</p>
    </div>
  </div>
</template>
<style scoped>
.field {
  display: grid;
  gap: 8px;
  padding: 12px;
  background: var(--soft);
  border-radius: 8px;
  min-width: 0;
}
.field .el-select {
  max-width: 120px;
}
.tool:disabled {
  opacity: 0.3;
  cursor: default;
}
</style>
