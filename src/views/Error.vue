<template>
  <div class="card">
    <el-result
      icon="warning"
      :title="$route.path === '/403' ? '403 · 当前角色无权访问' : '404 · 页面不存在'"
    >
      <template #extra>
        <el-button type="primary" @click="$router.replace('/')">返回工作台</el-button>
      </template>
    </el-result>
  </div>
</template>
