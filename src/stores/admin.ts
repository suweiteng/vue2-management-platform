import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { useLocalStorage } from '@vueuse/core'
import { ElMessage, ElMessageBox } from 'element-plus'
import { can, stamp, type Database, type Permission } from '../domain'
import { read, save, key } from '../services/database'
export const useAdmin = defineStore('admin', () => {
  const db = shallowRef(read())
  const session = useLocalStorage('swt.session', 'admin', { writeDefaults: true })
  const user = computed(() => db.value.members.find((m) => m.id === session.value && m.active))
  const allowed = (p: Permission) => can(user.value?.role, p)
  const writable = computed(() => allowed('write'))
  const dark = useLocalStorage('swt.dark', false)
  const collapsed = useLocalStorage('swt.nav', false)
  const name = useLocalStorage('swt.name', '云栈管理台')
  const compact = useLocalStorage('swt.compact', false)
  window.addEventListener('storage', (e) => {
    if (e.key === key) db.value = read()
  })
  function change(patch: Partial<Omit<Database, 'logs'>>, action: string, resetLogs = false) {
    const level = patch.members || resetLogs ? 'admin' : 'write'
    if (!allowed(level)) {
      ElMessage.error('当前账号没有操作权限')
      return false
    }
    const next = {
      ...db.value,
      ...patch,
      logs: [
        { user: user.value!.name, at: stamp(), action },
        ...(resetLogs ? [] : db.value.logs),
      ].slice(0, 300),
    }
    try {
      save(next)
    } catch {
      ElMessage.error('本地存储写入失败，请减少图片或清理空间后重试')
      return false
    }
    db.value = next
    return true
  }
  return { db, session, user, allowed, writable, dark, collapsed, name, compact, change }
})
export async function confirmAction(message: string) {
  return ElMessageBox.confirm(message, '请确认', {
    type: 'warning',
    confirmButtonText: '确认',
    cancelButtonText: '取消',
  }).then(
    () => true,
    () => false,
  )
}
