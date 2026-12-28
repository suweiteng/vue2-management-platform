<script setup lang="ts">
import { ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { Field } from '../domain'
const props = defineProps<{ fields: Field[]; disabled?: boolean }>()
const emit = defineEmits<{ submit: [values: Record<string, unknown>] }>()
const data = ref<Record<string, string | number | boolean | string[] | undefined>>({})
function reset() {
  data.value = Object.fromEntries(
    props.fields.map((f) => [
      f.key,
      f.kind === '多选' ? [] : f.kind === '开关' ? false : undefined,
    ]),
  )
}
watch(() => props.fields, reset, { immediate: true, deep: true })
function submit() {
  const missing = props.fields.find((f) => {
    const v = data.value[f.key]
    return f.required && (v === undefined || v === null || v === false || !String(v).trim())
  })
  if (missing) return ElMessage.warning('请填写或确认“' + missing.label + '”')
  emit('submit', { ...data.value })
}
defineExpose({ reset })
</script>
<template>
  <el-form label-position="top" :disabled="disabled" @submit.prevent="submit">
    <el-form-item v-for="f in fields" :key="f.key" :label="f.label" :required="f.required">
      <el-input-number
        v-if="f.kind === '数字'"
        :model-value="data[f.key] as number"
        @update:model-value="data[f.key] = $event!"
      />
      <el-date-picker
        v-else-if="f.kind === '日期'"
        :model-value="data[f.key] as string"
        @update:model-value="data[f.key] = $event as string"
        value-format="YYYY-MM-DD"
      />
      <el-switch
        v-else-if="f.kind === '开关'"
        :model-value="Boolean(data[f.key])"
        @update:model-value="data[f.key] = $event"
      />
      <el-select
        v-else-if="['单选', '多选'].includes(f.kind)"
        v-model="data[f.key]"
        :multiple="f.kind === '多选'"
        clearable
      >
        <el-option
          v-for="o in f.options
            .split(/[,，]/)
            .map((x) => x.trim())
            .filter(Boolean)"
          :key="o"
          :value="o"
        />
      </el-select>
      <el-input
        v-else
        :model-value="data[f.key] as string"
        @update:model-value="data[f.key] = $event"
        :type="f.kind === '文本' ? 'text' : 'textarea'"
        maxlength="500"
        :placeholder="'请输入' + f.label"
      />
    </el-form-item>
    <div class="row">
      <el-button type="primary" native-type="submit">提交表单</el-button>
      <el-button @click="reset">清空</el-button>
    </div>
  </el-form>
</template>
