import { defineStore } from 'pinia'
import { ref } from 'vue'

export const usePageStore = defineStore(
  'page-information',
  () => {
    const isEnterNav = ref(false)
    const curFriend = ref() //保存朋友现在停在哪
    const preFriend = ref() //保存上一个
    const setCurFriend = (cur) => {
      curFriend.value = cur
    }
    const getCurFriend = () => {
      return curFriend.value | 0
    }
    const setPreFriend = (cur) => {
      preFriend.value = cur
    }
    const getPreFriend = () => {
      return preFriend.value | 0
    }
    const setIsEnterNav = (IsOrNo) => {
      isEnterNav.value = IsOrNo
    }
    const getIsEnterNav = () => {
      return isEnterNav.value
    }
    return {
      isEnterNav,
      curFriend,
      preFriend,
      setPreFriend,
      getPreFriend,
      setIsEnterNav,
      getIsEnterNav,
      setCurFriend,
      getCurFriend,
    }
  },
  {
    persist: true,
  },
)
