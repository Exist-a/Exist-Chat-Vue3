import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore(
  'user-information',
  () => {
    const userPhoto = ref('/src/assets/default.jpg')
    const bir = ref('')
    const userName = ref('新用户')
    const token = ref('')
    const EID = ref('')
    const reqNum = ref('0') //添加好友请求数
    const setToken = (newToken) => {
      token.value = newToken
    }
    const setUserPhoto = (newPhoto) => {
      userPhoto.value = newPhoto
    }
    const setUserName = (newName) => {
      userName.value = newName
    }
    const setBir = (newBir) => {
      bir.value = newBir
    }
    const deleteUserInfo = () => {
      userPhoto.value = ''
      userName.value = ''
      EID.value = ''
      reqNum.value = ''
      bir.value = ''
    }
    return {
      userPhoto,
      token,
      userName,
      EID,
      reqNum,
      bir,
      setToken,
      setUserPhoto,
      setUserName,
      deleteUserInfo,
      setBir,
    }
  },
  {
    persist: true,
  },
)
