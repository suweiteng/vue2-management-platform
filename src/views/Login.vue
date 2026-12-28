<script setup lang="ts">
import { useAdmin } from '../stores/admin'
import { useRouter } from 'vue-router'
import { ArrowRight } from 'lucide-vue-next'
const s = useAdmin(),
  router = useRouter()
function login(id: string) {
  s.session = id
  router.replace('/')
}
</script>
<template>
  <section class="login">
    <div class="card stack">
      <div class="brand">
        <img src="/logo.svg" alt="" />
        {{ s.name }}
      </div>
      <h1>选择演示账号</h1>
      <small>仅模拟角色权限，数据保存在当前浏览器。请勿填写真实业务数据。</small>
      <button
        v-for="m in s.db.members.filter((m) => m.active)"
        class="row"
        :key="m.id"
        @click="login(m.id)"
      >
        <b class="avatar">{{ m.name.slice(-2) }}</b>
        {{ m.name }}
        <small>{{ m.role }}</small>
        <span class="grow" />
        <ArrowRight />
      </button>
    </div>
  </section>
</template>
<style scoped>
.login {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  background: radial-gradient(ellipse at 25% 10%, var(--tint), transparent 65%);
}
.card {
  width: min(430px, 94vw);
  padding: 32px;
}
.brand {
  padding: 0;
  font-weight: 650;
}
button {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 12px;
}
button:hover {
  border-color: var(--primary);
}
</style>
