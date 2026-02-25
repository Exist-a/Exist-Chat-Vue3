<script setup>
import { onMounted, ref, watch, computed } from 'vue'
import socketService from '@/utils/socketIO.js'
import { useRouter, useRoute } from 'vue-router'
import { usePageStore, useUserStore } from '@/stores/index'
// onMounted(()=>{

const PageStore = usePageStore()
const UserStore = useUserStore()
// const userPhoto = ref(UserStore.userPhoto)
const userPhoto = computed(() => UserStore.userPhoto)
// })
// 获取路由实例和当前路由信息
const route = useRoute()
onMounted(() => {
  if (currentPath.value === '/chatPage/chat') {
    curActiveIndex = '0'
    preActiveIndex = '0'
  } else if (currentPath.value === '/chatPage/user') {
    curActiveIndex = '1'
    preActiveIndex = '1'
  } else {
    curActiveIndex = '2'
    preActiveIndex = '2'
  }
})
// 添加过渡样式
const isEnterNav = ref(false)
const name = ref(null)
const myChat = ref(null)
const userInfo = ref(null)
const exitbtn = ref(null)
const addfriend = ref()
const leaveNav = () => {
  isEnterNav.value = false
  name.value.style.transition = 'opacity 0.4s ease'
  myChat.value.style.transition = 'opacity 0.4s ease'
  userInfo.value.style.transition = 'opacity 0.4s ease'
  addfriend.value.style.transition = 'opacity 0.4s ease'
  exitbtn.value.style.transition = 'opacity 0.4s ease'
  name.value.style.opacity = '0'
  myChat.value.style.opacity = '0'
  userInfo.value.style.opacity = '0'
  addfriend.value.style.opacity = '0'
  exitbtn.value.style.opacity = '0'
  PageStore.setIsEnterNav(false)
}

const enterNav = () => {
  isEnterNav.value = true
  name.value.style.transition = 'opacity 1.2s ease 0.15s'
  myChat.value.style.transition = 'opacity 1.5s ease'
  userInfo.value.style.transition = 'opacity 1.5s ease'
  addfriend.value.style.transition = 'opacity 1.5s ease'
  exitbtn.value.style.transition = 'opacity 1.5s ease'
  name.value.style.opacity = '1'
  myChat.value.style.opacity = '1'
  addfriend.value.style.opacity = '1'
  userInfo.value.style.opacity = '1'
  exitbtn.value.style.opacity = '1'
  PageStore.setIsEnterNav(true)
}

// 添加active 和 跳转组件
const router = useRouter()
let curActiveIndex = '0'
let preActiveIndex = '0'
const liChat = ref(null)
const liUserInfo = ref(null)
const liAdd = ref(null)
const liList = [liChat, liUserInfo, liAdd]

const liChangeActive = (e) => {
  let tmp = e.target.dataset.key
  if (curActiveIndex === tmp) {
    return
  }
  curActiveIndex = tmp

  liList[preActiveIndex].value.classList.remove('active')
  liList[curActiveIndex].value.classList.add('active')
  if (curActiveIndex === '0') {
    PageStore.setIsEnterNav(true)
    router.push('/chatPage/chat')
  } else if (curActiveIndex === '1') {
    router.push('/chatPage/user')
  } else if (curActiveIndex === '2') {
    router.push('/chatPage/add')
  }
  preActiveIndex = curActiveIndex
}

// 处理页面回退时active

// 存储当前路由路径
const currentPath = ref(route.path)

// 监听路由变化，更新当前路径和导航栏的active状态
watch(
  () => route.path,
  (newPath) => {
    currentPath.value = newPath
    console.log(newPath)

    // 根据新路径更新导航栏的active状态
    if (newPath === '/chatPage/chat') {
      PageStore.setIsEnterNav(true)
      curActiveIndex = '0'
    } else if (newPath === '/chatPage/user') {
      curActiveIndex = '1'
    }

    liList[preActiveIndex].value.classList.remove('active')
    liList[curActiveIndex].value.classList.add('active')
    preActiveIndex = curActiveIndex
  },
)
//返回登录页
const exitModal = ref(false)
const isExit = ref(false)
const Exit = () => {
  exitModal.value = true
}
const exitAgain = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('token-expire-time')
  localStorage.removeItem('user-information')
  localStorage.removeItem('dialog-information')
  localStorage.removeItem('page-information')
  UserStore.token = ''
  //socket断开连接
  socketService.disconnect()
  router.push('/login')
}
const noExit = () => {
  exitModal.value = false
}
</script>
<template>
  <div class="chat-page">
    <div class="cloud cloud1"></div>
    <div class="cloud cloud2"></div>
    <div class="cloud cloud3"></div>
    <div class="chat">
      <ul @mouseenter="enterNav" @mouseleave="leaveNav" class="nav">
        <li class="user">
          <div>
            <img class="user-photo" :src="userPhoto" alt="" />
            <a class="name" ref="name">{{ UserStore.userName }}</a>
          </div>
        </li>
        <!-- 聊天 -->
        <li
          @click="
            ($event) => {
              liChangeActive($event)
            }
          "
          class="my-chat"
          :class="{ active: currentPath === '/chatPage/chat' }"
          ref="liChat"
          data-key="0"
        >
          <span ref="myChat" data-key="0">我的聊天</span>
        </li>
        <!-- 信息 -->
        <li
          @click="
            ($event) => {
              liChangeActive($event)
            }
          "
          class="user-info"
          :class="{ active: currentPath === '/chatPage/user' }"
          ref="liUserInfo"
          data-key="1"
        >
          <span ref="userInfo" data-key="1">个人信息</span>
        </li>
        <!-- 添加 -->
        <li
          @click="
            ($event) => {
              liChangeActive($event)
            }
          "
          class="add-friend"
          :class="{ active: currentPath === '/chatPage/add' }"
          ref="liAdd"
          data-key="2"
        >
          <span ref="addfriend" data-key="2">添加好友</span>
        </li>
        <li class="exit" @click="Exit">
          <span ref="exitbtn">退出登录</span>
        </li>
      </ul>
      <router-view :isEnterNav="isEnterNav"></router-view>
    </div>
    <div class="exit-modal" v-show="exitModal">
      <div class="modal-mask"></div>
      <div class="modal-content">
        <span>您真的要退出吗?</span>
        <div class="modal-footer">
          <button @click="noExit">取消</button>
          <button @click="exitAgain">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@keyframes cloudMove {
  0% {
    transform: translateX(0);
  }
  50% {
    transform: translateX(30px);
  }
  100% {
    transform: translateX(0);
  }
}

