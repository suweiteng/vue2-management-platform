<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { id, roles, type Member } from '../domain'
import { useAdmin, confirmAction } from '../stores/admin'
import Status from '../components/Status.vue'
const s = useAdmin(),
  draft = ref<Member>()
function save() {
  const m = draft.value!
  if (!m.name || s.db.members.some((x) => x.id !== m.id && x.name === m.name))
    return ElMessage.warning('请填写不重复的姓名')
  const exists = s.db.members.some((x) => x.id === m.id)
  if (
    s.change(
      {
        members: exists
          ? s.db.members.map((x) => (x.id === m.id ? { ...m } : x))
          : [...s.db.members, { ...m }],
      },
      (exists ? '修改' : '新增') + '成员 · ' + m.name + ' · ' + m.role,
    )
  )
    draft.value = undefined
}
async function toggle(m: Member) {
  const action = (m.active ? '停用' : '启用') + '成员 · ' + m.name
  if (m.id !== s.session && (await confirmAction(action + '？')))
    s.change(
      { members: s.db.members.map((x) => (x.id === m.id ? { ...x, active: !m.active } : x)) },
      action,
    )
}
</script>
<template>
  <div class="title">
    <div>
      <h1>成员与权限</h1>
      <p>本地演示角色，可在右上角切换账号体验</p>
    </div>
    <el-button type="primary" @click="draft = { id: id(), name: '', role: '访客', active: true }">
      新增成员
    </el-button>
  </div>
  <div class="stack">
    <div class="board">
      <div v-for="(r, i) in roles" :key="r" class="card">
        <h2>{{ r }}</h2>
        <p>
          {{
            [
              '管理全部业务、成员、日志和演示数据',
              '编辑业务数据、内容和表单',
              '浏览业务页面，查看并导出数据',
            ][i]
          }}
        </p>
      </div>
    </div>
    <div class="card scroll">
      <table>
        <thead>
          <tr>
            <th>姓名</th>
            <th>角色</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="m in s.db.members" :key="m.id">
            <td>{{ m.name }}</td>
            <td>{{ m.role }}</td>
            <td><Status :value="m.active ? '启用' : '停用'" /></td>
            <td>
              <small v-if="m.id === s.session">当前账号</small>
              <div v-else class="row">
                <el-button type="primary" link @click="draft = { ...m }">修改角色</el-button>
                <el-button link @click="toggle(m)">{{ m.active ? '停用' : '启用' }}</el-button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
  <el-dialog :model-value="!!draft" @close="draft = undefined" title="成员设置" width="430px">
    <el-form v-if="draft" label-position="top">
      <el-form-item label="姓名">
        <el-input
          v-model.trim="draft.name"
          :disabled="s.db.members.some((x) => x.id === draft?.id)"
          maxlength="16"
          placeholder="输入姓名"
        />
      </el-form-item>
      <el-form-item label="角色">
        <el-select v-model="draft.role">
          <el-option v-for="r in roles" :key="r" :value="r" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer><el-button type="primary" @click="save">保存成员</el-button></template>
  </el-dialog>
</template>
