<script setup>
import { useUserStore } from '@/stores'
import { nextTick, ref, onMounted } from 'vue'
import {
  userAddFriend,
  userInputNewFriend,
  userNewFriends,
  userSelect,
  userUpdateFriendReq,
} from '@/api/user.js'
import { ElNotification } from 'element-plus'

const findRes = ref([])
const inputVal = ref('')
const hasRes = ref(false)
const isCustomDialogVisible = ref(false)
const formData = ref({ username: '' })
const chooseUser = ref('')
const userStore = useUserStore()
onMounted(async () => {
  //请求好友请求数据&请求个数
  try {
    const res = await userNewFriends({ EID: userStore.EID })
    userStore.reqNum = res.data.length
    reqList.value = res.data
  } catch (err) {
    console.log(err)
  }
})
const search = async () => {
  // 清空上次搜索结果
  findRes.value = []
  if (inputVal.value.trim() === '') {
    hasRes.value = false
    return
  }
  try {
    const res = await userSelect(inputVal.value.trim(), userStore.EID)

    findRes.value = res.data
  } catch (e) {
    console.log(e)
  }
  hasRes.value = findRes.value.length > 0
}
const addFriend = (item) => {
  chooseUser.value = item.EID
  isCustomDialogVisible.value = true
}
const hideCustomDialog = () => {
  isCustomDialogVisible.value = false
}
const submitCustomForm = async () => {
  //发送请求
  const res = await userInputNewFriend(userStore.EID, chooseUser.value, formData.value.username)
  if (res.status === 200) {
    ElNotification.success('发送成功')
    hideCustomDialog()
  } else {
    ElNotification.error('发送失败')
  }
}
//别人请求的列表
const reqList = ref([])
// const userStore = useUserStore()
const reqNum = ref(userStore.reqNum)
const reqListVisible = ref(false)
const reqListBox = ref(null)
const showReqList = () => {
  reqListVisible.value = !reqListVisible.value
}
const awBtn = async (item) => {
  try {
    const res = await userUpdateFriendReq('0', String(item.id))
    reqList.value = reqList.value.filter((req) => req.id !== item.id)
    userStore.reqNum--
    reqNum.value--
    console.log(res)
  } catch (err) {
    console.log(err)
  }
}
const acBtn = async (item) => {
  try {
    const res = await userAddFriend(
      userStore.EID,
      item.EID,
      item.name,
      item.bir,
      item.img,
      userStore.userName,
      userStore.bir,
      userStore.userPhoto,
    )
    if (res.status !== 200) {
      ElNotification.error('添加失败')
      return
    }
    await userUpdateFriendReq('1', String(item.id))
    reqList.value = reqList.value.filter((req) => req.id !== item.id)
    userStore.reqNum--
    reqNum.value--
    //同意后将两人加为好友

    console.log(res)
  } catch (err) {
    console.log(err)
  }
}
</script>
<template>
  <div class="add-page">
    <div class="search">
      <input class="search-input" type="text" placeholder="请输入昵称或EID" v-model="inputVal" />
      <button class="search-btn" @click="search">搜索</button>
    </div>
    <div class="result">
      <!-- 搜索结果 -->
      <p class="no-result" v-show="!hasRes">空空如也</p>
      <div class="has-result" v-show="hasRes">
        <!-- 有结果就渲染 -->
        <div class="result-box" v-for="item in findRes" :key="item.id">
          <!-- <div class="line" v-if="item.id !== 0"></div> -->
          <!-- <hr v-if="item.id!==0"> -->
          <img class="photo" :src="item.img" alt="" />
          <div>
            <p class="name">{{ item.name }}</p>
            <span class="EID">EID:{{ item.EID }}</span>
          </div>
          <div class="add-btn" @click="addFriend(item)">添加好友</div>
        </div>
      </div>
    </div>
    <!-- 自定义模态框 -->
    <div class="custom-modal" v-show="isCustomDialogVisible">
      <div class="modal-mask"></div>
      <!-- 遮罩层 -->
      <div class="modal-content">
        <div class="modal-header">
          <span>添加好友</span>
          <i class="close-icon" @click="hideCustomDialog">x</i>
        </div>
        <div class="modal-body">
          <form>
            <label>发送请求</label>
            <textarea type="text" v-model="formData.username" />
          </form>
        </div>
        <div class="modal-footer">
          <button @click="hideCustomDialog">取消</button>
          <button type="submit" @click="submitCustomForm">发送</button>
        </div>
      </div>
    </div>
    <!-- 申请列表 -->
    <div class="req-num">{{ reqNum }}</div>
    <div class="add-req-btn" @click="showReqList"></div>
    <!-- <div class="modal-mask"></div> -->

    <div class="req-list" v-show="reqListVisible" ref="reqListBox">
      <div v-for="item in reqList" :key="item.id">
        <div class="req">
          <div class="imgAname">
            <img :src="item.img" alt="" />
            <span class="name">{{ item.name }}</span>
          </div>

          <div class="birAEID">
            <span class="bir">生日:{{ item.bir }}</span>
            <span class="EID">EID:{{ item.EID }}</span>
          </div>
          <div class="word">申请 : {{ item.reqWord }}</div>
          <div class="btn">
            <div class="aw-btn" @click="awBtn(item)">拒绝</div>
            <div class="ac-btn" @click="acBtn(item)">同意</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style lang="scss" scoped>
