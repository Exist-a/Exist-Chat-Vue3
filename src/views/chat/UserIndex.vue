<template>
  <div class="user-detail-container">
    <!-- 头像部分 -->
    <div class="avatar-section">
      <div class="avatar" :style="{ backgroundImage: `url(${userInfo.photo})` }"></div>
      <el-upload
        ref="uploadRef"
        class="avatar-uploader"
        :action="uploadUrl"
        :auto-upload="false"
        :show-file-list="false"
        :on-change="handleAvatarChange"
        :before-upload="beforeAvatarUpload"
        :limit="1"
      >
        <template #trigger>
          <el-button type="primary" size="small">更换头像</el-button>
        </template>
      </el-upload>
    </div>

    <!-- 姓名部分 -->
    <div class="info-item">
      <label>姓名：</label>
      <div v-if="!editName" class="static-value">
        {{ userInfo.name }}
        <el-button type="text" icon="el-icon-edit" @click="startEditName">修改</el-button>
      </div>
      <div v-else class="edit-group">
        <el-input v-model="tempName" size="small" style="width: 200px" />
        <el-button type="success" size="small" @click="saveName">保存</el-button>
        <el-button size="small" @click="cancelEditName">取消</el-button>
      </div>
    </div>

    <!-- 生日部分 -->
    <div class="info-item">
      <label>生日：</label>
      <div v-if="!editBirthday" class="static-value">
        {{ userInfo.birthday }}
        <el-button type="text" icon="el-icon-edit" @click="startEditBirthday">修改</el-button>
      </div>
      <div v-else class="edit-group">
        <el-date-picker
          v-model="tempBirthday"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择日期"
          size="small"
        />
        <el-button type="success" size="small" @click="saveBirthday">保存</el-button>
        <el-button size="small" @click="cancelEditBirthday">取消</el-button>
      </div>
    </div>
    <!-- id -->
    <div class="EId">
      <label class="">EID：</label>
      <span>{{ userStore.EID }}</span>
    </div>
  </div>
</template>

<script setup>
import defaultPhoto from '/src/assets/default.png'
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores'
import { userUpdateInfo } from '@/api/user.js'

const userStore = useUserStore()
const bir = computed(() => userStore.bir)
const userPhoto = computed(() => userStore.userPhoto)
const Name = computed(() => userStore.userName)
// 用户信息
const userInfo = computed(() => {
  return {
    photo: userPhoto.value ? new URL(userPhoto.value, import.meta.url).href : defaultPhoto,
    name: Name.value,
    birthday: bir,
  }
})

// 上传相关
const uploadRef = ref(null)
const uploadUrl = 'https://jsonplaceholder.typicode.com/posts/' // 这里替换为实际的上传接口地址

// 编辑状态
const editName = ref(false)
const editBirthday = ref(false)

// 临时保存编辑值
const tempName = ref('')
const tempBirthday = ref('')

// 头像上传处理
const handleAvatarChange = async (file) => {
  // 创建FormData对象
  // const formData = new FormData()
  // formData.append('photo', file.raw)

  // 发送请求到后端
  const res = await fetch('http://localhost:80/api/user/updateInfo', {
    method: 'POST',
    body: (() => {
      const formData = new FormData()
      // 添加文件
      console.log(file.raw)
      formData.append('file', file.raw)
      // 添加额外参数
      formData.append('EID', userStore.EID)
      return formData
    })(),
  })

  // const result = await res.json()

  if (res.status === 200) {
    ElMessage.success('头像更新成功')
  } else {
    console.log('error', res)
    ElMessage.error('头像更新失败')
    return
  }
  const reader = new FileReader()
  reader.onload = (e) => {
    userInfo.value.photo = e.target.result
    userStore.setUserPhoto(e.target.result)
    uploadRef.value.clearFiles()
  }

  reader.readAsDataURL(file.raw)
}

// 头像上传前验证
const beforeAvatarUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt2M = file.size / 1024 / 1024 < 2

  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }

  if (!isLt2M) {
    ElMessage.error('图片大小不能超过 2MB!')
    return false
  }

  return true
}

// 开始编辑姓名
const startEditName = () => {
  tempName.value = userInfo.value.name
  editName.value = true
}

// 取消编辑姓名
const cancelEditName = () => {
  editName.value = false
}

// 保存姓名修改
const saveName = async () => {
  if (!tempName.value) {
    ElMessage.warning('姓名不能为空')
    return
  }
  //上传后端
  console.log({ EID: String(userStore.EID), username: tempName.value })
  const res = await userUpdateInfo({ EID: String(userStore.EID), username: tempName.value })
  console.log(res)
  if (res.status === 200) {
    ElMessage.success('修改成功')
  } else {
    ElMessage.error('修改失败')
    return
  }
  userInfo.value.name = tempName.value
  userStore.setUserName(tempName.value)
  editName.value = false
  // ElMessage.success('姓名修改成功')
}

// 开始编辑生日
const startEditBirthday = () => {
  tempBirthday.value = userInfo.value.birthday
  editBirthday.value = true
}

// 取消编辑生日
const cancelEditBirthday = () => {
  editBirthday.value = false
}

// 保存生日修改
const saveBirthday = async () => {
  if (!tempBirthday.value) {
    ElMessage.warning('生日不能为空')
    return
  }
  //上传后端
  // console.log({ EID: String(userStore.EID), username: tempName.value })
  const res = await userUpdateInfo({ EID: String(userStore.EID), bir: tempBirthday.value })
  console.log(res)
  if (res.status === 200) {
    ElMessage.success('修改成功')
  } else {
    ElMessage.error('修改失败')
    return
  }
  userInfo.value.birthday = tempBirthday.value
  editBirthday.value = false
  // ElMessage.success('生日修改成功')
}
</script>

<style scoped lang="scss">
.user-detail-container::-webkit-scrollbar {
  display: none;
}

.user-detail-container {
  max-width: 600px;
  margin: 40px auto;
  padding: 30px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transition: width 0.75s;
  overflow-y: scroll;
  -ms-overflow-style: none;
  scrollbar-width: none;

  .avatar-section {
    text-align: center;
    margin-bottom: 30px;

    .avatar {
      width: 120px;
      height: 120px;
      border-radius: 50%;
      background-size: cover;
      background-position: center;
      border: 3px solid #fff;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      margin: 0 auto 10px;
    }

    .avatar-uploader *[role='button']:not([class*='upload-btn']) {
      display: none;
    }
  }

  .info-item {
    margin: 20px 0;
    padding: 15px;
    border-radius: 8px;
    transition: background 0.3s;

    &:hover {
      background: #f8f9fa;
    }

    label {
      display: inline-block;
      width: 80px;
      color: #666;
      font-weight: 500;
    }

    .static-value {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
    }

    .edit-group {
      display: inline-flex;
      gap: 10px;
      align-items: center;
    }
  }

  .EId {
    margin: 20px 0;
    padding: 15px;
    border-radius: 8px;
    transition: background 0.3s;

    &:hover {
      background: #f8f9fa;
    }

    label {
      display: inline-block;
      width: 80px;
      color: #666;
      font-weight: 500;
    }
  }
}
</style>
