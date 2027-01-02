<script setup lang="ts">
import { ref } from 'vue'
import { useAdmin, confirmAction } from '../stores/admin'
import { download } from '../services/csv'
import { day, seed } from '../domain'
import { ElMessage } from 'element-plus'
const production = import.meta.env.PROD
const s = useAdmin(),
  name = ref(s.name)
async function reset() {
  if (
    !(await confirmAction(
      '重置订单、任务、成员、文章、表单和日志？本地编辑暂存也将清除，建议先导出数据。',
    ))
  )
    return
  const { logs, ...data } = seed()
  if (s.change(data, '重置演示数据', true)) {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('swt.draft.'))
      .forEach((k) => localStorage.removeItem(k))
    s.session = 'admin'
    localStorage.setItem('swt.session', 'admin')
    window.location.reload()
  }
}
function rename() {
  if (name.value) {
    s.name = name.value
    ElMessage.success('名称已更新')
  }
}
</script>
<template>
  <div class="title"><h1>偏好设置</h1></div>
  <div class="grid">
    <div class="card stack">
      <h2>界面与布局</h2>
      <div class="row">
        <el-input v-model.trim="name" maxlength="10" placeholder="平台名称" />
        <el-button type="primary" :disabled="!name" @click="rename">保存名称</el-button>
      </div>
      <label class="row">
        深色模式
        <span class="grow" />
        <el-switch v-model="s.dark" />
      </label>
      <label class="row">
        收起侧栏
        <span class="grow" />
        <el-switch v-model="s.collapsed" />
      </label>
      <label class="row">
        紧凑控件
        <span class="grow" />
        <el-switch v-model="s.compact" />
      </label>
    </div>
    <div class="card stack">
      <h2>本地演示 · 2.0</h2>
      <p>
        当前账号为{{ s.user?.name }}（{{
          s.user?.role
        }}）。数据仅在当前浏览器和站点内保存，不会同步到服务器。请勿输入敏感信息。
      </p>
      <div class="row wrap">
        <a v-if="production" href="./THIRD_PARTY_LICENSES.txt" target="_blank" rel="noopener">
          第三方许可声明
        </a>
        <el-button @click="$router.push('/login')">切换账号</el-button>
        <template v-if="s.allowed('admin')">
          <el-button
            @click="
              download(
                '演示数据-' + day() + '.json',
                JSON.stringify(s.db, null, 2),
                'application/json',
              )
            "
          >
            导出全部数据
          </el-button>
          <el-button type="danger" plain @click="reset">重置演示数据</el-button>
        </template>
      </div>
    </div>
  </div>
</template>