.chat-page {
  overflow: hidden;
  position: relative;
  min-height: 100vh;
  background: linear-gradient(to bottom right, hsla(227, 84%, 40%, 0.824), #218ada);

  .exit-modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 9999;

    .modal-mask {
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.201);
    }

    .modal-content {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      padding: 20px;
      border-radius: 8px;
      width: 400px;
      height: 200px;

      span {
        font-size: 22px;
        text-align: center;
        margin-bottom: 40px;
        margin-right: 170px;
        margin-top: 40px;
        display: block;
      }

      .modal-footer {
        display: flex;
        justify-content: flex-end;
        gap: 10px;

        button {
          height: 40px;
          width: 60px;
          border: none;
          border-radius: 7px;
          line-height: 30px;
          color: white;
          text-align: center;
          font-size: 14px;
          background-color: #063791d2;
          // justify-content: end;
          cursor: pointer;
          user-select: none;
        }
      }
    }
  }

  .cloud {
    background-color: white;
    border-radius: 50%;
    position: absolute;
    animation: cloudMove 7s infinite linear;
  }

  .cloud1 {
    width: 400px;
    height: 400px;
    bottom: -40px;
    right: -100px;
  }

  .cloud2 {
    width: 300px;
    height: 300px;
    bottom: -130px;
    right: 180px;
    // background-color: #23a169;
  }

  .cloud3 {
    width: 200px;
    height: 200px;
    bottom: -140px;
    right: 400px;
    // background-color: #d87dea;
  }

  .chat {
    position: absolute;
    // margin:  auto;
    left: 15%;
    top: 15%;
    height: 70vh;
    width: 70vw;
    background-color: #f1f1f1;
    // box-shadow: inset -5px -5px 5px rgba(0, 0, 0, 0.381);
    border-radius: 10px;
    display: flex;

    .nav:hover {
      width: 13vw;
      transition: width 0.75s;
    }

    .nav {
      transition: width 0.75s;

      white-space: nowrap;
      border-radius: 10px;
      height: 100%;
      width: 6.5vw;
      padding-left: 10px;
      // padding: 0 10px;
      background-color: #a4d5ff;

      .active {
        background-color: #f1f1f1;
        border-top-left-radius: 25px;
        border-bottom-left-radius: 25px;
        position: relative;
      }

      .active::before {
        content: '';
        position: absolute;
        top: -30px;
        right: 0;
        width: 30px;
        height: 30px;
        border-bottom-right-radius: 20px;
        box-shadow: 5px 5px 0 5px #f1f1f1;
        background: transparent;
      }

      .active::after {
        content: '';
        position: absolute;
        bottom: -30px;
        right: 0;
        width: 30px;
        height: 30px;
        border-top-right-radius: 20px;
        box-shadow: 5px -5px 0 5px #f1f1f1;
        background: transparent;
      }

      .user {
        height: 9vh;
        padding-left: 0.75vh;
        font-size: 22px;
        padding-right: 30px;

        div {
          margin-top: 25px;

          display: flex;
          align-items: center;
          justify-content: space-between;

          .name {
            opacity: 0;
          }

          .user-photo {
            height: 7vh;
            width: 7vh;
            border-radius: 50%;
            border: #f1f1f1 solid 5px;
          }
        }
      }

      .my-chat {
        margin-top: 15px;
        height: 9vh;
        padding-right: 24px;
        align-items: center;
        background-image: url(../../icon/cc-chat.png);
        background-position: left 1.5vw center;
        background-repeat: no-repeat;
        background-size: 4vh;
        text-align: right;
        cursor: pointer;

        span {
          user-select: none;
          opacity: 0;
          line-height: 9vh;
        }
      }

      .user-info {
        padding-right: 24px;
        margin-top: 10px;
        height: 9vh;
        background-image: url(../../icon/cc-user.png);
        background-position: left 1.5vw center;
        background-repeat: no-repeat;
        background-size: 4vh;
        text-align: right;
        cursor: pointer;

        span {
          user-select: none;
          opacity: 0;
          line-height: 9vh;
        }
      }

      .add-friend {
        padding-right: 24px;
        margin-top: 10px;
        height: 9vh;
        background-image: url(../../icon/add-01.png);
        background-position: left 1.5vw center;
        background-repeat: no-repeat;
        background-size: 4vh;
        text-align: right;
        cursor: pointer;

        span {
          user-select: none;
          opacity: 0;
          line-height: 9vh;
        }
      }

      .exit {
        height: 9vh;
        padding-right: 24px;
        margin-top: 10px;
        background-image: url(../../icon/daochu.png);
        background-position: left 1.5vw center;
        background-repeat: no-repeat;
        background-size: 4vh;
        text-align: right;
        cursor: pointer;

        span {
          user-select: none;
          opacity: 0;
          line-height: 9vh;
        }
      }
    }
  }
}
</style>