.custom-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;

  .modal-mask {
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.306);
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

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #eee;
      padding-bottom: 10px;

      .close-icon {
        cursor: pointer;
        font-size: 20px;
      }
    }

    .modal-body {
      form {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin: 20px 0;
        //滚动条样式
        textarea::-webkit-scrollbar {
          display: none;
        }

        textarea {
          padding: 5px;
          height: 10vh;
          border: solid 1px gray;
          border-radius: 7px;
          overflow-y: scroll;
          resize: none;
        }
      }
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;

      button {
        // margin-left: auto;
        height: 30px;
        width: 50px;
        border: none;
        border-radius: 7px;
        line-height: 30px;
        color: white;
        text-align: center;
        font-size: 12px;
        background-color: #063791d2;
        // justify-content: end;
        cursor: pointer;
        user-select: none;
      }
    }
  }
}

.add-page {
  .req-num {
    height: 13px;
    width: 17px;
    color: #5da1ff;
    font-weight: 700;
    font-size: 10px;
    text-align: center;
    position: absolute;
    top: 100px;
    right: 42px;
    border-radius: 3px;
    box-shadow: inset 2px 1px 1px rgba(128, 128, 128, 0.703);
    background-color: #ffffff;
  }

  .add-req-btn {
    height: 30px;
    width: 30px;
    background-color: #ffffff;
    box-shadow: 2px 2px 2px rgba(0, 0, 0, 0.3);
    position: absolute;
    top: 110px;
    border-radius: 30%;
    right: 60px;
    background-image: url(../../icon/add-01.png);
    background-size: cover;
    background-repeat: no-repeat;
    transition: all 0.2s ease;
    cursor: pointer;
    // transition: box-shadow 0.5s ease;
  }

  .add-req-btn:hover {
    box-shadow: 4px 4px 4px rgba(0, 0, 0, 0.3);
    transform: translateY(-1px);
  }

  .req-list {
    z-index: 999;
    position: absolute;
    top: 120px;
    right: 100px;
    height: 500px;
    width: 300px;
    overflow-y: scroll;
    background-color: #ffffff;
    box-shadow: 5px 5px 5px rgb(134, 134, 134);
    border-radius: 7px;
    // opacity: 0;
    // pointer-events: none;
    .req {
      border-top: 2px dashed rgb(168, 168, 168);
      // display: flex;
      align-items: center;
      // height: 100px;
      width: 300px;
      padding: 15px;
      padding-right: 40px;
      padding-left: 30px;

      .imgAname {
        display: flex;
        align-items: center;
        justify-content: space-between;

        img {
          border: #4891f7 2px solid;
          height: 70px;
          width: 70px;
          overflow: hidden;
          border-radius: 50%;
          // margin-right: 80px;
          // margin-left: 15px;
          // vertical-align: middle;
        }

        .name {
          // vertical-align: middle;
          // text-align: right;
          font-size: 20px;
        }
      }

      .birAEID {
        margin-top: 10px;
        display: flex;
        justify-content: space-between;

        .bir {
          font-size: 12px;
          color: gray;
          // margin-right: 50px;
        }

        .EID {
          font-size: 12px;
          color: gray;
        }
      }

      .word {
        margin-top: 10px;
        background-color: #ededed;
        font-size: 14px;
        border-radius: 7px;
        padding: 4px;
        box-shadow: inset 2px 2px 2px rgb(187, 187, 187);
      }

      .btn {
        display: flex;
        justify-content: space-between;
        margin-top: 10px;

        .ac-btn {
          z-index: 1;
          font-size: 16px;
          text-align: center;
          line-height: 50px;
          border-radius: 7px;
          width: 110px;
          height: 50px;
          color: white;
          transition: background-color 0.3s ease;
          background-color: #5fa2ff;
          user-select: none;
        }

        .aw-btn {
          z-index: 1;
          font-size: 16px;
          text-align: center;
          line-height: 50px;
          border-radius: 7px;
          width: 110px;
          color: white;
          user-select: none;
          height: 50px;
          background-color: #a5a5a5;
          transition: background-color 0.3s ease;
        }

        .aw-btn:hover {
          background-color: #676767;
        }

        .ac-btn:hover {
          background-color: #335fe6;
        }
      }
    }
  }

  .req-list::-webkit-scrollbar {
    display: none;
  }

  width: 60%;
  padding: 40px 0;
  margin: 0 auto;

  .search {
    display: flex;

    .search-input {
      flex-basis: 90%;
      height: 5vh;
      border: none;
      border-radius: 7px;
      padding-left: 10px;
    }

    .search-btn {
      flex-basis: 10%;
      border: none;
      background-color: #00318cd2;
      border-radius: 7px;
      color: white;
    }
  }

  .result::-webkit-scrollbar {
    display: none;
  }

  .result {
    margin-top: 10vh;
    overflow-y: scroll;
    background-color: #fff;
    border-radius: 7px;
    box-shadow: inset 3px 3px 2px rgba(168, 168, 168, 0.292);
    width: 100%;
    height: 40vh;

    .no-result {
      user-select: none;
      color: #7d7d7d;
      font-style: italic;
      font-size: 40px;
      line-height: 40vh;
      text-align: center;
    }

    .has-result {
      padding-top: 5px;

      .result-box {
        width: 100%;
        padding-left: 10px;
        padding-right: 10px;
        margin-top: 10px;
        display: flex;
        align-items: center;

        .photo {
          border: solid #97bbeda7 2px;
          height: 60px;
          width: 60px;
          border-radius: 50%;
          overflow: hidden;
          margin-right: 10px;
        }

        .name {
          font-size: 18px;
        }

        .EID {
          color: #7d7d7d;
          font-size: 14px;
        }

        .add-btn {
          margin-left: auto;
          height: 50px;
          width: 80px;
          border-radius: 7px;
          line-height: 50px;
          color: white;
          text-align: center;
          font-size: 14px;
          background-color: #00318cd2;
          justify-content: end;
          cursor: pointer;
          user-select: none;
        }
      }
    }
  }
}
</style>
