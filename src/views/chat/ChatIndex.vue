<script setup>
import { computed, defineProps, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import socketService from '@/utils/socketIO.js'
import { useDialogStore, usePageStore, useUserStore } from '@/stores/index'
import { ElMessage } from 'element-plus'
import ImagePreviewer from '@/components/ImagePreviewer.vue'
import { PAGE_SIZE } from '../../constants/index.js'
import { getMsg, inputText, insertOfflineMsg, unreadMsg, updateUnreadMsg } from '@/api/chat.js'
import { throttle } from 'lodash'
import { userFriend, userUpdateNewMsg } from '@/api/user.js'

const friendPage = new Map() //EID : Page

const currentDialog = computed(() => dialogStore.dialogs[PageStore.getCurFriend()] || [])

const hasPage = (horseId) => {
  return friendPage.has(horseId)
}
const getPage = (horseId) => {
  return friendPage.get(horseId) || 0
}
const setPage = (horseId) => {
  const current = getPage(horseId)
  friendPage.set(horseId, current + 1)
}
// 定义 ref 对象
const textArea = ref(null)
const inputBtn = ref(null)
const dialogArea = ref(null)
const textAreaBox = ref(null)
const friendsRef = ref([])
const fileInput = ref(null)
const fileInputKey = ref(1)
const selectedFiles = ref([])
const isDropFile = ref(false)
const fileUpload = ref(null)
const showBigImg = ref(false)
const chooseImg = ref(null)
const chooseImgSrc = ref('')
// 定义 props
const props = defineProps({
  isEnterNav: Boolean,
})

// 获取 store
const PageStore = usePageStore()
const userStore = useUserStore()
const dialogStore = useDialogStore()
// 计算属性
const userPhoto = computed(() => userStore.userPhoto)

// 渲染好友区域所需的数据(模拟)

const friends = computed(() => dialogStore.friends)
// console.log(friends)
// 当前显示的对话数据
const dialog = ref([])

const dialogs = ref(dialogStore.dialogs)
// console.log(dialogs)
// 点击好友栏切换
const curActiveIndex = ref(0)
const preActiveIndex = ref(0)
// console.log(dialogStore.friends)

//拖动文件蒙层显示
const handleDragEnter = () => {
  isDropFile.value = true
}
//蒙层消失
const handleDragLeave = () => {
  isDropFile.value = false
}
onMounted(async () => {
  try {
    //连接socket
    socketService.connect(userStore.EID)
  } catch (err) {
    console.log(err)
  }
  let res

  try {
    // 获取当前好友索引
    const curFriend = PageStore.getCurFriend()
    curActiveIndex.value = curFriend

    // 更新当前显示的对话数据
    dialog.value = dialogs.value[curFriend]
    console.log(dialog)
    // 更新 preActiveIndex
    preActiveIndex.value = PageStore.getPreFriend()

    // 给当前选中的好友添加 active 类
    friendsRef.value[curActiveIndex.value]?.classList.add('active')
    // 后端获取数据
    //请求朋友数据
    const friendInfo = await userFriend({ EID: userStore.EID })

    //请求未读消息
    const unreadMsgNum = await unreadMsg(userStore.EID)

    // 处理未读消息数据，构建sender_id到unread_num的映射
    const unreadMap = new Map()
    Array.from(unreadMsgNum.data).forEach((item) => {
      unreadMap.set(item.sender_id, item.unread_num)
    })

    // 合并数据：将未读消息数量添加到朋友信息中
    dialogStore.friends = friendInfo.data.map((friend) => {
      // 查找对应的未读消息数量，如果没有则默认为0
      const unreadCount = unreadMap.get(friend.EID) || 0

      // 返回合并后的对象（保留原有字段，并添加unread_num字段）
      return {
        ...friend,
        noReadMsg: unreadCount,
      }
    })
    // 跟据初始的friend请求数据
    if (dialogStore.friends.length !== 0) {
      // console.log('无好友')

      if (hasPage(friends.value[curActiveIndex.value].EID)) {
        //之前取过数据
        const pageNum = getPage(friends.value[curActiveIndex.value].EID)
        //之前取过数据
        console.log(friendPage[friends.value[curActiveIndex.value].EID])
        res = await getMsg(
          userStore.EID,
          friends.value[curActiveIndex.value].EID,
          PAGE_SIZE,
          pageNum + 1,
          // ++dialogStore.friendPage[friends.value[curActiveIndex.value].EID],
        )
        setPage(friends.value[curActiveIndex.value].EID, pageNum + 1)
        // console.log(tmp_dialog)
      } else {
        //没取过
        setPage(friends.value[curActiveIndex.value].EID, 1)
        // dialogStore.friendPage[friends.value[curActiveIndex.value].EID] = 1
        res = await getMsg(userStore.EID, friends.value[curActiveIndex.value].EID, PAGE_SIZE, 1)
        // console.log(tmp_dialog).
      }
      //处理取到的消息数据
      // console.log(Array.from(res.data))
      const data = await handleConvertData(Array.from(res.data))
      // console.log('data:', data)
      dialog.value = data
      // console.log(dialogs.value[PageStore.getCurFriend()], date)
      dialogs.value[PageStore.getCurFriend()] = data
    }

    // 处理 DOM 样式
    dialogArea.value.style.width = '42vw'
    textArea.value.style.width = '42vw'
    textAreaBox.value.style.width = '42vw'

    if (PageStore.getIsEnterNav() === false) {
      setTimeout(() => {
        textArea.value.style.width = '48.5vw'
        dialogArea.value.style.width = '48.5vw'
        textAreaBox.value.style.width = '48.5vw'
      }, 100)
    }
    document.addEventListener('click', handleClickOutside)
    document.addEventListener('click', handleSelectClickOutside)
    document.addEventListener('click', handleOtherInfoClickOutside)

    //socket的enter conversation
    socketService.enterConversation()
    await nextTick()
    await scrollToBottom()
    window.addEventListener('popstate', handlePopstate)
  } catch (error) {
    console.error('数据加载失败:', error)
  }
})

onUnmounted(() => {
  // dialogArea.value.removeEventListener('scroll', handleScroll)
  document.removeEventListener('click', handleSelectClickOutside)
  document.removeEventListener('click', handleOtherInfoClickOutside)
  document.removeEventListener('click', handleClickOutside)
})
//打开文件
const openFile = (item) => {
  console.log(item)
  // 确保参数有效
  if (!item) {
    console.error('文件信息缺失')
    return
  }

  // 构建文件下载URL
  const url = `http://localhost:80${item.serverUrl}`

  let realName = item.serverUrl.split('/').pop()

  if (!realName) {
    return '未找到文件名'
  }

  try {
    realName = decodeURIComponent(realName)
  } catch (error) {
    console.error('解码失败:', error)
  }
  // 根据文件类型执行不同操作

  // 创建隐藏的a标签
  const a = document.createElement('a')
  a.href = url
  a.download = realName || ''
  a.style.display = 'none'

  // 添加到文档并触发点击
  document.body.appendChild(a)
  a.click()

  // 清理

  document.body.removeChild(a)
}
//检测dialog变化
watch(
  () => dialog,
  async (newDia, oldDia) => {
    // await scrollToBottom()
    console.log(Array.from(newDia).length - Array.from(oldDia).length)
    // console.log(newCur, oldCur)
    if (Array.from(newDia).length - Array.from(oldDia).length < PAGE_SIZE) {
      await scrollToBottom()
    }
  },

  {
    deep: true,
  },
)
const handlePopstate = async () => {
  await nextTick()
  console.log(textArea)

  setTimeout(() => {
    if (textArea.value) {
      textArea.value.style.width = '48.5vw'
    }
    if (dialogArea.value) {
      dialogArea.value.style.width = '48.5vw'
    }
    if (textAreaBox.value) {
      textAreaBox.value.style.width = '48.5vw'
    }
  }, 500)
  console.log(11111)
}
// 在导航栏变大变小时文本框,消息区一同变大变小,按钮保持不动
watch(
  () => props.isEnterNav,
  (newValue) => {
    if (newValue === true) {
      textArea.value.style.transition = 'width 0.75s '
      dialogArea.value.style.transition = 'width 0.75s '
      textAreaBox.value.style.transition = 'width 0.75s'
      inputBtn.value.style.transition = 'right 0.75s'
      dialogArea.value.style.width = '42vw'
      textArea.value.style.width = '42vw'
      textAreaBox.value.style.width = '42vw'
    } else {
      inputBtn.value.style.transition = 'right 0.75s'
      dialogArea.value.style.transition = 'width 0.75s '
      textAreaBox.value.style.transition = 'width 0.75s'
      textArea.value.style.transition = 'width 0.75s '
      textArea.value.style.width = '48.5vw'
      dialogArea.value.style.width = '48.5vw'
      textAreaBox.value.style.width = '48.5vw'
    }
  },
)
//将后端的消息数据转换为前端格式
const handleConvertData = async (data) => {
  const userEID = userStore.EID
  return Promise.all(
    data.map(async (item) => {
      const who = item.sender_id === userEID ? 1 : 0
      const timeStamp = new Date(item.create_time).getTime()

      if (item.type === 'text') {
        return {
          id: item.id,
          timeStamp,
          who,
          word: item.content,
        }
      } else if (item.type === 'pic') {
        let size, size_type
        if (item.image.size >= 1048576) {
          size = (item.image.size / 1024 / 1024).toFixed(1)
          size_type = 'M'
        } else {
          size = (item.image.size / 1024).toFixed(1)
          size_type = 'K'
        }

        try {
          const encodedFileName = encodeURIComponent(item.image.name)
          const baseUrl = 'http://localhost:80'
          const response = await fetch(`${baseUrl}/public/image/${encodedFileName}`)

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`)
          }

          const blob = await response.blob()
          const imgUrl = URL.createObjectURL(blob) // 创建可用于img src的URL

          return {
            id: item.id,
            who,
            timeStamp,
            serverUrl: item.image.path,
            imgSrc: imgUrl, // 使用创建的URL而不是原始Blob
            img: {
              file_type: 'image',
              size,
              size_type,
              file_name: handleFileName(decodeURIComponent(item.image.name)),
            },
          }
        } catch (error) {
          console.error('获取图片失败:', error)
          return {
            id: item.id,
            who,
            timeStamp,
            serverUrl: item.image.path,
            error: '图片加载失败',
            img: {
              file_type: 'image',
              file_name: handleFileName(decodeURIComponent(item.image.name)),
            },
          }
        }
      } else {
        // 获取文件后缀名
        const lastDotIndex = item.file.name.lastIndexOf('.')
        const extension =
          lastDotIndex > 0 ? item.file.name.slice(lastDotIndex + 1).toUpperCase() : ''

        const fileImgUrl = await getFileExtensionIcon(extension)

        let size, size_type
        if (item.file.size >= 1048576) {
          size = (item.file.size / 1024 / 1024).toFixed(1)
          size_type = 'M'
        } else {
          size = (item.file.size / 1024).toFixed(1)
          size_type = 'K'
        }

        return {
          id: item.id,
          timeStamp,
          who,
          serverUrl: item.file.path, // 添加缺失的 serverUrl
          fileImgUrl,
          file: {
            file_name: handleFileName(decodeURIComponent(item.file.name)),
            size,
            size_type,
          },
        }
      }
    }),
  )
}
//滚动
const handleScroll = async () => {
  if (dialogArea.value.scrollTop === 0) {
    //记录位置
    // console.log(newScrollTop)

    //进行请求
    let res
    if (hasPage(friends.value[curActiveIndex.value].EID)) {
      const pageNum = getPage(friends.value[curActiveIndex.value].EID)
      //之前取过数据
      console.log(friendPage[friends.value[curActiveIndex.value].EID])
      res = await getMsg(
        userStore.EID,
        friends.value[curActiveIndex.value].EID,
        PAGE_SIZE,
        pageNum + 1,
      )
      setPage(friends.value[curActiveIndex.value].EID, pageNum + 1)
    } else {
      //没取过

      setPage([friends.value[curActiveIndex.value].EID], 1)
      res = await getMsg(userStore.EID, friends.value[curActiveIndex.value].EID, PAGE_SIZE, 1)
    }
    const data = await handleConvertData(Array.from(res.data))
    const scrollBottom =
      dialogArea.value.scrollHeight - dialogArea.value.scrollTop - dialogArea.value.clientHeight
    // console.log('data:', data)
    dialog.value = [...data, ...dialog.value]
    dialogs.value[PageStore.getCurFriend()] = dialog.value
    await nextTick()
    const newScrollTop =
      dialogArea.value.scrollHeight - dialogArea.value.clientHeight - scrollBottom
    console.log(newScrollTop)
    dialogArea.value.scrollTop = newScrollTop
  }
}
//节流
const throttleScroll = throttle(handleScroll, 1000)
window.addEventListener('scroll', throttleScroll)
watch(curActiveIndex, async () => {
  await nextTick()
  await scrollToBottom()
})
const changeFriend = async (e) => {
  let tmp = parseInt(e.currentTarget.dataset.key)
  if (isNaN(tmp)) return
  if (curActiveIndex.value === tmp) {
    return
  }
  // 先移除之前选中好友的 active 类
  if (preActiveIndex.value !== null) {
    friendsRef.value[preActiveIndex.value]?.classList.remove('active')
  }
  // 更新当前和之前的索引
  preActiveIndex.value = curActiveIndex.value
  curActiveIndex.value = tmp
  // 更新 PageStore 中的数据
  PageStore.setPreFriend(preActiveIndex.value)
  PageStore.setCurFriend(curActiveIndex.value)
  // 添加当前选中好友的 active 类
  friendsRef.value[curActiveIndex.value]?.classList.add('active')
  //点击切换时更新新消息数目
  friends.value[curActiveIndex.value].noReadMsg = 0
  //请求聊天记录
  let res
  if (hasPage(friends.value[curActiveIndex.value].EID)) {
    //之前取过数据不做处理
  } else {
    //没取过
    setPage(friends.value[curActiveIndex.value].EID, 1)
    res = await getMsg(userStore.EID, friends.value[curActiveIndex.value].EID, PAGE_SIZE, 1)
    const data = await handleConvertData(Array.from(res.data))
    console.log('data:', data)
    dialog.value = data
    dialogs.value[PageStore.getCurFriend()] = data
  }
  //socket
  socketService.enterConversation()
  //清空对应未读
  updateUnreadMsg(friends.value[curActiveIndex.value].EID)
  // 检查索引是否在有效范围内
  if (tmp < friends.value.length) {
    // 更新对话内容
    dialog.value = dialogs.value[tmp]
    scrollToBottom()
  } else {
    console.error('索引超出范围:', tmp)
  }
}

// 点击发送
const input = async () => {
  const msg = textArea.value?.value
  if (msg?.trim() === '') return

  const currentDialog = dialogs.value[PageStore.getCurFriend()]
  if (currentDialog) {
    //推送到后端
    const res = await inputText({
      sender_id: userStore.EID,
      receiver_id: dialogStore.friends[curActiveIndex.value].EID,
      word: msg,
    })
    console.log(res.data.id)
    try {
      //socket后端推送信息
      socketService.sendMessage(
        dialogStore.friends[curActiveIndex.value].EID,
        msg,
        'text',
        res.data.id,
      )
    } catch (err) {
      console.log(err)
    }
    if (res.status !== 200) {
      ElMessage.error(res.message)
    }
    // 向当前对话数据中添加新消息
    currentDialog.push({ who: 1, word: msg, id: res.data.id, timeStamp: Date.now() })

    // 更新朋友列表的最新消息
    friends.value[curActiveIndex.value].newDialog = msg
    //后端更新最新消息
    try {
      await userUpdateNewMsg(userStore.EID, friends.value[curActiveIndex.value].EID, msg)
    } catch (e) {
      console.log(e)
    }
    //更新朋友的时间戳
    friends.value[curActiveIndex.value].newDiaStamp = Date.now()
    if (curActiveIndex.value !== 0) {
      SortFriends()
    }
    // 更新当前显示的对话数据
    dialog.value = currentDialog
    // 清空输入框
    textArea.value.value = ''
    await nextTick()
    scrollToBottom()
  }
}

const SortFriends = () => {
  const curTmpId = friends.value[curActiveIndex.value].id
  const preTmpId = friends.value[preActiveIndex.value].id

  // 保存排序前的朋友 ID 顺序
  const originalFriendIds = friends.value.map((friend) => friend.id)

  // 对 friends 数组进行排序
  friends.value.sort((a, b) => {
    const stampA = a.newDiaStamp || 0
    const stampB = b.newDiaStamp || 0
    if (stampA !== stampB) {
      return stampB - stampA
    } else {
      return a.id - b.id
    }
  })

  // 根据排序后的 friends 数组调整 dialogs 数组
  const newDialogs = []
  for (const friend of friends.value) {
    const index = originalFriendIds.indexOf(friend.id)
    if (index !== -1) {
      newDialogs.push(dialogs.value[index])
    } else {
      console.error('未找到匹配的朋友 ID:', friend.id)
    }
  }
  dialogs.value = newDialogs
  dialogStore.dialogs = newDialogs
  // 更新索引
  curActiveIndex.value = friends.value.findIndex((friend) => friend.id === curTmpId)
  preActiveIndex.value = friends.value.findIndex((friend) => friend.id === preTmpId)
  PageStore.setCurFriend(curActiveIndex.value)
  PageStore.setPreFriend(preActiveIndex.value)
}

//保证滚动条始终在底部
const scrollToBottom = async () => {
  if (dialogArea.value) {
    await nextTick()
    dialogArea.value.scrollTop = dialogArea.value.scrollHeight
  }
}
//选表情
const emojiBtn = ref(null)
const needEmojiBox = ref(false)
const emojiBox = ref(null)
const chooseEmoji = () => {
  needEmojiBox.value = !needEmojiBox.value
}
//表情填充
const inputEmoji = (emoji) => {
  // console.log(121221)
  textArea.value.value += emoji
}
const handleClickOutside = (e) => {
  // console.log(e)
  if (
    emojiBox.value &&
    !emojiBox.value.contains(e.target) &&
    needEmojiBox.value &&
    !emojiBtn.value.contains(e.target)
  ) {
    needEmojiBox.value = false
  }
}
const textSelectBox = ref(null)
const handleSelectClickOutside = (e) => {
  // console.log(e)
  if (
    textSelectBox.value &&
    !textSelectBox.value.contains(e.target) &&
    contextMenuVisible.value
    // !textSelectBox.value.contains(e.target)
  ) {
    contextMenuVisible.value = false
  }
}
const otherPhoto = ref([])
const handleOtherInfoClickOutside = (e) => {
  // console.log(e)
  const isClickInsideAnyPhoto = otherPhoto.value.some((el) => {
    return el && el.contains(e.target) // 检查每个元素是否包含点击目标
  })

  if (!isClickInsideAnyPhoto && otherInfoVisible.value) {
    otherInfoVisible.value = false
  }
}

const emojis = [
  '😀',
  '😄',
  '😁',
  '😆',
  '😅',
  '😂',
  '🤣',
  '😊',
  '😇',
  '🙂',
  '🙃',
  '😉',
  '😌',
  '😍',
  '🥰',
  '😘',
  '😗',
  '😙',
  '😚',
  '😋',
  '😛',
  '😜',
  '😝',
  '🤑',
  '🤗',
  '🤭',
  '🤫',
  '🤔',
  '🤨',
  '😐',
  '😑',
  '😶',
  '😏',
  '😒',
  '😞',
  '😟',
  '😠',
  '😡',
  '😢',
  '😭',
  '😤',
  '😥',
  '😨',
  '😩',
  '😪',
  '😫',
  '😬',
  '😰',
  '😱',
  '😲',
  '😳',
  '😵',
  '😶',
  '😷',
  '🤒',
  '🤕',
  '🤢',
  '🤧',
  '😇',
  '😈',
  '👿',
  '👹',
  '👺',
  '💀',
  '👻',
  '👽',
  '👾',
  '🤖',
  '💩',
  '❤️',
  '🧡',
  '💛',
  '💚',
  '💙',
  '💜',
  '🤍',
  '💔',
  '💖',
  '💕',
  '💞',
  '💓',
  '💗',
  '💘',
  '👄',
  '👅',
  '👀',
  '👐',
  '👂',
  '👦',
  '👧',
  '👨',
  '👩',
  '👴',
  '👵',
  '👶',
  '👱',
  '👲',
  '👳',
  '👴',
  '👵',
  '👷',
  '👸',
]
//点击图片查看大图
const handleImgPreOpen = (file) => {
  //组件传参
  chooseImg.value = file.img.file
  chooseImgSrc.value = file.imgSrc
  showBigImg.value = true
}
//关闭大图
const handleImgPreClose = () => {
  // console.log('12121')
  showBigImg.value = false
}
//展示发送文件框
const handleUploadShow = () => {
  fileUpload.value.showModal()
}
//隐藏发送文件框
const handleUploadClose = () => {
  console.log(fileUpload.value.files)
  document.getElementById('fileInput').value = null

  // fileUpload.value.files = null
  // selectedFiles.value = []
  fileUpload.value.close()
}

// 图片转DataURL函数
async function convertProjectImageToDataURL(path) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // 处理跨域（如果需要）

    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height

      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)

      // 转换为DataURL
      resolve(canvas.toDataURL('image/png'))
    }

    img.onerror = (error) => {
      reject(new Error(`Failed to load image: ${path}`))
    }

    img.src = path
  })
}

async function getFileExtensionIcon(extension) {
  try {
    const iconPath = `/src/icon/icon_files/${extension}.png`
    // 尝试加载对应的图标
    return await convertProjectImageToDataURL(iconPath)
  } catch (error) {
    console.warn(`未找到 ${extension} 对应的图标，使用默认图标`)
    // 如果找不到特定后缀的图标，返回默认图标
    return await convertProjectImageToDataURL('/src/icon/file-black.png')
  }
}

//点击发送文件
const handleFileUpload = async () => {
  const currentDialog = dialogs.value[PageStore.getCurFriend()]
  if (currentDialog) {
    // 向当前对话数据中添加新消息
    console.log('1', selectedFiles)
    for (let file of selectedFiles.value) {
      console.log(file)
      if (file.file_type === 'image') {
        const formData = new FormData()
        // 添加文件
        const encodedFileName = encodeURIComponent(file.file.name)

        formData.append('file', file.file, encodedFileName)
        // 添加其他参数
        formData.append('sender_id', userStore.EID)
        formData.append('receiver_id', dialogStore.friends[curActiveIndex.value].EID)
        formData.append('type', 'pic')
        formData.append('timeStamp', Date.now())
        const res = await fetch('http://localhost:80/api/chat/inputFile', {
          method: 'POST',
          body: formData,
        })
        const resData = await res.json()
        console.log(resData)
        const res1 = await insertOfflineMsg(
          userStore.EID,
          dialogStore.friends[curActiveIndex.value].EID,
          resData.data.id,
          new Date().toISOString(),
        )
        console.log('res1', res1)
        // const data = await res.json()
        if (res.status === 200) {
          ElMessage.success('上传成功')
          console.log('成功')
        } else {
          ElMessage.error('文件上传失败')
          handleUploadClose()
          return
        }
        const reader = new FileReader()
        let imgSrc = ''
        reader.onload = (e) => {
          imgSrc = e.target.result
          // console.log(imgSrc)
          currentDialog.push({
            sender_id: userStore.EID,
            who: 1,
            img: file,
            imgSrc: imgSrc,
            serverUrl: resData.data.serverUrl,
            id: resData.data.id,
            timeStamp: Date.now(),
          })
        }
        // handleUploadClose()
        socketService.sendFile(
          dialogStore.friends[curActiveIndex.value].EID,
          '',
          'pic',
          resData.data.id,
          resData.data.file_id,
        )
        await reader.readAsDataURL(file.file)
        // console.log(file)
      } else {
        //获取文件后缀名
        console.log(file.file.name)
        const encodedFileName = encodeURIComponent(file.file.name)
        console.log(encodedFileName)
        console.log(file.file)
        const lastDotIndex = file.file.name.lastIndexOf('.')

        // 如果没有找到点或者点是文件名的第一个字符，返回空字符串
        if (lastDotIndex === -1 || lastDotIndex === 0) {
          return ''
        }

        // 提取后缀并转换为大写
        const extension = file.file.name.slice(lastDotIndex + 1).toUpperCase()
        try {
          const formData = new FormData()
          // 添加文件
          formData.append('file', file.file, encodedFileName)
          // 添加其他参数
          formData.append('sender_id', userStore.EID)
          formData.append('receiver_id', dialogStore.friends[curActiveIndex.value].EID)
          formData.append('type', 'file')
          formData.append('timeStamp', Date.now())
          const res = await fetch('http://localhost:80/api/chat/inputFile', {
            method: 'POST',
            body: formData,
          })
          const resData = await res.json()
          await insertOfflineMsg(
            userStore.EID,
            dialogStore.friends[curActiveIndex.value].EID,
            resData.data.id,
            new Date().toISOString(),
          )

          // const data = await res.json()
          if (res.status === 200) {
            ElMessage.success('上传成功')
          } else {
            ElMessage.error('上传失败')
          }
          const fileImgUrl = await getFileExtensionIcon(extension)
          // console.log(333999)
          socketService.sendFile(
            dialogStore.friends[curActiveIndex.value].EID,
            '',
            'file',
            resData.data.id,
            resData.data.file_id,
          )
          currentDialog.push({
            sender_id: userStore.EID,
            who: 1,
            file: {
              file_name: file.file_name, // 文件名
              size: file.size, // 文件大小
              size_type: file.size_type, // 文件类型
            },
            fileImgUrl,
            serverUrl: resData.data.serverUrl,
            id: resData.data.id,
            timeStamp: Date.now(),
          })
        } catch (error) {
          console.error(error)
        }
      }
    }

    // file.file_type = undefined
    console.log(selectedFiles)
    // 更新朋友列表的最新消息
    friends.value[curActiveIndex.value].newDialog =
      selectedFiles.value[selectedFiles.value.length - 1].file_type === 'image'
        ? '[图片]'
        : '[文件]'
    //更新最新消息
    try {
      await userUpdateNewMsg(
        userStore.EID,
        friends.value[curActiveIndex.value].EID,
        friends.value[curActiveIndex.value].newDialog,
      )
    } catch (error) {
      console.log(error)
    }
    //更新朋友的时间戳
    handleUploadClose()

    friends.value[curActiveIndex.value].newDiaStamp = Date.now()
    if (curActiveIndex.value !== 0) {
      SortFriends()
    }
    // 更新当前显示的对话数据(没做)
    dialog.value = currentDialog
    document.getElementById('fileInput').value = null
    // fileInput.value = null
    await nextTick()
    await scrollToBottom()
  }
}
//拖动文件
const handleFileDrop = (event) => {
  event.preventDefault()
  isDropFile.value = false
  const files = event.dataTransfer.files
  if (files.length > 9) {
    ElMessage.error('一次最多支持拖拽9个文件')
    return
  }
  if (files.length + selectedFiles.value.length > 9) {
    ElMessage.error('一次最多支持上传9个文件')
    return
  }
  if (files.length > 0) {
    let newFiles = []
    //整体检查
    for (let i = 0; i < files.length; i++) {
      const res = isFileAllow(files[i])
      if (!res.status) {
        ElMessage.error(res.message)
        return
      } else {
        //包装对象
        newFiles[i] = {
          file: files[i],
          file_type: res.file_type,
          size_type: res.size_type,
          size: res.size,
          file_name: res.name,
        }
      }
    }
    ElMessage.success('上传成功')
    handleUploadShow()
    selectedFiles.value = [...newFiles]
  }
}
//选择文件后
const handleFileChange = async () => {
  console.log('yes')
  const files = await Array.from(fileInput.value.files)
  console.log('files:', files)
  if (selectedFiles.value.length >= 9) {
    ElMessage.error('单次发送文件个数不能超过9个')
  }
  const res = isFileAllow(files[0])
  console.log('res', res)
  let newFiles = []
  newFiles[0] = {
    file: files[0],
    file_type: res.file_type,
    size: res.size,
    file_name: res.name,
    size_type: res.size_type,
  }
  console.log('newFiles:', newFiles[0])
  if (res.status) {
    //上传成功
    selectedFiles.value = [...newFiles]
    console.log(selectedFiles.value)
    // fileInputKey.value++
    handleUploadShow()
  } else {
    //失败
    ElMessage.error(res.message)
  }
}
//文件名缩写
const handleFileName = (name) => {
  if (typeof name !== 'string') return ''

  const lastDotIndex = name.lastIndexOf('.')
  const extension = lastDotIndex >= 0 ? name.slice(lastDotIndex) : ''
  const mainPart = lastDotIndex >= 0 ? name.slice(0, lastDotIndex) : name

  if (mainPart.length <= 9) {
    return name // 长度不超过9（7+2），直接返回原字符串
  } else {
    const firstPart = mainPart.slice(0, 6)
    const lastPart = mainPart.slice(-2)
    return firstPart + '...' + lastPart + extension
  }
}
//判定文件
const isFileAllow = (file) => {
  /**
   * {
   *   status:false/true
   *   message:
   * }
   */
  let file_type
  let size
  let size_type
  let name
  //处理文件名字
  name = handleFileName(file.name)
  console.log(name)
  // 定义支持的文件类型和对应的大小限制
  const allowedTypes = {
    // 图片类型及大小限制（不超过 20MB）
    image: {
      extensions: ['jpg', 'png', 'gif'],
      maxSize: 20 * 1024 * 1024,
    },
    // 视频类型及大小限制（不超过 5 分钟，此处简单用大小 200MB 作为示例，实际需额外逻辑判断时长）
    video: {
      extensions: ['mp4', 'avi'],
      maxSize: 200 * 1024 * 1024,
    },
    // 文档类型及大小限制（不超过 100MB）
    document: {
      extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'],
      maxSize: 100 * 1024 * 1024,
    },
    // 压缩包类型及大小限制（不超过 200MB）
    archive: {
      extensions: ['zip', 'rar'],
      maxSize: 200 * 1024 * 1024,
    },
    // 其他类型及大小限制（不超过 10MB）
    other: {
      extensions: ['mp3', 'wav', 'flac', 'aac', 'txt', 'md', 'json', 'xml'],
      maxSize: 10 * 1024 * 1024,
    },
  }

  // 获取文件扩展名
  const fileExtension = file.name.split('.').pop().toLowerCase()
  // 获取文件大小
  const fileSize = file.size
  if (fileSize >= 1048576) {
    size = (file.size / 1024 / 1024).toFixed(1)
    size_type = 'M'
  } else {
    size = (file.size / 1024).toFixed(1)
    size_type = 'K'
  }

  // 遍历允许的文件类型
  for (const type in allowedTypes) {
    const { extensions, maxSize } = allowedTypes[type]
    if (extensions.includes(fileExtension)) {
      // 如果文件类型匹配，检查文件大小是否在限制范围内
      file_type = type

      if (fileSize <= maxSize) {
        return {
          status: fileSize <= maxSize,
          message: '上传成功',
          file_type,
          size_type,
          size,
          name,
        }
      } else {
        return {
          status: fileSize <= maxSize,
          message: '文件超出规定大小',
        }
      }
    }
  }

  // 如果文件类型不在允许列表中，返回 false
  return {
    status: false,
    message: '不支持该类文件',
  }
}
//选择文件
const fileSelect = () => {
  console.log(fileInput.value.file)

  fileInput.value.click()
}
//右键对话框
const textTimeStamp = ref(Date.now())
const isNeedCopy = ref(true)
const isNeedUndo = ref(true)
const contextMenuX = ref(0)
const contextMenuY = ref(0)
const contextMenuVisible = ref(false)
const dialogIndex = ref(0)
const whoDialog = ref(0)
const textSelect = (e, index, who, timeStamp, noCopy) => {
  // console.log(e)
  // contextMenuVisible.value = true
  // e.preventDefault();
  dialogIndex.value = index
  contextMenuX.value = e.clientX
  contextMenuY.value = e.clientY
  textTimeStamp.value = timeStamp
  whoDialog.value = who
  contextMenuVisible.value = true
  isNeedUndo.value = who === 1 && Date.now() - textTimeStamp.value <= 3 * 60 * 1000
  isNeedCopy.value = noCopy
  // console.log(contextMenuX.value)
  // currentDialogIndex.value = index;
}
//复制
const copyText = () => {
  // console.log(dialog.value)
  const text = dialog.value[dialogIndex.value].word
  // console.log( text )
  navigator.clipboard
    .writeText(text)
    .then(() => {
      ElMessage.success('复制成功')
    })
    .catch((err) => {
      console.log('复制失败' + err)
      ElMessage.error('复制失败')
    })
  contextMenuVisible.value = false
}
//撤回
const undoAction = () => {
  console.log(dialogIndex.value)
  const undoTmp = dialog.value.splice(dialogIndex.value, 1)
  dialog.value.splice(dialogIndex.value, 0, {
    who: whoDialog.value,
    timeStamp: undoTmp[0].timeStamp,
    isUndo: true,
  })
  if (dialogIndex.value === dialog.value.length - 1) {
    //最新发的被撤回要更新最新语句
    // for (let i = dialog.value.length - 1; i >= 0; i--) {
    //   if (dialog.value[i].word!==null)
    //     friends[curActiveIndex].newDialog = dialog.value[i]
    //   break
    // }
    const lastWord = dialog.value.reduceRight((acc, item) => {
      if (acc) return acc
      return item.word && !item.isDel ? item : null
      // return item.word ? item : null
    }, null)
    console.log(lastWord)
    friends.value[curActiveIndex.value].newDialog = lastWord.word
  }
  contextMenuVisible.value = false
}
//删除
const deleteDialog = () => {
  dialog.value[dialogIndex.value].isDel = true
  contextMenuVisible.value = false
  const lastWord = dialog.value.reduceRight((acc, item) => {
    if (acc) return acc
    return !item.isDel && item.word ? item : null
  }, null)
  console.log(lastWord)
  friends.value[curActiveIndex.value].newDialog = lastWord ? lastWord.word : ''
  // friends.value[curActiveIndex.value].newDialog = lastWord.word
}
//点击对方头像显示详情框
const otherInfoX = ref(0)
const otherInfoY = ref(0)
const otherInfoVisible = ref(false)
const otherInfoBox = ref(null)
const checkOtherInfo = (e) => {
  otherInfoX.value = e.clientX
  otherInfoY.value = e.clientY
  otherInfoVisible.value = true
}
</script>

<template>
  <div class="chat-index" @dragover.prevent @dragenter.prevent @drop="handleFileDrop($event)">
    <image-previewer
      @handleImgPreClose="handleImgPreClose"
      :showBigImg="showBigImg"
      :imgFile="chooseImg"
      :imgSrc="chooseImgSrc"
    ></image-previewer>
    <dialog ref="fileUpload" class="file-upload-dialog">
      <ul class="files">
        <li class="file" v-for="item in selectedFiles">
          <img
            :src="item.file_type === 'image' ? '/src/icon/photo.png' : '/src/icon/file-black.png'"
            alt=""
            class="file-photo"
          />
          <div>
            <p class="file-name">{{ item.file_name }}</p>
            <p class="file-size">大小:{{ item.size + item.size_type }}</p>
          </div>
        </li>
      </ul>
      <div class="btns">
        <button class="no-btn" @click="handleUploadClose">取消</button>
        <button class="yes-btn" @click="handleFileUpload">发送</button>
      </div>
    </dialog>
    <div class="file-drop-mask" v-show="isDropFile" @dragleave="handleDragLeave">
      <p>文件拖至此处上传</p>
    </div>
    <div class="chat-area" @dragenter="handleDragEnter">
      <div class="dialog-area" ref="dialogArea" @scroll="handleScroll" :key="updateDialog">
        <div
          class="otherInfo"
          v-if="otherInfoVisible"
          :style="{ left: `${otherInfoX}px`, top: `${otherInfoY}px` }"
          ref="otherInfoBox"
        >
          <!-- <img :src=friends[curActiveIndex].img  alt="" class="photo"> -->
          <p class="name">
            <img :src="friends[curActiveIndex].img || ' '" alt="" class="photo" />
            {{ friends[curActiveIndex].name }}
          </p>
          <span class="bir">生日:{{ friends[curActiveIndex].bir }}</span>
          <span class="EID">EID: {{ friends[curActiveIndex].EID }}</span>
        </div>
        <div
          v-if="contextMenuVisible"
          :style="{ left: `${contextMenuX}px`, top: `${contextMenuY}px` }"
          class="context-menu"
          ref="textSelectBox"
        >
          <button @click="copyText()" v-show="isNeedCopy">复制</button>
          <button @click="undoAction()" v-show="isNeedUndo">撤回</button>
          <button @click="deleteDialog()">删除</button>
        </div>
        <div
          v-for="(item, index) in currentDialog"
          :key="`${updateDialog}-${item.id}`"
          class="for-tmp"
        >
          <div v-if="item.who === 1 && !item.isDel" :class="{ 'my-dialog-box': true }">
            <!-- 1是自己 -->
            <p v-show="item.isUndo" class="Undotext">你撤回了一条消息</p>

            <p
              v-show="!item.isUndo && item.word"
              class="word"
              @contextmenu.prevent="textSelect($event, index, item.who, item.timeStamp, true)"
            >
              {{ item.word }}
            </p>

            <img
              :src="item.imgSrc"
              alt=""
              class="image"
              @contextmenu.prevent="textSelect($event, index, item.who, item.timeStamp, false)"
              @click="handleImgPreOpen(item)"
              v-show="!item.isUndo && item.img"
            />
            <p
              class="file"
              v-show="!item.isUndo && item.file"
              @contextmenu.prevent="textSelect($event, index, item.who, item.timeStamp, false)"
              @click="openFile(item)"
            >
              <img
                class="file-img"
                :src="item.fileImgUrl"
                alt=""
                v-show="!item.isUndo && item.file"
              />
              <span v-if="!item.isUndo && item.file" class="file-name">
                <span>{{ item.file.file_name }}</span>
                <br />
                <span class="file-size">{{ item.file.size }}{{ item.file.size_type }}</span>
              </span>
            </p>

            <img v-show="!item.isUndo" :src="userPhoto" alt="" class="photo" />
          </div>
          <div v-else-if="item.who === 0 && !item.isDel" :class="{ 'others-dialog-box': true }">
            <img
              :src="friends[curActiveIndex].img"
              alt=""
              class="photo"
              v-show="!item.isUndo"
              @click="checkOtherInfo($event)"
              ref="otherPhoto"
            />
            <p
              class="word"
              @contextmenu.prevent="textSelect($event, index, item.who, item.timeStamp)"
              v-show="!item.isUndo && item.word"
            >
              {{ item.word }}
            </p>
            <img
              :src="item.imgSrc"
              alt=""
              class="image"
              @contextmenu.prevent="textSelect($event, index, item.who, item.timeStamp, false)"
              @click="handleImgPreOpen(item)"
              v-show="!item.isUndo && item.img"
            />
            <p
              class="file"
              v-show="!item.isUndo && item.file"
              @contextmenu.prevent="textSelect($event, index, item.who, item.timeStamp, false)"
              @click="openFile(item)"
            >
              <img
                class="file-img"
                :src="item.fileImgUrl"
                alt=""
                v-show="!item.isUndo && item.file"
              />
              <span v-if="!item.isUndo && item.file" class="file-name">
                <span>{{ item.file.file_name }}</span>
                <br />
                <span class="file-size">{{ item.file.size }}{{ item.file.size_type }}</span>
              </span>
            </p>
            <p class="Undotext" v-show="item.isUndo">对方撤回了一条消息</p>
          </div>
        </div>
      </div>
      <div class="input-box" ref="textAreaBox">
        <textarea name="" id="" class="input" ref="textArea"></textarea>
        <div class="file-btn" @click="fileSelect"></div>
        <input
          id="fileInput"
          v-if="fileInputKey"
          type="file"
          ref="fileInput"
          class="file-input"
          @change="handleFileChange"
          multiple
        />
        <transition name="emoji-slide">
          <div class="emoji-box" v-show="needEmojiBox === true" ref="emojiBox">
            <span
              v-for="(emoji, index) in emojis"
              :key="index"
              class="emoji"
              @click="inputEmoji(emoji)"
            >
              {{ emoji }}
            </span>
          </div>
        </transition>
        <div class="emoji-btn" @click="chooseEmoji" ref="emojiBtn"></div>
        <div class="input-btn" ref="inputBtn" @click="input">发送</div>
      </div>
    </div>
    <ul class="friend-list">
      <li
        class="friend"
        v-for="(item, index) in friends"
        :key="index"
        :data-key="index"
        @click="changeFriend"
        ref="friendsRef"
        :class="{ active: curActiveIndex === index }"
      >
        <span class="point" v-show="item.noReadMsg > 0">{{ item.noReadMsg }}</span>

        <img :src="item.img" alt="" class="photo" />
        <div>
          <p class="friend-name">{{ item.name }}</p>
          <p class="chat-history">{{ item.newDialog }}</p>
        </div>
      </li>
    </ul>
  </div>
</template>

<style lang="scss" scoped>
/* 样式部分保持不变 */
@keyframes moveLeft {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-6.5vw);
  }
}

.chat-index {
  // width: 100%;
  // z-index: -1;
  display: flex;
  // background-color: #fdf060;
  // position: relative;
  .file-upload-dialog {
    position: fixed; /* 固定定位 */
    top: 50%; /* 顶部距离为视口高度的 50% */
    left: 50%; /* 左侧距离为视口宽度的 50% */
    transform: translate(-50%, -50%); /* 向上、向左偏移自身宽高的 50% */
    margin: 0; /* 移除默认边距 */
    border: none;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
    width: 350px;
    padding: 20px;

    .files::-webkit-scrollbar {
      display: none; /* Chrome, Safari, Opera 隐藏滚动条 */
    }

    .files {
      overflow-y: scroll;
      overflow-x: hidden;
      height: 40vh;
      border-top: 1px dashed #ccc;

      .file {
        height: 70px;
        padding: 10px;
        display: flex;
        //border-top: 1px dashed #ccc;
        //border-top: 1px solid #ccc;
        border-bottom: 1px solid #ccc;

        .file-photo {
          height: 50px;
          width: 50px;
          margin-right: 20px;
        }

        .file-name {
          margin-bottom: 5px;
        }

        .file-size {
          font-size: 14px;
        }
      }
    }

    .btns {
      display: flex;
      justify-content: space-around;
      border-top: 1px dashed #ccc;
      padding-top: 12px;

      .yes-btn {
        border: none;
        border-radius: 7px;
        background-color: #9ee858;
        color: white;
        height: 40px;
        width: 70px;
        font-size: 16px;
      }

      .no-btn {
        border: none;
        border-radius: 7px;
        background-color: #989898;
        height: 40px;
        width: 70px;
        color: white;
        font-size: 16px;
      }
    }
  }

  .file-drop-mask {
    p {
      align-content: center;
      text-align: center;
      z-index: 4;
      height: 100%;
      font-size: 30px;
      line-height: 100%;
    }

    border-radius: 7px;
    z-index: 3;
    position: absolute;
    //top: 0;
    //left: 0;
    background-color: rgba(158, 158, 158, 0.63);
    width: 48.5vw;
    height: 100%;
  }

  .chat-area {
    width: 48.5vw;
    z-index: 2;
    height: 100%;
    position: relative;
    //滚动条样式
    .dialog-area::-webkit-scrollbar {
      width: 6px;
    }

    .dialog-area::-webkit-scrollbar-track {
      background-color: #e9e9e9;
    }

    .dialog-area::-webkit-scrollbar-thumb {
      background-color: #cacaca;
      border-radius: 5px;
    }

    .dialog-area::-webkit-scrollbar-thumb:hover {
      background: #989898; /* 悬停时滑块背景颜色 */
    }

    .dialog-area {
      height: 50vh;
      padding-top: 20px;
      transition: width 0.75s;
      overflow-y: scroll;
      position: relative;
      // display: flex;
      // flex-wrap: wrap;
      flex-direction: column;
      justify-content: flex-start;
      // height: 50vh;
      // flex-direction: column;
      .otherInfo {
        padding: 5px;
        background-color: #ffffff8c;
        box-shadow: #989898 2px 2px 2px;
        border-radius: 7px;
        position: fixed;
        height: 200px;
        width: 170px;
        z-index: 999;

        .name {
          justify-items: center;
          display: flex;
          align-items: center;
          font-size: 18px;
          margin-bottom: 5px;

          .photo {
            border-radius: 50%;
            border: #a6cbeb 2px solid;
            overflow: hidden;
            height: 50px;
            width: 50px;
            margin-top: 5px;
            margin-left: 5px;
            margin-right: 20px;
          }
        }

        .bir {
          border-top: 1px dashed #676767;
          line-height: 70px;
          text-align: center;
          font-size: 14px;
          display: block;
          height: 70px;
        }

        .EID {
          border-top: 1px dashed #676767;
          line-height: 65px;
          text-align: center;
          font-size: 14px;
          display: block;
          height: 65px;
        }
      }

      .context-menu {
        z-index: 1;
        box-shadow: #989898 2px 2px 2px;
        position: fixed;
        // height: 90px;
        width: 60px;
        background-color: #fdfdfd;
        display: flex;
        flex-direction: column;
        border-radius: 7px;
        justify-content: space-between;

        button {
          height: 30px;
          border-radius: 7px;
          border: none;
          background-color: white;
        }

        button:hover {
          background-color: #dedede;
        }
      }

      .for-tmp {
        box-sizing: border-box;
        width: 100%;
        // height: 10vh;
        //   position: relative;
        // display: flex;
        // flex-wrap: wrap;
        // justify-content: flex-end;
        // height: 50vh;
        .my-dialog-box {
          margin-bottom: 20px;

          //height: 10vh;
          width: 100%;
          // position: absolute;
          justify-content: flex-end;
          // bottom: 20vh;
          right: 0;
          align-items: flex-start;
          // align-self: flex-end;
          display: flex;

          .Undotext {
            height: 10vh;
            line-height: 10vh;
            width: 100%;
            text-align: center;
            font-size: 14px;
            color: gray;
          }

          .photo {
            height: 6vh;
            width: 6vh;
            border-radius: 50%;
            border: #ffffff 4px solid;
            margin: 1vh;
            margin-right: 1.5vh;
          }

          .word {
            // height: 200px;
            // display: flex;
            font-size: 16px;

            border-radius: 5px;
            padding: 1vh;
            margin-top: 2.5vh;
            line-height: 1;
            overflow-wrap: break-word;
            flex-wrap: wrap;
            max-width: 16vw;
            background-color: #31ca7e;
          }

          .file {
            //background-image: url(../../icon/file-black.png);
            //background-repeat: no-repeat;
            //background-size: 40px;
            margin: auto 0;
            height: 100px;
            width: 250px;
            background-color: #fff;
            border-radius: 5px;
            box-shadow: 1px 2px 3px #ccc;
            display: flex;
            cursor: pointer;
            //align-items: center;

            .file-img {
              width: 60px;
              height: 60px;
              margin: 20px 10px;
            }

            .file-name {
              user-select: none;
              margin-top: 20px;
            }

            .file-size {
              font-size: 12px;
            }
          }

          .image {
            height: 200px;
            width: 200px;
            object-fit: contain;
            object-position: right;
            border-radius: 4px;
            //border: 1px solid #ccc;
          }

          .word:hover {
            background-color: #2db16f;
          }
        }

        .others-dialog-box {
          margin-bottom: 20px;
          //height: 10vh;
          width: 100%;
          // position: absolute;麻麻的这里调半天
          // bottom: 0;
          // left: 0;
          // align-self: flex-end;
          // align-self: flex-start;
          align-items: flex-start;
          display: flex;

          .Undotext {
            height: 10vh;
            line-height: 10vh;
            width: 100%;
            text-align: center;
            font-size: 14px;
            color: gray;
          }

          .photo {
            height: 6vh;
            width: 6vh;
            border-radius: 50%;
            border: #ffffff 4px solid;
            margin: 1vh;
            margin-right: 1.5vh;
          }

          .word {
            // height: 200px;
            // display: flex;
            border-radius: 5px;
            padding: 1vh;
            margin-top: 2.5vh;
            line-height: 1;
            overflow-wrap: break-word;
            flex-wrap: wrap;
            max-width: 16vw;
            background-color: #ffffff;
          }

          .word:hover {
            background-color: #dedede;
          }

          .image {
            height: 200px;
            width: 200px;
            object-fit: contain;
            object-position: right;
            border-radius: 4px;
            //border: 1px solid #ccc;
          }

          .file {
            //background-image: url(../../icon/file-black.png);
            //background-repeat: no-repeat;
            //background-size: 40px;
            margin: auto 0;
            height: 100px;
            width: 250px;
            background-color: #fff;
            border-radius: 5px;
            box-shadow: 1px 2px 3px #ccc;
            display: flex;
            cursor: pointer;
            //align-items: center;

            .file-img {
              width: 60px;
              height: 60px;
              margin: 20px 10px;
            }

            .file-name {
              user-select: none;
              margin-top: 20px;
            }

            .file-size {
              font-size: 12px;
            }
          }
        }
      }
    }

    .small-bug {
      z-index: 1;
      position: fixed;
      // writing-mode: vertical-lr;
      // width: 1vw;
      color: #ffffff8d;
      left: 0;
      bottom: 0;

      opacity: 1;
      font-family: 'Lucida Sans', 'Lucida Sans Regular', 'Lucida Grande', 'Lucida Sans Unicode',
        Geneva, Verdana, sans-serif;
    }

    .input-box {
      position: absolute;
      transition: width 0.75s;
      height: 20vh;
      bottom: 0;
      width: 42vw;
      background-color: #e9e9e9;
      border-top: solid 1px rgba(224, 224, 224, 0.495);

      .input {
        // position: relative;
        height: 20vh;
        background-color: #e9e9e9;
        width: 100%;
        resize: none;
        padding: 10px;
        padding-bottom: 90px;
        font-size: 18px;
        font-family: 'Trebuchet MS', 'Lucida Sans Unicode', 'Lucida Grande', 'Lucida Sans', Arial,
          sans-serif;
      }

      .file-input {
        display: none;
      }

      .file-btn {
        cursor: pointer;
        height: 3vh;
        width: 3vh;
        background-image: url(../../icon/file.png);
        background-repeat: no-repeat;
        position: absolute;
        // padding: 5px;
        background-size: 2vh;
        background-position: center;
        right: 145px;
        top: 13vh;
        background-color: #00318cd2;
        border-radius: 7px;
      }

      .emoji-box::-webkit-scrollbar {
        display: none;
      }

      /* 滑动动画样式 */
      /* 进入动画开始状态 */
      .emoji-slide-enter-from {
        transform: translateY(20%);
        opacity: 0;
      }

      /* 进入动画结束状态 */
      .emoji-slide-enter-to {
        transform: translateY(0);
        opacity: 1;
      }

      /* 进入动画过渡效果 */
      .emoji-slide-enter-active {
        transition: all 0.5s ease;
      }

      /* 离开动画开始状态 */
      .emoji-slide-leave-from {
        transform: translateY(0);
        opacity: 1;
      }

      /* 离开动画结束状态 */
      .emoji-slide-leave-to {
        transform: translateY(10%);
        opacity: 0;
      }

      /* 离开动画过渡效果 */
      .emoji-slide-leave-active {
        transition: all 0.3s ease;
      }

      .emoji-box {
        height: 300px;
        width: 300px;
        background-color: #d6d6d6b9;
        position: absolute;
        right: -33px;
        top: -20vh;
        border-radius: 7px;
        overflow-y: scroll;
        user-select: none;
        cursor: pointer;

        .emoji {
          cursor: pointer;
          font-size: 24px;
        }
      }

      .emoji-btn {
        cursor: pointer;
        height: 3vh;
        width: 3vh;
        background-image: url(../../icon/smileWhite.png);
        background-repeat: no-repeat;
        position: absolute;
        // padding: 5px;
        background-size: 1.7vh;
        background-position: center;
        right: 105px;
        top: 13vh;
        background-color: #00318cd2;
        border-radius: 7px;
      }

      .input-btn {
        position: absolute;
        right: 35px;
        top: 13vh;
        height: 3vh;
        width: 6vh;
        border-radius: 5px;
        font-size: 14px;
        line-height: 3vh;
        text-align: center;
        color: #ffffff;
        background-color: #00318cd2;
        cursor: pointer;
      }
    }
  }

  //滚动条样式
  .friend-list::-webkit-scrollbar {
    width: 0;
  }

  // .friend-list::-webkit-scrollbar-track {
  //   background-color: #e9e9e9;
  // }
  // .friend-list::-webkit-scrollbar-thumb {
  //   background-color: #cacaca;
  //   border-radius: 5px;
  // }
  // .friend-list::-webkit-scrollbar-thumb:hover {
  //   background: #989898; /* 悬停时滑块背景颜色 */
  // }
  .friend-list {
    position: absolute;
    overflow-y: scroll;
    right: 0;
    height: 100%;
    width: 15vw;
    border-top-right-radius: 10px;
    border-bottom-right-radius: 10px;
    background-color: #d6ddea;
    z-index: 4;
    // padding-top: 1.5vh;
    // border-left: #454444 solid 5px;

    .friend {
      border-top-right-radius: 5px;
      width: 100%;
      height: 9vh;
      background-color: #f0f5f9;
      display: flex;
      align-items: center;
      border-top: 1px solid #e1e6ec;
      user-select: none;
      cursor: pointer;

      .point {
        position: fixed;
        left: 83vw;
        width: 20px;
        height: 15px;
        background-color: #a6cbeb;
        color: #1e2e7a;
        font-size: 12px;
        text-align: center;
        border-radius: 5px;
      }

      .photo {
        height: 7vh;
        width: 7vh;
        border-radius: 50%;
        border: #ffffff 4px solid;
        margin: 1vh;
        margin-right: 1.5vh;
      }

      .friend-name {
        margin-bottom: 1vh;
      }

      .chat-history {
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
        width: 16vh;
        font-size: 12px;
        color: #454444;
      }

      // border-bottom: 2px solid rgba(205, 203, 203, 0.564);
      // border-top: 2px solid rgb(164, 164, 164);
    }

    .active {
      background-color: #e4e9ed;
    }
  }
}
</style>
